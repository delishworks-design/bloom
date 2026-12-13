const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const start = html.indexOf('let errMem=[];');
const end = html.indexOf('function setDirtyFlag', start);
assert.ok(start > 0 && end > start, 'sync status block not found');
const code = html.slice(start, end);

function makeCtx(store) {
  const mem = Object.assign({}, store || {});
  const ctx = {
    console,
    Date,
    Math,
    JSON,
    ST: {
      get: k => (k in mem ? mem[k] : null),
      set: (k, v) => { mem[k] = String(v); },
      del: k => { delete mem[k]; }
    },
    navigator: { onLine: true },
    E: s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    document: { getElementById: () => null },
    user: 'a@b.c',
    sbRev: 0,
    __mem: mem
  };
  vm.createContext(ctx);
  vm.runInContext(code + '\nObject.assign(globalThis,{SYNC,setSyncState,syncLineText,loadRev,syncNoticeText,noteSyncMerge,dataHealthHTML})', ctx);
  return ctx;
}

test('synced state records a readable last-synced time', () => {
  const ctx = makeCtx();
  ctx.setSyncState('synced');
  assert.ok(ctx.SYNC.last > 0);
  assert.equal(ctx.__mem.bloom_sync_last, String(ctx.SYNC.last));
  const text = ctx.syncLineText();
  assert.ok(text.startsWith('Synced · just now'), text);
  assert.ok(text.includes('·'), text);
});

test('merge notice is stored and rendered in plain language', () => {
  const ctx = makeCtx();
  ctx.noteSyncMerge({ _sync: { conflicts: [
    { path: 'journal[0].t', status: 'unresolved' },
    { path: 'logs.2026-11-21.mood', status: 'unresolved' },
    { path: 'tasks', status: 'resolved' }
  ] } });
  const note = JSON.parse(ctx.__mem.bloom_sync_notice);
  assert.equal(note.count, 2);
  const text = ctx.syncNoticeText(note);
  assert.ok(text.includes('Merged changes from another device'), text);
  assert.ok(text.includes('journal'), text);
  assert.ok(text.includes('daily logs'), text);
  assert.ok(!text.includes('tasks'), text);
});

test('data health summarizes sync, counts, and account', () => {
  const ctx = makeCtx();
  ctx.D = { logs: { a: {} }, tasks: [{}], journal: [], meds: [{}], library: { books: { b: {} } } };
  ctx.user = 'a@b.c';
  ctx.sbUser = { email: 'a@b.c' };
  const out = ctx.dataHealthHTML();
  assert.ok(out.includes('Log days'), out);
  assert.ok(out.includes('Medicines'), out);
  assert.ok(out.includes('a@b.c'), out);
});

test('last synced time is restored after reload', () => {
  const last = Date.now() - 5 * 60000;
  const ctx = makeCtx({ bloom_sync_last: String(last) });
  ctx.loadRev('a@b.c');
  assert.equal(ctx.SYNC.last, last);
  assert.ok(ctx.syncLineText().startsWith('Last synced · 5 min ago'), ctx.syncLineText());
});
