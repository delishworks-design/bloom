const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

function medItems(doc, ro) {
  const start = html.indexOf('const REM_MED_BASE=');
  const end = html.indexOf('async function medReminderSync', start);
  assert.ok(start > 0 && end > start, 'med reminder block not found');
  const ctx = { console, RO: !!ro, D: doc };
  vm.createContext(ctx);
  vm.runInContext(html.slice(start, end) + '\nObject.assign(globalThis,{medReminderItems,REM_MED_BASE})', ctx);
  return ctx;
}

test('medicine reminders only schedule valid times while reminders are on', () => {
  const doc = { rem: { on: true }, meds: [
    { id: 'a', name: 'Inositol', time: '08:00' },
    { id: 'b', name: 'Vitamin D', time: '25:99' },
    { id: 'c', name: 'Magnesium' }
  ] };
  const ctx = medItems(doc, false);
  const items = ctx.medReminderItems();
  assert.equal(items.length, 1);
  assert.equal(items[0].schedule.on.hour, 8);
  assert.equal(items[0].schedule.on.minute, 0);
  assert.ok(items[0].body.includes('Inositol'));
  assert.equal(medItems({ rem: { on: false }, meds: doc.meds }, false).medReminderItems().length, 0);
  assert.equal(medItems(doc, true).medReminderItems().length, 0);
});

test('appointment summary includes saved visit fields and medicines', () => {
  assert.ok(html.includes("ST.set('bloom_appt_fields'"), 'visit fields are not saved on-device');
  assert.ok(html.includes('fields:apptFields()'), 'appointment data does not include visit fields');
  assert.ok(html.includes("['Blood pressure',f.bp?esc(f.bp):blank]"), 'blood pressure row missing');
  assert.ok(html.includes('id="afSave"'), 'visit details save button missing');
  assert.ok(html.includes("E(k.medText||'None recorded')"), 'medicines row missing');
});

test('pairing card explains expiry and offers share', () => {
  assert.ok(html.includes('It expires after 24 hours.'), 'expiry guidance missing');
  assert.ok(html.includes('id="cpShare"'), 'share code button missing');
  assert.ok(html.includes("navigator.share({title:'Bloom pairing code'"), 'share handler missing');
});
