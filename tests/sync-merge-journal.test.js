const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./load');

test('same journal entry edited on both devices keeps both texts', () => {
  const ctx = load();
  const base = { savedAt: 1, journal: [{ id: 'j1', d: '2026-11-18', title: 'Day', t: 'base text' }], tasks: [], logs: {}, meals: {}, p: {}, rem: {} };
  const local = JSON.parse(JSON.stringify(base));
  local.journal[0].t = 'phone edit';
  const remote = JSON.parse(JSON.stringify(base));
  remote.journal[0].t = 'laptop edit';
  const merged = ctx.mergeDocsThreeWay(base, local, remote);
  const texts = merged.journal.map(j => j.t);
  assert.ok(texts.includes('phone edit'), 'local text lost: ' + texts.join(' | '));
  assert.ok(texts.includes('laptop edit'), 'remote text lost: ' + texts.join(' | '));
  const again = ctx.mergeDocsThreeWay(base, merged, remote);
  assert.equal(again.journal.length, 2, 'repeated merge duplicated the copy');
});
