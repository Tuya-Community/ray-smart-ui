const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const esbuild = require('esbuild');
const root = path.resolve(__dirname, '..');
function runtime({ renderHosts = false } = {}) {
  let pages = [];
  const modules = {};
  const load = (name, relative) => {
    const text = fs.readFileSync(path.join(root, relative), 'utf8');
    const js = ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true, target: ts.ScriptTarget.ES2018, jsx: ts.JsxEmit.React } }).outputText;
    const output = { exports: {} };
    new Function('require', 'module', 'exports', js)(request => {
      if (request === '@ray-js/ray') {
        return { getCurrentPages: () => pages, View: renderHosts ? 'div' : ({ children }) => children };
      }
      if (request === './index' || request === '../renderer') return modules.context;
      if (request === './relation-props') return modules.relations;
      if (request === '../dialog') return { Dialog: props => renderHosts ? React.createElement('smart-dialog', props) : null };
      if (request === '../toast') return { Toast: props => renderHosts ? React.createElement('smart-toast', props) : null };
      return require(request);
    }, output, output.exports);
    modules[name] = output.exports;
    return output.exports;
  };
  const context = load('context', 'src/renderer/index.ts');
  load('relations', 'src/renderer/relation-props.tsx');
  const select = load('select', 'src/renderer/select.tsx');
  const page = load('page', 'src/smart-ui-page/index.tsx');
  return { ...context, ...select, ...page, pages: value => { pages = value; } };
}
test('component context is per page and a nested WebView boundary does not inherit native', () => {
  const r = runtime();
  const C = r.selectComponent(() => React.createElement('i', null, 'web'), () => React.createElement('i', null, 'native'), 'Probe');
  const html = renderToStaticMarkup(React.createElement(React.Fragment, null,
    React.createElement(C),
    React.createElement(r.SmartUIPage, { renderer: 'native', route: 'pages/home/index' },
      React.createElement(C),
      React.createElement(r.SmartUIRendererContext.Provider, { value: 'webview' }, React.createElement(C))),
    React.createElement(C)));
  assert.equal(html, '<i>web</i><i>native</i><i>web</i><i>web</i>');
});
test('Lynx groups only the built-in overlay hosts into one out-of-flow view', () => {
  const { SmartUIPage } = runtime({ renderHosts: true });
  const children = [React.createElement('i', { key: 'first' }), React.createElement('b', { key: 'last' })];
  const pageContent = '<i></i><b></b>';
  const hosts = '<smart-dialog id="smart-dialog"></smart-dialog><smart-toast id="smart-toast"></smart-toast>';
  const hostView = '<div id="smart-ui-page-hosts" style="position:absolute;left:0;top:0;width:0;height:0;overflow:visible">';
  assert.equal(renderToStaticMarkup(React.createElement(SmartUIPage, { renderer: 'native' }, children)),
    pageContent + hostView + hosts + '</div>');
  assert.equal(renderToStaticMarkup(React.createElement(SmartUIPage, null, children)), pageContent + hosts);
});
test('native slot metadata preserves named children and event/style identity', () => {
  const r = runtime(); let props;
  const C = r.selectComponent(() => null, value => { props = value; return null; }, 'Field', true);
  const onChange = () => {}; const customStyle = { height: 100 };
  renderToStaticMarkup(React.createElement(r.SmartUIPage, { renderer: 'native' }, React.createElement(C, { onChange, customStyle, slot: { topBar: React.createElement('i') } }, React.createElement('i', { slot: 'footer' }), React.createElement('i'))));
  assert.equal(props.onChange, onChange); assert.equal(props.customStyle, customStyle);
  assert.equal(props.lynxSlotNames, 'footer,top-bar'); assert.equal(props.lynxHasDefaultSlot, true);
});
test('native slot metadata is collected only by a reader', () => {
  const { selectComponent, SmartUIPage } = runtime();
  const element = React.createElement('i');
  const calls = [];
  const slot = Object.defineProperty({}, 'rightIcon', {
    enumerable: true,
    get() { calls.push('read slot'); return element; },
  });
  const observations = [];
  const record = name => props => { observations.push([name, props.lynxSlotNames]); return null; };
  const Field = selectComponent(record('web'), record('field'), 'Field', true);
  const Image = selectComponent(record('web'), record('image'), 'Image', false);
  renderToStaticMarkup(React.createElement(SmartUIPage, { renderer: 'native' },
    React.createElement(Field, { slot }),
    React.createElement(Image, { slot }),
    React.createElement(Field, { slot, renderMode: 'webview' })
  ));
  assert.deepEqual(calls, ['read slot']);
  assert.deepEqual(observations, [['field', 'right-icon'], ['image', undefined], ['web', undefined]]);
});

