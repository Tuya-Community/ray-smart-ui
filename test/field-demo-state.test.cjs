const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const test = require('node:test');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const demoFile = path.join(root, 'example/src/pages/field/index.tsx');
const stringsFile = path.join(root, 'example/src/i18n/strings.ts');

function loadSource(file, requireModule) {
  const compiled = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2017,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  }).outputText;
  const mod = new Module(file);
  mod.filename = file;
  mod.require = requireModule;
  mod._compile(compiled, file);
  return mod.exports.default;
}

function createDemo() {
  const state = [];
  let cursor = 0;
  const react = {
    useState(initial) {
      const index = cursor++;
      if (!(index in state)) state[index] = initial;
      return [
        state[index],
        value => {
          state[index] = value;
        },
      ];
    },
  };
  const jsx = (type, props) => ({ type, props });
  const Demo = loadSource(demoFile, name => {
    if (name === 'react') return react;
    if (name === 'react/jsx-runtime') return { jsx, jsxs: jsx, Fragment: 'Fragment' };
    if (name === '@ray-js/ray') return { Image: 'Image', View: 'View' };
    if (name === '@ray-js/smart-ui') {
      return Object.fromEntries(['Field', 'Button', 'CellGroup', 'Icon'].map(type => [type, type]));
    }
    if (name === '@/components') return { DemoBlock: 'DemoBlock' };
    if (name === '../../i18n') return { getLang: key => key };
    return {};
  });
  return () => {
    cursor = 0;
    const tree = Demo();
    const fields = [];
    function visit(node) {
      if (!node || typeof node !== 'object') return;
      if (Array.isArray(node)) return node.forEach(visit);
      if (node.type === 'Field') fields.push(node.props);
      visit(node.props?.children);
    }
    visit(tree);
    return fields;
  };
}

test('基础输入框保留原文，两个框相互独立', () => {
  const render = createDemo();
  let fields = render();
  fields[0].onChange({ detail: 'Ray7' });
  fields = render();
  assert.equal(fields[0].value, 'Ray7');
  assert.equal(fields[1].value, '');
  assert.equal(fields[2].value, '');
  fields[1].onChange({ detail: 'second' });
  fields = render();
  assert.equal(fields[0].value, 'Ray7');
  assert.equal(fields[1].value, 'second');
  fields[0].onChange({ detail: '' });
  fields[0].onChange({ detail: '重新输入' });
  fields = render();
  assert.equal(fields[0].value, '重新输入');
  assert.equal(fields[1].value, 'second');
});

test('增强事件示例通过 callback 替换输入，不污染基础用法', () => {
  const render = createDemo();
  let fields = render();
  fields[0].onChange({ detail: 'original' });
  fields[1].onChange({ detail: 'other' });
  let replacement;
  assert.equal(fields[2].extraEventParams, true);
  fields[2].onChange({
    detail: {
      value: 'Ray7',
      callback: data => {
        replacement = data;
      },
    },
  });
  fields = render();
  assert.deepEqual(replacement, { value: 'test7' });
  assert.equal(fields[2].value, 'test7');
  assert.equal(fields[0].value, 'original');
  assert.equal(fields[1].value, 'other');
  fields[2].onChange({
    detail: {
      value: '',
      callback: data => {
        replacement = data;
      },
    },
  });
  fields = render();
  assert.deepEqual(replacement, { value: '' });
  assert.equal(fields[2].value, '');
});

test('替换规则有中英文说明并在示例中使用', () => {
  const strings = loadSource(stringsFile, () => {
    throw new Error('词条文件不应有依赖');
  });
  assert.match(strings.zh.fieldModifyInputTip, /test.*最后一个字符/);
  assert.match(strings.en.fieldModifyInputTip, /test.*last character/);
  assert.match(fs.readFileSync(demoFile, 'utf8'), /Strings\.getLang\('fieldModifyInputTip'\)/);
});
