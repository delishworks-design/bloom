const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

function quietCtx(rem) {
  const start = html.indexOf('function quietWindowMinutes');
  const end = html.indexOf('async function reminderSync', start);
  assert.ok(start > 0 && end > start, 'quiet helpers not found');
  const ctx = { console, D: { rem } };
  vm.createContext(ctx);
  vm.runInContext(html.slice(start, end) + '\nObject.assign(globalThis,{inQuietHours})', ctx);
  return ctx;
}

test('quiet hours handle overnight windows', () => {
  const ctx = quietCtx({ quietStart: '22:00', quietEnd: '07:00' });
  assert.equal(ctx.inQuietHours(23, 0), true);
  assert.equal(ctx.inQuietHours(6, 59), true);
  assert.equal(ctx.inQuietHours(7, 0), false);
  assert.equal(ctx.inQuietHours(12, 0), false);
  const day = quietCtx({ quietStart: '12:00', quietEnd: '13:00' });
  assert.equal(day.inQuietHours(12, 30), true);
  assert.equal(day.inQuietHours(13, 0), false);
  assert.equal(quietCtx({}).inQuietHours(23, 0), false);
});

test('global search finds journal, tasks, and requires two characters', () => {
  const start = html.indexOf('function globalSearch');
  const end = html.indexOf('function insights()', start);
  assert.ok(start > 0 && end > start, 'globalSearch not found');
  const ctx = { console, D: null };
  vm.createContext(ctx);
  vm.runInContext(html.slice(start, end) + '\nObject.assign(globalThis,{globalSearch})', ctx);
  const doc = {
    journal: [{ id: 'j1', d: '2026-12-13', title: 'Morning pages', t: 'Felt calm', tags: ['mood'] }],
    tasks: [{ id: 't1', t: 'Buy oats', from: '2026-12-14' }]
  };
  assert.deepEqual(Array.from(ctx.globalSearch('o', doc)), []);
  assert.equal(ctx.globalSearch('calm', doc)[0].type, 'journal');
  assert.equal(ctx.globalSearch('oats', doc)[0].type, 'task');
});

test('quiet settings, search card, and partner previews are wired', () => {
  assert.ok(html.includes('id="qStart"'), 'quiet start input missing');
  assert.ok(html.includes('id="qEnd"'), 'quiet end input missing');
  assert.ok((html.match(/inQuietHours\(/g) || []).length >= 5, 'quiet hours not enforced across schedulers');
  assert.ok(html.includes('id="gq"'), 'insights search missing');
  assert.ok(html.includes('globalSearch(gq.value)'), 'insights search not bound');
  assert.ok(html.includes('Preview for'), 'partner preview missing');
  assert.ok(html.includes('Journal stays private'), 'journal-hidden preview missing');
});