test('slot metadata follows Fragment content and preserves default zero', () => {
  const { nativeSlotMetadata } = runtime();
  const named = React.createElement('i', { slot: 'right-icon' });
  const children = React.createElement(React.Fragment, null, null, false, named);
  assert.deepEqual(nativeSlotMetadata({ children }), {
    lynxSlotNames: 'right-icon',
    lynxHasDefaultSlot: false,
  });
  assert.deepEqual(nativeSlotMetadata({ children: React.createElement(React.Fragment, null, children, 0) }), {
    lynxSlotNames: 'right-icon',
    lynxHasDefaultSlot: true,
  });
});

test('slot metadata is stable across order changes and preserves delimiter characters', () => {
  const { nativeSlotMetadata } = runtime();
  const element = React.createElement('i');
  const children = React.createElement('i', { slot: 'top-bar' });
  const first = nativeSlotMetadata({ slot: { topBar: element, 'left,right': element, '%': element }, children });
  const second = nativeSlotMetadata({ slot: { '%': element, 'left,right': element, topBar: element } });
  assert.equal(first.lynxSlotNames, '%25,left%2Cright,top-bar');
  assert.equal(first.lynxSlotNames, second.lynxSlotNames);
  assert.equal(first.lynxHasDefaultSlot, false);
});
test('Slider and RangeSlider inherit the page, with radius fallback only on native Slider', () => {
  const r = runtime(); let props;
  const host = value => { props = value; return null; }; host.RangeSlider = host;
  const C = r.selectComponent(host, host, 'Slider');
  renderToStaticMarkup(React.createElement(r.SmartUIPage, { renderer: 'native' }, React.createElement(C, { min: -10, value: 0, trackStyle: { borderRadius: 7 } })));
  assert.equal(props.lynxSlotNames, '');
  assert.equal(props.renderMode, 'lynx'); assert.equal(props.minTrackRadius, 7); assert.equal(props.value, 0);
  renderToStaticMarkup(React.createElement(r.SmartUIPage, { renderer: 'native' }, React.createElement(C.RangeSlider, { value: [1, 2] })));
  assert.deepEqual(props.value, [1, 2]); assert.equal(props.lynxHasDefaultSlot, false);
  renderToStaticMarkup(React.createElement(C, { minTrackRadius: 'inherit' }));
  assert.deepEqual(props, { minTrackRadius: 'inherit' });
});
test('instances choose the page or explicit context and register before child mount work', () => {
  const r = runtime(); const calls = [];
  const web = Object.assign(function(...args) { calls.push(['web', ...args]); return 'web'; }, { confirm() { return this; } });
  const native = Object.assign(function(...args) { calls.push(['native', ...args]); return 'native'; }, { confirm() { return this; } });
  const instance = r.selectInstance(web, native);
  const home = { route: 'pages/home/index', selectComponent() {} };
  const other = { route: 'pages/other/index', selectComponent() {} };
  r.pages([home]);
  function Child() { assert.equal(instance('hello'), 'native'); return null; }
  renderToStaticMarkup(React.createElement(r.SmartUIPage, { renderer: 'native' }, React.createElement(Child)));
  assert.equal(calls[0][1].context, home);
  r.pages([home, other]); assert.equal(instance.confirm({ message: 'other' }), web);
  let count = 0; assert.equal(instance.confirm({ context: () => { count++; return home; } }), native); assert.equal(count, 1);
});
test('page registration cleanup removes only its owner, including repeated routes', () => {
  const r = runtime(); const page = { route: 'pages/same/index' }; r.pages([page]);
  const cleanA = r.registerPageBoundary({}, { page, renderer: 'native' });
  const cleanB = r.registerPageBoundary({}, { page, renderer: 'webview' });
  assert.equal(r.resolveInstanceRenderer(page), 'webview'); cleanA();
  assert.equal(r.resolveInstanceRenderer(page), 'webview'); cleanB();
  assert.equal(r.resolveInstanceRenderer(page), 'webview');
});
test('clear and default options are applied to both renderer queues', () => {
  const r = runtime(); const calls = [];
  const endpoint = name => Object.assign(() => null, { clear: () => calls.push(name), setDefaultOptions: value => calls.push(value) });
  const i = r.selectInstance(endpoint('web'), endpoint('native')); i.clear(); i.setDefaultOptions(3);
  assert.deepEqual(calls, ['web', 'native', 3, 3]);
});
test('configuration composes hooks without dropping aliases, define, or plugins', () => {
  const { withSmartUI } = require('../config.cjs');
  const previous = { name: 'existing' };
  const c = withSmartUI({ resolveAlias: { keep: '/keep' }, importTransformer: [{ libraryName: 'other' }], esbuildConfig: opts => ({ ...opts, define: { SOME: '1' }, plugins: [previous] }) });
  const b = c.esbuildConfig({});
  assert.equal(c.resolveAlias.keep, '/keep'); assert.equal(c.importTransformer.length, 2);
  assert.equal(b.define.SOME, '1'); assert.ok(b.plugins.includes(previous));
  const d = withSmartUI(c); assert.equal(d.importTransformer.length, 2); assert.equal(d.esbuildConfig({}).plugins.filter(p => p.name === 'smart-ui-named-imports').length, 1);
  assert.throws(() => withSmartUI({}, { renderer: 'unsupported' }));
});
test('configuration preserves an asynchronous existing hook', async () => {
  const { withSmartUI } = require('../config.cjs');
  const result = await withSmartUI({ esbuildConfig: async opts => ({ ...opts, define: { ASYNC: '1' } }) }).esbuildConfig({});
  assert.equal(result.define.ASYNC, '1'); assert.equal(result.plugins[0].name, 'smart-ui-named-imports');
});
test('real esbuild keeps named imports narrow and WebView output excludes native wrappers', async () => {
  const { withSmartUI } = require('../config.cjs');
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'ray-smart-ui-imports-'));
  try {
    const entry = path.join(temp, 'entry.js'); fs.writeFileSync(entry, "import { Switch, Picker as Choose } from '@ray-js/smart-ui'; export { Switch, Choose };");
    for (const renderer of ['mixed', 'webview']) {
      const c = withSmartUI({}, { renderer });
      const opts = c.esbuildConfig({});
      const result = await esbuild.build({ ...opts, alias: c.resolveAlias, entryPoints: [entry], bundle: true, write: false, format: 'esm', metafile: true, external: ['react', 'react/*', 'lodash-es', '@ray-js/ray', '@ray-js/components-ty-slider', '@tuya/miniapp-smart-ui/*', path.dirname(require.resolve('@tuya/miniapp-smart-ui/package.json')) + '/*'] });
      const inputs = Object.keys(result.metafile.inputs).map(value => '/' + value).join('\n');
      assert.match(inputs, /smart-ui-imports:Picker,Switch/);
      assert.ok(!inputs.includes('/calendar/'));
      assert.equal(inputs.includes('/lynx/es/switch/'), renderer === 'mixed');
    }
  } finally { fs.rmSync(temp, { recursive: true, force: true }); }
});
test('public entry inventory and auto-import aliases are complete in ESM and CommonJS', () => {
  const groups = require('../component-entries.json');
  for (const kind of ['es', 'lib']) for (const group of groups) {
    assert.ok(fs.existsSync(path.join(root, kind, group.dir, 'index.js')));
    assert.ok(fs.existsSync(path.join(root, kind, group.dir, 'index.d.ts')));
  }
  const transform = require('../lib/auto-import').default;
  for (const name of ['NotifyInstance', 'ToastInstance', 'DialogInstance', 'SmartUIPage', 'useSmartUIRenderer', 'DateTimePicker']) {
    const request = transform.format(name, name).match(/from "([^"]+)"/)[1];
    assert.ok(fs.existsSync(path.join(root, request.replace('@ray-js/smart-ui/', ''), 'index.js')), request);
  }
  assert.match(fs.readFileSync(path.join(root, 'lynx/es/switch/Switch.js'), 'utf8'), /miniapp-smart-ui\/lynx\/dist\/switch\/index/);
  assert.doesNotMatch(fs.readFileSync(path.join(root, 'webview/es/switch/Switch.js'), 'utf8'), /miniapp-smart-ui\/lynx\//);
});

