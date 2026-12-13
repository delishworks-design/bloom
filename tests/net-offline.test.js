const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const start = html.indexOf('const OFFLINE_MSG=');
const end = html.indexOf('function errText', start);
assert.ok(start > 0 && end > start, 'net helpers not found');
const code = html.slice(start, end);

function makeCtx(store, onLine) {
  const mem = Object.assign({}, store || {});
  const ctx = {
    console, Date, Math,
    ST: { get: k => (k in mem ? mem[k] : null), set: (k, v) => { mem[k] = String(v); }, del: k => { delete mem[k]; } },
    navigator: { onLine: onLine !== false }
  };
  ctx.__mem = mem;
  vm.createContext(ctx);
  vm.runInContext(code + '\nObject.assign(globalThis,{isOffline,setNetFlag,netFlagFresh})', ctx);
  return ctx;
}

test('a stale offline flag does not block login when the browser is online', () => {
  const ctx = makeCtx({ bloom_net: '0', bloom_net_at: String(Date.now() - 10 * 60000) }, true);
  assert.equal(ctx.isOffline(), false);
});

test('a fresh offline flag is trusted briefly', () => {
  const ctx = makeCtx({ bloom_net: '0', bloom_net_at: String(Date.now()) }, true);
  assert.equal(ctx.isOffline(), true);
});

test('a fresh successful probe overrides a lying navigator.onLine', () => {
  const ctx = makeCtx({ bloom_net: '1', bloom_net_at: String(Date.now()) }, false);
  assert.equal(ctx.isOffline(), false);
});

test('login attempts are not pre-blocked by the offline flag', () => {
  assert.ok(!html.includes("if(isOffline()){formErr(OFFLINE_MSG);return}"), 'login submit still pre-blocks on isOffline');
  assert.ok(!html.includes("if(navigator.onLine===false)return null;"), 'sbInit still gates on navigator.onLine');
});
