const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

function medCtx() {
  const start = html.indexOf('function medsOf(');
  const end = html.indexOf('function avatarHTML', start);
  assert.ok(start > 0 && end > start, 'med helpers not found');
  let saved = 0;
  const ctx = {
    console,
    RO: false,
    D: { meds: [{ id: 'm1', name: 'Inositol', dose: '2 g' }], medLog: {} },
    save: () => { saved++; },
    today: () => '2026-12-13',
    E: s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    __saved: () => saved
  };
  vm.createContext(ctx);
  vm.runInContext(html.slice(start, end) + '\nObject.assign(globalThis,{medsOf,medTakenOn,toggleMedTaken,medListHTML})', ctx);
  return ctx;
}

test('medicine tracker toggles today taken state and saves', () => {
  const ctx = medCtx();
  assert.equal(ctx.medTakenOn(ctx.D, 'm1', '2026-12-13'), false);
  assert.equal(ctx.toggleMedTaken('m1', '2026-12-13'), true);
  assert.equal(ctx.medTakenOn(ctx.D, 'm1', '2026-12-13'), true);
  assert.equal(ctx.__saved(), 1);
  assert.ok(ctx.medListHTML().includes('Inositol'));
  assert.ok(ctx.medListHTML().includes('data-med-toggle="m1"'));
  assert.equal(ctx.toggleMedTaken('m1', '2026-12-13'), true);
  assert.equal(ctx.medTakenOn(ctx.D, 'm1', '2026-12-13'), false);
});

test('meds survive backup validation whitelist', () => {
  assert.ok(html.includes("'meds','medLog'"), 'backup keys must include meds fields');
  assert.ok(html.includes("if('meds' in out&&!Array.isArray(out.meds))delete out.meds"), 'meds validation missing');
});

test('journal entries can be filtered by tag chips', () => {
  const start = html.indexOf('function renderJournalEntries');
  const end = html.indexOf('function bindJournalEntries', start);
  const block = html.slice(start, end);
  assert.ok(block.includes('window.journalTag'), 'tag filter state missing');
  assert.ok(block.includes('data-jtag='), 'tag chips missing');
  assert.ok(block.includes('chipsHTML'), 'tag chips are not rendered');
});
