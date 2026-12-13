const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('CSV export includes logs, tasks, journal, and medicines with quoting', () => {
  const start = html.indexOf('function csvCell');
  const end = html.indexOf('function exportCSV', start);
  assert.ok(start > 0 && end > start, 'CSV helpers not found');
  const ctx = { console, D: null };
  vm.createContext(ctx);
  vm.runInContext(html.slice(start, end) + '\nObject.assign(globalThis,{bloomCSVText})', ctx);
  const out = ctx.bloomCSVText({
    logs: { '2026-12-13': { flow: 'light', mood: 4, energy: 5, stress: 2, water: 7, sleep: 7.5, exMin: 20, tags: ['Cramps', 'Hunger'] } },
    tasks: [{ id: 't1', t: 'Walk, then read', from: '2026-12-13', time: '18:00', note: 'Say "hi"' }],
    done: { '2026-12-13': { t1: true } },
    journal: [{ d: '2026-12-13', title: 'Day, one', tags: ['mood'], t: 'Felt "okay"' }],
    meds: [{ id: 'm1', name: 'Inositol', dose: '2 g', time: '08:00' }],
    medLog: { '2026-12-13': { m1: 1 } }
  });
  for (const needle of ['LOGS', 'TASKS', 'JOURNAL', 'MEDICINES', '2026-12-13', '"Walk, then read"', '"Say ""hi"""', 'Inositol']) {
    assert.ok(out.includes(needle), 'missing in CSV: ' + needle);
  }
});

test('accessibility, onboarding, and CSV button are wired', () => {
  assert.ok(html.includes('button:focus-visible,a:focus-visible,input:focus-visible'), 'global focus ring missing');
  assert.ok(html.includes('@media(pointer:coarse)'), 'coarse-pointer tap targets missing');
  assert.ok(html.includes('date window, not one exact day'), 'onboarding explainer missing');
  assert.ok(html.includes('id="sCsv"'), 'CSV export button missing');
  assert.ok(html.includes("$('#sCsv').onclick=exportCSV"), 'CSV export handler missing');
});
