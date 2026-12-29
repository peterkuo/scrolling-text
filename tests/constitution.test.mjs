// The approved scope lives in KNOWLEDGE.md. Review a change against the
// previous independent copy before replacing this fingerprint.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8')
  .replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');

test('keep-scrolling-text | 單機播放及多機拼接', () => {
  const plan = JSON.parse(read('tools/test-profile.json'));
  const source = plan.sources.find(s => s.id === 'keep-scrolling-text');
  assert.equal(source?.kind, 'approved');
  assert.equal(source.source, 'docs/KNOWLEDGE.md');
  assert.equal(plan.status, 'confirmed');
  for (const id of ["main","chain"]) {
    assert.ok(plan.tasks.find(t => t.id === id)?.sources.includes(source.id), 'Detached task ' + id);
  }
  const sections = read(source.source).split(/^## /m)
    .filter(s => s.startsWith(source.section + '\n'));
  assert.equal(sections.length, 1, 'Missing or ambiguous decision source');
  const digest = createHash('sha256').update(sections[0].trim()).digest('hex');
  assert.equal(digest, '1295c1862545bfb632785907d4c69af5ff9f6a4db5d4b6527df2ae4e14bba4a7', '定案有變動。請比對上次核准的第一層及取代依據，不可自動更新指紋。');
});
