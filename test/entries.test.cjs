const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const esbuild = require('esbuild');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { RayApi } = require('@ray-js/raypack/lib/bundle/ray-config-resolver');
const { withSmartUI } = require('../config.cjs');

const root = path.resolve(__dirname, '..');
const sdk = path.dirname(require.resolve('@tuya/miniapp-smart-ui/package.json'));
const external = [
  'react', 'react/*', '@ray-js/ray', '@ray-js/components-ty-slider',
  '@tuya/miniapp-smart-ui/*', sdk + '/*',
];

async function bundle(contents, config = {}) {
  return esbuild.build({
    ...config.esbuildConfig?.({}), alias: config.resolveAlias,
    stdin: { contents, resolveDir: root }, tsconfigRaw: {},
    bundle: true, write: false, metafile: true, format: 'cjs', external,
  });
}

test('unconfigured root, ESM, CommonJS and component imports only reach WebView', async () => {
  for (const source of [
    "export { Button, SmartUIPage, ToastInstance, Slider } from '@ray-js/smart-ui'",
    "export { Button } from '@ray-js/smart-ui/button'",
    "export { Button } from '@ray-js/smart-ui/es/button/index.js'",
    "module.exports = require('@ray-js/smart-ui/lib/button')",
    "module.exports = require('@ray-js/smart-ui')",
  ]) {
    const result = await bundle(source);
    const inputs = Object.keys(result.metafile.inputs);
    assert.ok(inputs.some(file => file.endsWith('/button/Button.js')), source);
    assert.deepEqual(inputs.filter(file => file.includes('lynx/')), [], source);
    assert.doesNotMatch(result.outputFiles[0].text, /miniapp-smart-ui\/lynx\//, source);
  }
});

test('Ray registers the SDK imports reached through each build entry', async () => {
  const web = '@tuya/miniapp-smart-ui/dist/button/index';
  const native = '@tuya/miniapp-smart-ui/lynx/dist/button/index';
  for (const [config, webPage, nativePage] of [
    [{}, [web], [web]],
    [withSmartUI({}), [web, native], [web, native]],
    [withSmartUI({}, { registration: 'page' }), [web], [native]],
    [withSmartUI({}, { renderer: 'webview' }), [web], [web]],
  ]) {
    const result = await bundle("export { Button } from '@ray-js/smart-ui/button'", config);
    const requests = Object.values(result.metafile.outputs)[0].imports
      .map(item => item.path.replaceAll('\\', '/').split('node_modules/').pop())
      .filter(request => request.startsWith('@tuya/miniapp-smart-ui/'));
    const api = new RayApi({ cwd: root });
    api.config = { plugins: [], ...config };
    api.loadPlugin();
    api.onAppConfig({ config: {} });
    for (const [renderer, expected] of [['webview', webPage], ['native', nativePage]]) {
      const page = api.onPageConfig({ config: { renderer, usingComponents: { ...requests } } });
      assert.deepEqual(Object.values(page.usingComponents).sort(), expected);
    }
  }
});

async function renderEntries(config, page = {}, manifest) {
  const result = await bundle(`
    export { SmartUIPage } from '@ray-js/smart-ui/smart-ui-page';
    export { Button } from '@ray-js/smart-ui/lib/button';
    export { useSmartUIRenderer } from '@ray-js/smart-ui/es/renderer';
    export { Slider } from '@ray-js/smart-ui/es/slider';
  `, config);
  const mod = { exports: {} };
  const load = request => {
    if (request === '@ray-js/ray') return { getCurrentPages: () => [page], usePageInstance: () => page, View: 'div' };
    if (request.includes('miniapp-smart-ui/')) {
      return (request.includes('/lynx/') ? 'native-' : 'web-') + request.split('/').at(-2);
    }
    if (request.includes('components-ty-slider')) return 'slider-control';
    return require(request);
  };
  new Function('module', 'exports', 'require', '__appCode__', result.outputFiles[0].text)(mod, mod.exports, load, manifest);
  return mod.exports;
}

test('the WebView default reports native boundaries and explicit Lynx components', async () => {
  const { SmartUIPage, Button, Slider } = await renderEntries();
  const h = React.createElement;
  assert.match(renderToStaticMarkup(h(Button)), /<web-button/);
  for (const element of [
    h(SmartUIPage, { renderer: 'native' }),
    h(Button, { renderMode: 'lynx' }),
    h(Slider.RangeSlider, { renderMode: 'lynx' }),
  ]) {
    assert.throws(() => renderToStaticMarkup(element), /withSmartUI.*@ray-js\/smart-ui\/config/);
  }
});

test('a native page configuration reports missing setup even without a page boundary', async () => {
  const page = { route: 'pages/home/index' };
  const { Button } = await renderEntries(undefined, page, {
    'root://app.json': { pages: { 'pages/home/index': 'page://p-home' } },
    'page://p-home.json': { renderer: 'native' },
  });
  assert.throws(() => renderToStaticMarkup(React.createElement(Button)), /withSmartUI/);
});

test('legacy alias paths preserve all JavaScript and declaration exports', async () => {
  const fs = require('node:fs');
  for (const [alias, target] of [
    ['date-time-picker', 'datetime-picker'],
    ['toast-instance', 'toast'],
    ['dialog-instance', 'dialog'],
  ]) {
    for (const format of ['es', 'lib']) {
      for (const branch of ['', 'webview', 'lynx']) {
        const declaration = fs.readFileSync(
          path.join(root, branch, format, alias, 'index.d.ts'), 'utf8'
        );
        assert.equal(declaration.trim(), `export * from '../${target}';`);
      }
      const result = await bundle(
        `export * from '@ray-js/smart-ui/${format}/${alias}'`
      );
      const expected = await bundle(
        `export * from '@ray-js/smart-ui/${format}/${target}'`
      );
      const exports = output => Object.values(output.metafile.outputs)[0].exports.sort();
      assert.deepEqual(exports(result), exports(expected), `${format}/${alias}`);
    }
  }
});

test('Progress.Circle preserves the legacy API in every WebView entry mode', async () => {
  const h = React.createElement;
  for (const config of [{}, withSmartUI({}), withSmartUI({}, { renderer: 'webview' })]) {
    const result = await bundle("export { Progress } from '@ray-js/smart-ui/progress'", config);
    const mod = { exports: {} };
    const load = request => {
      if (request === '@ray-js/ray') {
        return { getCurrentPages: () => [], usePageInstance: () => ({}) };
      }
      if (request.includes('miniapp-smart-ui/')) {
        return (request.includes('/lynx/') ? 'native-' : 'web-') + request.split('/').at(-2);
      }
      return require(request);
    };
    new Function('module', 'exports', 'require', result.outputFiles[0].text)(
      mod, mod.exports, load
    );
    assert.ok(mod.exports.Progress.Circle, 'Progress.Circle must remain available');
    assert.match(renderToStaticMarkup(h(mod.exports.Progress.Circle)), /<web-circle/);
  }
});

test('configured subpaths share the page renderer across import styles', async () => {
  const h = React.createElement;
  for (const [options, renderer] of [
    [{}, 'native'],
    [{ registration: 'page' }, 'native'],
    [{ renderer: 'webview' }, 'webview'],
  ]) {
    const { SmartUIPage, Button, useSmartUIRenderer } = await renderEntries(withSmartUI({}, options));
    function Child() {
      return h(Button, null, useSmartUIRenderer());
    }
    const html = renderToStaticMarkup(h(SmartUIPage, { renderer }, h(Child)));
    const prefix = renderer === 'native' ? 'native' : 'web';
    assert.match(html, new RegExp(`<${prefix}-button[^>]*>${renderer}</${prefix}-button>`));
    assert.match(html, new RegExp(`<${prefix}-toast `));
    assert.match(html, new RegExp(`<${prefix}-dialog `));
  }
});