test('native layout props reach miniapp components under private names', () => {
  const source = fs.readFileSync(path.join(root, 'build/native-react-props.ts'), 'utf8');
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const mod = { exports: {} };
  new Function('require', 'exports', js)(() => ({ withReactProps: component => component }), mod.exports);
  const forward = mod.exports.withReactProps(props => props);
  assert.deepEqual(forward({ position: 'bottom', show: true }), { lynxPosition: 'bottom', show: true });
  assert.deepEqual(forward({ direction: 'horizontal' }), { lynxDirection: 'horizontal' });
});

test('WebView Slider bundles its inner control without the native gesture', async () => {
  const { withSmartUI } = require('../config.cjs');
  const config = withSmartUI({}, { renderer: 'webview' });
  const result = await esbuild.build({
    ...config.esbuildConfig({}), alias: config.resolveAlias,
    stdin: { contents: "export { Slider } from '@ray-js/smart-ui/es/slider'", resolveDir: root },
    bundle: true, write: false, metafile: true, format: 'esm',
    external: ['react', 'react/*', 'lodash-es', '@ray-js/ray', '*/inner/index', '*/gesture/index',
      path.dirname(require.resolve('@tuya/miniapp-smart-ui/package.json')) + '/*'],
  });
  const inputs = Object.keys(result.metafile.inputs);
  assert.ok(inputs.some(file => file.endsWith('components-ty-slider/lib/webview.js')));
  assert.ok(!inputs.some(file => file.includes('components-ty-slider/lib/lynx')));
});


