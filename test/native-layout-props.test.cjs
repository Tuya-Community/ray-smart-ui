const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { readNativeLayoutProps } = require('../build/native-layout-props.cjs');

test('renderer generator reads component names from the installed MiniApp manifest', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'smart-ui-layout-'));
  t.after(() => fs.rmSync(root, { recursive: true }));
  const lynx = path.join(root, 'lynx');
  fs.mkdirSync(lynx);
  fs.writeFileSync(path.join(lynx, 'native-layout-props.json'), '["popup", "custom-component"]');
  assert.deepEqual(readNativeLayoutProps(root), new Set(['popup', 'custom-component']));
});

test('renderer generator fails when the installed MiniApp package has no manifest', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'smart-ui-layout-'));
  t.after(() => fs.rmSync(root, { recursive: true }));
  assert.throws(() => readNativeLayoutProps(root), /Cannot read Lynx layout prop manifest.*native-layout-props\.json/);
});
