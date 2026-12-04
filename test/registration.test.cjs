const { test } = require('node:test');
const assert = require('node:assert/strict');
const { RayApi } = require('@ray-js/raypack/lib/bundle/ray-config-resolver');
const { withSmartUI } = require('../config.cjs');

const using = {
  'popup-index-web': '/_npm/@tuya/miniapp-smart-ui/dist/popup/index',
  'popup-index-lynx': '/_npm/@tuya/miniapp-smart-ui/lynx/dist/popup/index',
  'toast-index-legacy': '/_npm/@tuya-miniapp/smart-ui/dist/toast/index',
  'toast-index-outside': '/__/__/home/ci/node_modules/@tuya/miniapp-smart-ui/lynx/dist/toast/index',
  'inner-index': '/_npm/@ray-js/components-ty-slider/lib/inner/index',
  'local-index': '/components/dist/local/index',
};
const names = config => Object.keys(config.usingComponents).sort();

// Drive the plugin through Ray's own hook reducer, as create-app/create-page-config do.
// appConfig null skips onAppConfig, as independent subpackage and functional page builds do.
function build(rayConfig, appConfig = {}) {
  const api = new RayApi({ cwd: __dirname });
  // RayApi.loadConfig defaults a missing plugin list the same way.
  api.config = { ...rayConfig, plugins: rayConfig.plugins || [] };
  api.loadPlugin();
  if (appConfig) api.onAppConfig({ config: appConfig });
  return (config, page = 'pages/any/index') =>
    api.onPageConfig({ config: { ...config, usingComponents: { ...using } }, page });
}

test('page registration keeps only the implementation of the page renderer', () => {
  const page = build(withSmartUI({}, { registration: 'page' }));
  assert.deepEqual(names(page({ renderer: 'native' })), [
    'inner-index',
    'local-index',
    'popup-index-lynx',
    'toast-index-outside',
  ]);
  assert.deepEqual(names(page({ renderer: 'webview' })), [
    'inner-index',
    'local-index',
    'popup-index-web',
    'toast-index-legacy',
  ]);
  assert.deepEqual(
    names(page({})),
    names(page({ renderer: 'webview' })),
    'a page without renderer is WebView, as in SmartUIPage'
  );
});

test('page registration keeps both implementations when the page renderer is ambiguous', () => {
  const page = build(withSmartUI({}, { registration: 'page' }), { renderer: 'native' });
  assert.deepEqual(names(page({})), Object.keys(using).sort());
  assert.deepEqual(names(page({ renderer: 'webview' })), [
    'inner-index',
    'local-index',
    'popup-index-web',
    'toast-index-legacy',
  ]);
});

test('page registration keeps both implementations when the app config is unknown', () => {
  const page = build(withSmartUI({}, { registration: 'page' }), null);
  assert.deepEqual(names(page({})), Object.keys(using).sort());
  assert.deepEqual(names(page({ renderer: 'native' })), [
    'inner-index',
    'local-index',
    'popup-index-lynx',
    'toast-index-outside',
  ]);
  assert.deepEqual(names(page({ renderer: 'webview' })), [
    'inner-index',
    'local-index',
    'popup-index-web',
    'toast-index-legacy',
  ]);
  const webview = names(page({ renderer: 'webview' }));
  for (const appConfig of [{}, { renderer: 'webview' }]) {
    const known = build(withSmartUI({}, { registration: 'page' }), appConfig);
    assert.deepEqual(names(known({})), webview, 'a known non-native app scopes the page as WebView');
  }
});

test('default, WebView-only and unsupported registration options', () => {
  for (const options of [
    undefined,
    { registration: 'all' },
    { renderer: 'webview', registration: 'page' },
  ]) {
    const config = withSmartUI({}, options);
    assert.equal(config.plugins, undefined);
    assert.deepEqual(names(build(config)({ renderer: 'native' })), Object.keys(using).sort());
  }
  assert.throws(
    () => withSmartUI({}, { registration: 'renderer' }),
    /Unsupported Smart UI registration/
  );
});

test('page registration composes with existing Ray plugins and is not duplicated', () => {
  const calls = [];
  const existing = {
    name: 'existing',
    onPageConfig: ({ config }) => (calls.push(Object.keys(config.usingComponents).length), config),
  };
  const config = withSmartUI(withSmartUI({ plugins: [existing] }, { registration: 'page' }), {
    registration: 'page',
  });
  assert.deepEqual(
    config.plugins.map(plugin => plugin.name),
    ['existing', 'smart-ui-page-registration']
  );
  assert.equal(names(build(config)({ renderer: 'native' })).length, 4);
  assert.deepEqual(calls, [6]);
  assert.deepEqual(
    withSmartUI(config).plugins.map(plugin => plugin.name),
    ['existing']
  );
});
