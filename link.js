'use strict';

// Exchange only complete LAN offers and answers, with no signaling service or relay.
function localRoom(update,receive) {
  const channels = new Map();
  let pending, timer, best = Infinity;
  const send = (ch,data) => {
    if (ch.readyState==='open') ch.send(JSON.stringify(data));
  };
  function remove(pc) {
    if (!channels.has(pc)) return;
    if (!channels.get(pc).host) clearInterval(timer);
    channels.delete(pc);
    if (pc===pending) pending = null;
    pc.close();
    update();
  }
  function reset() {
    clearInterval(timer);
    for (const pc of [...channels.keys()]) remove(pc);
    best = Infinity;
  }
  function broadcast(state) {
    const peers=joined().filter(p=>p.host);
    const occupied=new Set([state.host,...peers.map(p=>p.slot)]);
    for (const peer of peers) {
      if (peer.slot===undefined || peer.slot>=state.panels.length) {
        const next=state.panels.findIndex((_,i)=>!occupied.has(i));
        peer.slot=next<0?0:next;
        occupied.add(peer.slot);
      }
      send(peer.ch,{state,position:peer.slot});
    }
  }
  function joined() {
    return [...channels.values()].filter(p=>p.ch?.readyState==='open');
  }
  function connect(pc,ch,host) {
    const peer = channels.get(pc);
    if (!peer || peer.ch) return ch.close();
    peer.ch = ch;
    ch.onclose = () => remove(pc);
    ch.onopen = () => {
      if (pending===pc) pending=null;
      update(true);
      if (host) return;
      let i=0;
      const ping = () => {
        if (i++%12===0) best=Infinity;
        send(ch,{ping:Date.now()});
      };
      ping();
      clearInterval(timer);
      timer=setInterval(ping,1800);
    };
    ch.onmessage = event => {
      if (typeof event.data!=='string' || event.data.length>8192) return;
      let packet;
      try { packet=JSON.parse(event.data); } catch { return; }
      if (!packet || !channels.has(pc)) return;
      if (host) {
        if (Number.isFinite(packet.ping)) send(ch,{pong:packet.ping,now:Date.now()});
        if (Number.isInteger(packet.slot) && packet.slot>=0 && packet.slot<5) {
          peer.slot=packet.slot;
          update();
        }
        if (Array.isArray(packet.dim)) receive({slot:peer.slot,dim:packet.dim});
      } else if (validWall(packet.state)) receive({state:packet.state,position:packet.position});
      else {
        const now=Date.now(), rtt=now-packet.pong;
        if (rtt>=0 && rtt<best && rtt<3000 && Number.isFinite(packet.now)) {
          best=rtt;
          receive({offset:Math.round(packet.now-now+rtt/2)});
        }
      }
    };
  }
  async function pair(offer) {
    if (pending) remove(pending);
    const host = !offer;
    const pc = new RTCPeerConnection({iceServers:[]});
    pending=pc;
    channels.set(pc,{host});
    pc.onconnectionstatechange = () => {
      if (['failed','closed'].includes(pc.connectionState)) remove(pc);
    };
    try {
      if (host) connect(pc,pc.createDataChannel('wall'),true);
      else {
        pc.ondatachannel = e => connect(pc,e.channel,false);
        await pc.setRemoteDescription({type:'offer',sdp:offer});
      }
      await pc.setLocalDescription(host ? await pc.createOffer() : await pc.createAnswer());
      if (pc.iceGatheringState!=='complete') await new Promise(resolve=>{
        pc.onicegatheringstatechange=()=>{ if (pc.iceGatheringState==='complete') resolve(); };
        setTimeout(resolve,3000);
      });
      if (pending!==pc || !pc.localDescription?.sdp?.includes('a=candidate:')) throw Error('No network');
      return (host?'W2O.':'W2A.')+encodeWall(pc.localDescription.sdp);
    } catch (err) {
      remove(pc);
      throw err;
    }
  }
  return {
    pair, reset, joined, broadcast,
    answer(sdp) {
      if (!pending || pending.localDescription?.type!=='offer') throw Error('No offer');
      return pending.setRemoteDescription({type:'answer',sdp});
    },
    cancel() { if (pending) remove(pending); },
    report(slot,dim) { for (const p of joined()) if (!p.host) send(p.ch,{slot,dim}); }
  };
}