async function sliderFixture(renderer) {
  const { outputFiles } = await esbuild.build({
    entryPoints: [path.join(root, renderer, 'lib/slider/index.js')],
    bundle: true,
    write: false,
    platform: 'node',
    loader: { '.less': 'empty' },
    external: ['react', 'react/*', '@ray-js/ray', '@tuya/miniapp-smart-ui/*',
      '*/gesture/index', '*/inner/index'],
  });
  const nodes = [];
  const Parent = React.createContext(null);
  function record(props) {
    const node = { ...props, parent: React.useContext(Parent) };
    nodes.push(node);
    return React.createElement(Parent.Provider, { value: node }, props.children);
  }
  function rayView(props) {
    if (props.style !== undefined) {
      assert.equal(Object.getPrototypeOf(props.style), Object.prototype, 'Ray View requires a style object');
      assert.ok(Object.keys(props.style).every(name => !/^\d+$/.test(name)), 'View style has CSS property keys');
    }
    return React.createElement(record, props);
  }
  function gesture({ config, className, rootStyle, bindstart }) {
    const style = Object.fromEntries(rootStyle.split(';').map(rule => rule.split(':')));
    return record({ id: config.instanceId, className, style, onTouchStart: bindstart });
  }
  const exported = { exports: {} };
  new Function('module', 'exports', 'require', outputFiles[0].text)(
    exported, exported.exports, request => {
      if (request === '@ray-js/ray') return { View: rayView, usePageEvent() {} };
      if (request === './gesture/index') return gesture;
      if (request === './inner/index') {
        return ({ instanceId, className, hotAreaStyle, barStyle }) =>
          record({ id: instanceId, className, style: hotAreaStyle, barStyle });
      }
      if (request.startsWith('@tuya/miniapp-smart-ui/')) return () => null;
      return require(request);
    }
  );
  return props => {
    nodes.length = 0;
    renderToStaticMarkup(React.createElement(exported.exports.Slider, {
      instanceId: 'slider',
      renderMode: renderer === 'lynx' ? 'lynx' : 'webview',
      ...props,
    }));
    return nodes.find(node => node.id === 'slider');
  };
}

test('exported Lynx Slider leaves placement to a caller class or inline layout', async () => {
  const render = await sliderFixture('lynx');
  for (const renderThreadGesture of [false, true]) {
    const callerClass = render({ className: 'pinned', renderThreadGesture });
    assert.match(callerClass.className, /(?:^| )pinned(?: |$)/);
    assert.equal(callerClass.parent, null);
    assert.equal(callerClass.style['margin-top'] ?? callerClass.style.marginTop, undefined);
    assert.equal(callerClass.style['margin-bottom'] ?? callerClass.style.marginBottom, undefined);

    const inline = render({
      style: { position: 'absolute', marginTop: 20, marginBottom: 8 },
      renderThreadGesture,
    });
    assert.equal(inline.parent, null);
    assert.equal(inline.style.position, 'absolute');
    assert.equal(inline.style['margin-top'] ?? inline.style.marginTop, '20px');
    assert.equal(inline.style['margin-bottom'] ?? inline.style.marginBottom, '8px');
  }
});

