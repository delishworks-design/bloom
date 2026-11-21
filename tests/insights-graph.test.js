const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const start = html.indexOf('function line(');
const end = html.indexOf('// @test-begin smart', start);
assert.ok(start > 0 && end > start, 'line() block not found');
const code = html.slice(start, end);

function makeLine(rows) {
  const ctx = {
    console,
    series: () => rows,
    fmt: d => String(d)
  };
  vm.createContext(ctx);
  vm.runInContext(code + '\nObject.assign(globalThis, { line })', ctx);
  return ctx;
}

test('insights line graph clamps out-of-range values and stays inside the card', () => {
  const ctx = makeLine([
    { d: '2026-11-19', v: 9 },
    { d: '2026-11-20', v: 5 },
    { d: '2026-11-21', v: 1 }
  ]);
  const out = ctx.line('energy', 3, 5, 'var(--teal)');
  assert.ok(out.startsWith('<svg'), 'expected an SVG graph');
  assert.ok(out.includes('overflow:hidden'), 'graph must not spill outside its box');
  assert.ok(!out.includes('overflow:visible'), 'remove the old overflow behaviour');
  for (const m of out.matchAll(/cy="(-?[\d.]+)"/g)) {
    const y = Number(m[1]);
    assert.ok(y >= 0 && y <= 110, `dot escaped the viewBox: ${y}`);
  }
});
