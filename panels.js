'use strict';

(() => {
  const wall=el('wall'), stage=el('projection'), field=el('wallText'), code=el('code');
  const wide=createSign(el('wide')), pen=document.createElement('canvas').getContext('2d');
  const video=el('camera'), image=document.createElement('canvas');
  const camera=image.getContext('2d',{willReadFrequently:true});
  let state, guest=false, slot=0, offset=0, nudge=0, native=false;
  let attempt=0, scanTimer, waiting, measured;
  const time=()=>Date.now()-state.epoch+offset+nudge;
  const room=localRoom(connected,receive);

  function host() {
    guest=false;
    offset=nudge=slot=0;
    field.value=message.value;
    state={panels:[[140,65],[140,65]],gap:4,epoch:Date.now()};
    configure();
  }
  function configure() {
    if (guest) return;
    const text=field.value.trim();
    const rtl=getComputedStyle(field).direction==='rtl';
    pen.direction=rtl?'rtl':'ltr';
    pen.font='bold 100px Arial, system-ui, sans-serif';
    const m=pen.measureText(text || 'A');
    Object.assign(state,{text,rtl,host:slot,color,direction,led,blink,border,
      size:Number(size.value),speed:Number(speed.value),
      units:Math.min(700,Math.max(.1,m.width/100)),
      ink:Math.min(4,Math.max(.1,(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent)/100 || 1))});
    if (validWall(state)) room.broadcast(state);
  }
  function receive(packet) {
    if (packet.state) {
      const first=!guest;
      guest=true;
      state=packet.state;
      field.value=state.text;
      if (first || slot>=state.panels.length) {
        slot=Number.isInteger(packet.position) && state.panels[packet.position]
          ? packet.position : state.host===0?1:0;
      }
      if (first) {
        nudge=offset=0;
        setup();
      }
      room.report(slot);
      refresh();
    } else if ('offset' in packet) offset=packet.offset;
    else if (packet.dim && packet.slot!==slot && packet.slot<state.panels.length) {
      const panels=state.panels.slice();
      panels[packet.slot]=packet.dim;
      if (!validWall({...state,panels})) return;
      state.panels=panels;
      configure();
      refresh();
    }
  }
  function connected(open) {
    if (!state) return;
    const peers=room.joined();
    if (open && peers.some(p=>p.host)) {
      setup();
      configure();
    }
    el('connection').textContent=peers.length ? '● Wi-Fi · '+peers.length : guest ? t.snapshot : '';
    el('leave').hidden=!guest && !peers.length;
    el('join').hidden=!!peers.length;
    el('wallOpen').classList.toggle('online',!!peers.length);
    el('measure').disabled=guest && !peers.length;
    el('less').disabled=state.panels.length<=Math.max(2,peers.length+1);
    el('pairStart').disabled=peers.length>=state.panels.length-1 || !validWall(state);
    [...el('slots').children].forEach((btn,i)=>{
      btn.classList.toggle('online',peers.some(p=>p.slot===i));
    });
  }
  function updateButtons() {
    const empty=!validWall(state);
    el('playWall').disabled=el('invite').disabled=empty;
    connected();
  }
  function refresh() {
    const n=state.panels.length;
    el('count').textContent=n;
    el('less').disabled=n<=2;
    el('more').disabled=n>=5;
    field.readOnly=guest;
    for (const id of ['countRow','live','invite']) el(id).hidden=guest;
    el('delta').textContent=nudge+' ms';
    el('gap').value=state.gap;
    el('gap').disabled=guest;
    el('slots').replaceChildren();
    el('dimensionRows').replaceChildren();
    const max=Math.max(...state.panels.map(p=>p[1]));
    state.panels.forEach(([w,h],i)=>{
      const button=document.createElement('button');
      button.textContent=i+1;
      button.style.flexGrow=w;
      button.style.height=(44+30*h/max)+'px';
      button.setAttribute('aria-pressed',i===slot);
      button.onclick=()=>{
        slot=i;
        room.report(slot);
        configure();
        refresh();
      };
      el('slots').append(button);
      const row=document.createElement('div');
      row.className='pair';
      row.dir='ltr';
      row.append('#'+(i+1));
      for (const j of [0,1]) {
        if (j) row.append('×');
        const input=document.createElement('input');
        input.type='number';
        input.min=j?25:30;
        input.max=j?450:600;
        input.value=state.panels[i][j];
        input.disabled=guest;
        input.setAttribute('aria-label','#'+(i+1)+' '+(j?'↕':'↔')+' mm');
        input.onchange=()=>{
          const value=Number(input.value), old=state.panels[i][j];
          state.panels[i][j]=value;
          if (!validWall({...state,text:'A'})) input.value=state.panels[i][j]=old;
          configure();
          const btn=el('slots').children[i];
          btn.style.flexGrow=state.panels[i][0];
          btn.style.height=(44+30*state.panels[i][1]/Math.max(...state.panels.map(p=>p[1])))+'px';
        };
        row.append(input);
      }
      row.append('mm');
      el('dimensionRows').append(row);
    });
    updateButtons();
    project();
  }
  function setup() {
    attempt++;
    clearTimeout(waiting);
    stopCamera();
    code.value='';
    el('problem').textContent='';
    el('setup').hidden=false;
    el('transfer').hidden=true;
    wall.scrollTop=0;
  }
  function open() {
    if (!wall.open) wall.showModal();
    setup();
    refresh();
    animate();
  }
  el('wallOpen').onclick=()=>{
    if (!guest) {
      if (!state) host();
      else {
        if (!room.joined().length) field.value=message.value;
        configure();
      }
    }
    open();
  };
  wall.onclose=()=>{
    setup();
    room.cancel();
    animate();
  };
  el('leave').onclick=()=>{
    room.reset();
    state=null;
    host();
    refresh();
  };
  field.oninput=()=>{
    message.value=field.value;
    state.epoch=Date.now();
    configure();
    updateButtons();
    render(true);
  };
  el('less').onclick=()=>{
    state.panels.pop();
    slot=Math.min(slot,state.panels.length-1);
    configure();
    refresh();
  };
  el('more').onclick=()=>{
    state.panels.push([...state.panels.at(-1)]);
    configure();
    refresh();
  };
  el('gap').onchange=()=>{
    const raw=el('gap').value.trim();
    const v=raw===''?NaN:Number(raw);
    if (Number.isFinite(v)) state.gap=Math.min(60,Math.max(0,v));
    el('gap').value=state.gap;
    configure();
  };
  for (const [id,step] of [['earlier',-50],['later',50]]) el(id).onclick=()=>{
    nudge+=step;
    el('delta').textContent=nudge+' ms';
  };

  function project() {
    if (stage.hidden || !el('calibrator').hidden) return;
    wide.render({...state,color:palette[state.color],speed:state.speed/100,
      presenting:true,running:true,view:panelView(state,slot,time)});
  }
  const projectionGuard = createExitGuard(el('projectionExit'), exit);
  function presentWall(calibrate) {
    wall.close();
    projectionGuard.reset();
    stage.hidden=false;
    document.querySelector('main').inert=true;
    el('calibrator').hidden=!calibrate;
    el('projectionExit').hidden=calibrate;
    el('wide').hidden=calibrate;
    stage.requestFullscreen?.().catch(()=>{});
    keepAwake();
    if (calibrate) {
      el('scale').value=measured || Math.round(50*Math.max(stage.clientWidth,stage.clientHeight)/state.panels[slot][0]);
      ruler();
    } else {
      el('projectionExit').focus({preventScroll:true});
      project();
    }
  }
  function exit() {
    if (stage.hidden) return;
    projectionGuard.reset();
    native=false;
    stage.hidden=true;
    wide.play(false,1);
    document.querySelector('main').inert=false;
    if (document.fullscreenElement===stage) document.exitFullscreen().catch(()=>{});
    wakeLock?.release();
    wakeLock=null;
    open();
  }
  function ruler() {
    el('ruler').textContent='5 cm';
    el('ruler').style.width=el('scale').value+'px';
    el('scale').style.setProperty('--fill',(el('scale').value-60)/5.9+'%');
    el('saveScale').disabled=stage.clientHeight>stage.clientWidth || Number(el('scale').value)>stage.clientWidth;
  }
  el('scale').oninput=ruler;
  el('saveScale').onclick=()=>{
    measured=Number(el('scale').value);
    const dims=[stage.clientWidth,stage.clientHeight].map(v=>Math.round(v*50/measured));
    const panels=state.panels.slice();
    panels[slot]=dims;
    if (!validWall({...state,text:'A',panels})) {
      el('ruler').textContent='⚠ '+dims.join(' × ')+' mm';
      return;
    }
    if (guest) room.report(slot,dims);
    else {
      state.panels=panels;
      configure();
    }
    exit();
    el('adjust').open=true;
  };
  el('playWall').onclick=()=>presentWall(false);
  el('measure').onclick=()=>presentWall(true);
  el('cancelScale').onclick=exit;
  document.addEventListener('keydown',e=>{ if (e.key==='Escape' && !stage.hidden) { e.preventDefault(); exit(); } });
  document.addEventListener('fullscreenchange',()=>{
    if (document.fullscreenElement===stage) native=true;
    else if (native) exit();
  });
  new ResizeObserver(()=>{
    if (!stage.hidden) el('calibrator').hidden ? project() : ruler();
  }).observe(stage);
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden) {
      stopCamera();
      wide.play(false,1);
    } else project();
  });

  function stopCamera() {
    clearTimeout(scanTimer);
    video.srcObject?.getTracks().forEach(track=>track.stop());
    video.srcObject=null;
    video.hidden=true;
  }
  function fail(liveMode=false) {
    el('problem').textContent=liveMode ? t.liveFailed : t.failed;
  }
  function transfer(title,data='',offer=false) {
    setup();
    el('setup').hidden=true;
    el('transfer').hidden=false;
    el('instructions').textContent=title;
    el('scanBack').hidden=!offer;
    el('copy').onclick=null;
    code.value=data;
    code.readOnly=!!data;
    el("copy").parentElement.hidden=title==="Wi-Fi …";
    code.placeholder=t.paste;
    code.setAttribute('aria-label',data?t.copy:t.paste);
    el('copy').textContent=data?t.copy:t.join;
    el('qr').hidden=true;
    if (data) {
      try {
        drawCode(el('qr'),data);
        el('qr').hidden=false;
        requestAnimationFrame(()=>{ if (wall.open && !el('qr').hidden && el('qr').getBoundingClientRect().bottom>wall.getBoundingClientRect().bottom) el('qr').scrollIntoView({block:'center'}); });
      } catch { fail(); }
    }
    return attempt;
  }
  function snapshot(data) {
    if (!data.startsWith(wallURL)) throw Error('Unknown link');
    const next=decodeWall(data.slice(wallURL.length));
    if (!validWall(next)) throw Error('Invalid link');
    room.reset();
    guest=false;
    receive({state:next});
    open();
  }
  async function accept(data,answer) {
    stopCamera();
    try {
      el("problem").textContent="";
      if (!answer && data.startsWith(wallURL)) return snapshot(data);
      if (!data.startsWith(answer?'W2A.':'W2O.')) throw Error('Wrong code');
      const sdp=decodeWall(data.slice(4));
      if (typeof sdp!=='string' || !sdp.includes('m=application ') || /m=(audio|video) /.test(sdp)) throw Error('Invalid data');
      const id=transfer('Wi-Fi …');
      if (answer) {
        await room.answer(sdp);
        if (id===attempt) waiting=setTimeout(()=>fail(true),12000);
      } else {
        guest=false;
        const response=await room.pair(sdp);
        if (id===attempt) {
          transfer(t.reply,response);
          waiting=setTimeout(()=>fail(true),60000);
        }
      }
    } catch { fail(!!answer || data.startsWith('W2O.') || data.startsWith('W2A.')); }
  }
  async function scan(answer) {
    const id=transfer(answer?t.scanBack:t.scan);
    el('copy').onclick=()=>accept(code.value.trim(),answer);
    try {
      const stream=await navigator.mediaDevices.getUserMedia({video:{
        facingMode:{ideal:'environment'}, width:{ideal:1280},height:{ideal:1280}
      }});
      if (id!==attempt || document.hidden) return stream.getTracks().forEach(track=>track.stop());
      video.srcObject=stream;
      video.hidden=false;
      await video.play();
      function read() {
        if (id!==attempt || !video.srcObject) return;
        if (video.readyState>=2 && video.videoWidth) {
          const scale=Math.min(1,1100/Math.max(video.videoWidth,video.videoHeight));
          image.width=video.videoWidth*scale;
          image.height=video.videoHeight*scale;
          camera.drawImage(video,0,0,image.width,image.height);
          const frame=camera.getImageData(0,0,image.width,image.height);
          const hit=jsQR(frame.data,image.width,image.height,{inversionAttempts:'dontInvert'});
          if (hit) return accept(hit.data,answer);
        }
        scanTimer=setTimeout(read,220);
      }
      read();
    } catch { if (id===attempt) { stopCamera(); fail(); } }
  }
  el('invite').onclick=()=>transfer(t.share,wallURL+encodeWall(state));
  el('join').onclick=()=>scan(false);
  el('scanBack').onclick=()=>scan(true);
  el('pairStart').onclick=async()=>{
    const id=transfer('Wi-Fi …');
    try {
      const offer=await room.pair();
      if (id===attempt) transfer(t.pairHelp,offer,true);
    } catch { if (id===attempt) fail(true); }
  };
  el('back').onclick=()=>{ room.cancel(); setup(); refresh(); };
  code.onfocus=()=>code.select();
  let copyTimer;
  function copiedFeedback() {
    clearTimeout(copyTimer);
    el('copy').textContent='✓';
    showToast(el('wallStatus'),t.shareCopied,'shareCopied');
    copyTimer=setTimeout(()=>{
      if (code.readOnly && !el('transfer').hidden) el('copy').textContent=t.copy;
    },1800);
  }
  async function copy() {
    code.select();
    try {
      await navigator.clipboard.writeText(code.value);
      copiedFeedback();
    } catch {
      if (document.execCommand('copy')) copiedFeedback();
      else showToast(el('wallStatus'),t.shareFailed,'shareFailed');
    }
  }
  el('copy').addEventListener('click',()=>{ if (code.readOnly) copy(); });

  function fromURL() {
    if (!location.hash.startsWith('#wall=')) return;
    const data=wallURL+location.hash.slice(6);
    try { history.replaceState(null,'',location.pathname+location.search); } catch {}
    if (room.joined().length || !stage.hidden) return;
    try { snapshot(data); } catch { el('wallOpen').click(); fail(); }
  }
  window.addEventListener('hashchange',fromURL);
  fromURL();
})();