test('exported horizontal Lynx Slider keeps the rail and lower touch edge in CSS pixels', async () => {
  const render = await sliderFixture('lynx');
  for (const [props, top, height, railCenter, followingTop, width = '100%'] of [
    [{}, -12, 28, 2, 16],
    [{ renderThreadGesture: true }, -12, 28, 2, 16],
    [{ maxTrackWidth: 180 }, -12, 28, 2, 16, '180px'],
    [{ maxTrackHeight: 8, thumbHeight: 18, isShowTicks: true }, -5, 18, 4, 13],
    [{ maxTrackHeight: '40px', hideThumbButton: true }, 6, 28, 20, 40],
    [{ maxTrackHeight: '26px', thumbHeight: 18, parcel: true, parcelMargin: 2 }, 2, 22, 13, 26],
  ]) {
    const slider = render(props);
    assert.equal(typeof slider.onTouchStart, 'function');
    assert.equal(slider.parent, null);
    assert.equal(slider.style.width, width);
    const marginTop = slider.style['margin-top'] ?? slider.style.marginTop;
    const marginBottom = slider.style['margin-bottom'] ?? slider.style.marginBottom;
    assert.equal(marginTop, `${top}px`);
    assert.equal(marginBottom, `${Math.max(0, top)}px`);
    const minHeight = slider.style['min-height'] ?? slider.style.minHeight;
    assert.equal(minHeight, props.parcel ? 'calc(18px + 4px)' : `${height}px`);
    const offset = Number.parseFloat(marginTop);
    assert.equal(offset + height / 2, railCenter);
    const lowerEdge = offset + height;
    const nextSiblingTop = lowerEdge + Number.parseFloat(marginBottom);
    assert.equal(nextSiblingTop, followingTop);
    assert.ok(nextSiblingTop >= lowerEdge, 'the following sibling must start at or below the touch root');
  }
});

test('exported vertical parcel Slider keeps its Lynx minimum without changing WebView', async () => {
  const props = { isVertical: true, parcel: true, useParcelPadding: false, thumbHeight: 2, parcelMargin: 2 };
  const native = await sliderFixture('lynx');
  const web = await sliderFixture('webview');
  const nativeBar = native({ ...props, barStyle: { minHeight: 4 } }).children.find(child =>
    child?.props?.style?.minHeight === '4px');
  assert.ok(nativeBar);
  assert.ok(native(props).children.find(child => child?.props?.style?.minHeight === '6px'));
  assert.doesNotMatch(web(props).barStyle, /min-height/);
});

test('native relation wrappers pass nearest parent defaults, keep private fields out of WebView, and preserve standalone props', () => {
  const r = runtime();
  const calls = [];
  const component = name => r.selectComponent(
    props => { if (props.id) calls.push([props.id, props.lynxParentProps]); return props.children ?? null; },
    props => { if (props.id) calls.push([props.id, props.lynxParentProps]); return props.children ?? null; },
    name
  );
  const [RadioGroup, Radio, CheckboxGroup, Checkbox, Grid, GridItem] =
    ['RadioGroup', 'Radio', 'CheckboxGroup', 'Checkbox', 'Grid', 'GridItem'].map(component);
  const h = React.createElement;
  renderToStaticMarkup(h(r.SmartUIPage, { renderer: 'native' },
    h(RadioGroup, { value: 'outer', disabled: true },
      h(Radio, { id: 'radio-outer' }),
      h(RadioGroup, { value: 'inner', preventDefault: true, direction: 'horizontal' },
        h(Radio, { id: 'radio-inner' })),
      h(RadioGroup, { renderMode: 'webview' },
        h(Radio, { id: 'different-parent-renderer' }))),
    h(CheckboxGroup, { value: ['a'], direction: 'horizontal' },
      h(Checkbox, { id: 'selected', dataName: 'a' }),
      h(Checkbox, { id: 'unselected', 'data-name': 'b' })),
    h(Grid, { columnNum: 2, gutter: '8px', border: false },
      h(GridItem, { id: 'grid-item' }),
      h(GridItem, { id: 'webview-child', renderMode: 'webview' })),
    h(Radio, { id: 'standalone' })));
  renderToStaticMarkup(h(Grid, { renderMode: 'lynx' }, h(GridItem, { id: 'webview-page', renderMode: 'lynx' })));
  assert.deepEqual(calls, [
    ['radio-outer', { value: 'outer', parentDisabled: true, direction: '', preventDefault: false }],
    ['radio-inner', { value: 'inner', parentDisabled: false, direction: 'horizontal', preventDefault: true }],
    ['different-parent-renderer', undefined],
    ['selected', { value: true, parentDisabled: false, direction: 'horizontal' }],
    ['unselected', { value: false, parentDisabled: false, direction: 'horizontal' }],
    ['grid-item', { columnNum: 2, border: false, gutter: '8px', center: true, square: false,
      direction: '', clickable: false, iconSize: '', reverse: false }],
    ['webview-child', undefined],
    ['standalone', undefined],
    ['webview-page', undefined],
  ]);
});
