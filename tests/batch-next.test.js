const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('sync merges record a visible notice on push and pull', () => {
  assert.ok(html.includes('noteSyncMerge(merged)'), 'merge notice helper is not used');
  assert.ok(html.includes("id=\"syncNotice\""), 'sync card has no merge notice line');
  assert.ok(html.includes('after!==before'), 'pull merge is not detected');
});

test('backup import previews counts before merge or replace', () => {
  const start = html.indexOf('function importBackup');
  const end = html.indexOf('// @test-begin settingsBack', start);
  const block = html.slice(start, end);
  assert.ok(block.includes('Check this backup before you import it.'), 'preview heading missing');
  assert.ok(block.includes("countText('Backup',doc)"), 'backup counts missing');
  assert.ok(block.includes("countText('This phone now'"), 'current counts missing');
});

test('dashboard has a continue-reading card wired to the reader', () => {
  const start = html.indexOf('function cyclePage');
  const end = html.indexOf('function plannerPanels', start);
  const block = html.slice(start, end > start ? end : start + 8000);
  assert.ok(block.includes('readCurrentBook()'), 'dashboard does not look up the current book');
  assert.ok(block.includes('Continue reading'), 'continue-reading card missing');
  assert.ok(block.includes("openBook(rb.id)"), 'continue button does not open the book');
});
