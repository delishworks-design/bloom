const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const start = html.indexOf('function bindJournalEntries');
const end = html.indexOf('// ---------- avatar', start);
assert.ok(start > 0 && end > start, 'bindJournalEntries block not found');

function makeDom() {
  const el = () => ({ value: '', onclick: null, oninput: null });
  const fields = { etTitle: el(), et: el(), etTags: el(), c2: el(), s2: el() };
  const buttons = {
    '[data-x]': [],
    '[data-pin]': [{ dataset: { pin: 'j1' }, onclick: null }],
    '[data-e]': [{ dataset: { e: 'j1' }, onclick: null }]
  };
  return {
    fields,
    buttons,
    document: {
      querySelectorAll: sel => buttons[sel] || [],
      getElementById: id => fields[id] || null
    }
  };
}

test('journal edit saves into the live document, not a stale captured copy', () => {
  const dom = makeDom();
  const stale = { journal: [{ id: 'j1', title: 'Old', t: 'Old body' }] };
  const live = { journal: [{ id: 'j1', title: 'Old', t: 'Old body' }] };
  let saved = 0;
  const ctx = {
    console,
    D: live,
    RO: false,
    save: () => { saved++ },
    renderJournalEntries: () => {},
    sheet: () => {},
    growAll: () => {},
    confirm: () => true,
    E: s => String(s == null ? '' : s),
    $: sel => dom.fields[sel.slice(1)] || null,
    document: dom.document
  };
  vm.createContext(ctx);
  vm.runInContext(html.slice(start, end) + '\nObject.assign(globalThis,{bindJournalEntries})', ctx);

  // Bind while the DOM still represents the old doc object.
  ctx.bindJournalEntries(stale, false);
  dom.buttons['[data-e]'][0].onclick();
  dom.fields.etTitle.value = 'Updated title';
  dom.fields.et.value = 'Updated body';
  dom.fields.etTags.value = 'cramps, mood';
  dom.fields.s2.onclick();

  assert.equal(saved, 1);
  assert.equal(live.journal[0].t, 'Updated body');
  assert.equal(live.journal[0].title, 'Updated title');
  assert.equal(Array.from(live.journal[0].tags).join(','), 'cramps,mood');
  assert.equal(stale.journal[0].t, 'Old body', 'must not edit the stale copy');
});
