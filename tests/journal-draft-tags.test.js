const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('daily log includes PMOS/PCOS symptom chips', () => {
  const m = html.match(/const TAGS=\[.*?\];/);
  assert.ok(m, 'TAGS not found');
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(m[0] + '\nObject.assign(globalThis,{TAGS})', ctx);
  for (const tag of ['Acne', 'Cramps', 'Hair shedding', 'Excess thirst', 'Dark skin patches', 'Missed period', 'Hunger']) {
    assert.ok(ctx.TAGS.includes(tag), 'missing tag: ' + tag);
  }
});

test('journal composer restores and clears an autosaved draft', () => {
  const start = html.indexOf('function pJournal');
  const end = html.indexOf('function renderJournalEntries', start);
  assert.ok(start > 0 && end > start, 'pJournal block not found');
  const block = html.slice(start, end);
  assert.ok(block.includes("const draftKey='bloom_journal_draft'"), 'draft key missing');
  assert.ok(block.includes("ST.get(draftKey)"), 'draft is not restored');
  assert.ok(block.includes('Draft restored on this phone.'), 'restored draft is not announced');
  assert.ok(block.includes('el.oninput=saveDraft'), 'draft is not saved while typing');
  assert.ok(block.includes('ST.del(draftKey)'), 'draft is not cleared after save');
});
