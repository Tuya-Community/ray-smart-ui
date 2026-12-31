const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const assert = require('node:assert/strict');
const SmartUIAutoImport = require('./lib/auto-import').default;

function namedImportsPlugin(entryRoot) {
  const groups = require('./component-entries.json');
  const entries = new Map(groups.flatMap(group => group.names.map(name => [name, group.dir])));
  const escaped = entryRoot.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rootImport = /^@ray-js\/smart-ui(?:\/(?:es|lib)(?:\/index(?:\.js)?)?)?$/;
  return {
    name: 'smart-ui-named-imports',
    setup(build) {
      build.onResolve({ filter: new RegExp(`^(?:@ray-js/smart-ui(?:/(?:es|lib)(?:/index(?:\\.js)?)?)?|${escaped}(?:/(?:es|lib)(?:/index(?:\\.js)?)?)?)$`) }, args => {
        if (args.kind !== 'import-statement' || !fs.existsSync(args.importer)) return undefined;
        const ast = ts.createSourceFile(args.importer, fs.readFileSync(args.importer, 'utf8'), ts.ScriptTarget.Latest, true);
        const names = new Set();
        for (const node of ast.statements) {
          if (!ts.isImportDeclaration(node) || !rootImport.test(node.moduleSpecifier.text)) continue;
          const clause = node.importClause;
          if (!clause || clause.name || !clause.namedBindings || !ts.isNamedImports(clause.namedBindings)) return undefined;
          for (const item of clause.namedBindings.elements) names.add((item.propertyName || item.name).text);
        }
        if (!names.size || [...names].some(name => !entries.has(name))) return undefined;
        return { path: [...names].sort().join(','), namespace: 'smart-ui-imports', sideEffects: false };
      });
      build.onLoad({ filter: /.*/, namespace: 'smart-ui-imports' }, args => ({
        loader: 'js', resolveDir: entryRoot,
        contents: args.path.split(',').map(name => `export { ${name} } from ${JSON.stringify(path.join(entryRoot, 'es', entries.get(name), 'index.js'))};`).join('\n'),
      }));
    },
  };
}

const REGISTRATION_PLUGIN = 'smart-ui-page-registration';
// Matches the SDK under its current and legacy package names, wherever it is installed.
const SDK_COMPONENT =
  /(?:^|\/)(?:@tuya\/miniapp-smart-ui|@tuya-miniapp\/smart-ui)\/(lynx\/)?dist\//;

/** Renderer tree of a registered Smart UI SDK component, or undefined for other components. */
function smartUIComponentRenderer(request) {
  const match = typeof request === 'string' && SDK_COMPONENT.exec(request);
  if (!match) return undefined;
  return match[1] ? 'native' : 'webview';
}

/**
 * Ray build plugin: keep only the Smart UI implementation that matches each page's
 * own `renderer`, the same value SmartUIPage receives at runtime. Pages whose renderer
 * cannot be determined keep both: no page value while the app default is native, or
 * unknown (independent subpackages and functional pages are built without onAppConfig).
 */
function pageRegistrationPlugin() {
  let appConfigSeen = false;
  let appRenderer;
  return {
    name: REGISTRATION_PLUGIN,
    onAppConfig({ config }) {
      appConfigSeen = true;
      appRenderer = config && config.renderer;
      return config;
    },
    onPageConfig({ config }) {
      const using = config && config.usingComponents;
      if (!using) return config;
      let renderer = config.renderer;
      if (renderer !== 'native' && renderer !== 'webview') {
        if (!appConfigSeen || appRenderer === 'native') return config;
        renderer = 'webview';
      }
      const usingComponents = Object.fromEntries(
        Object.entries(using).filter(([, request]) => {
          const tree = smartUIComponentRenderer(request);
          return !tree || tree === renderer;
        })
      );
      return { ...config, usingComponents };
    },
  };
}

/** Preserve the consumer's config and hooks; do not generate or patch sources. */
function withSmartUI(config = {}, options = {}) {
  const mode = options.renderer || 'mixed';
  if (!['mixed', 'webview'].includes(mode)) throw new Error(`Unsupported Smart UI build renderer: ${mode}`);
  const registration = options.registration || 'all';
  if (!['all', 'page'].includes(registration)) {
    throw new Error(`Unsupported Smart UI registration: ${registration}`);
  }
  const entryRoot = path.join(__dirname, mode);
  const entries = path.join(entryRoot, 'es');
  const sdkRoot = path.dirname(require.resolve('@tuya/miniapp-smart-ui/package.json'));
  const previous = config.esbuildConfig;
  const plugins = (config.plugins || []).filter(
    plugin => !plugin || plugin.name !== REGISTRATION_PLUGIN
  );
  // A WebView-only build never imports the Lynx tree, so there is nothing to scope.
  if (mode === 'mixed' && registration === 'page') plugins.push(pageRegistrationPlugin());
  return {
    ...config,
    ...(config.plugins || plugins.length ? { plugins } : {}),
    importTransformer: [...(config.importTransformer || []).filter(value => value.libraryName !== '@ray-js/smart-ui'), SmartUIAutoImport],
    resolveAlias: {
      ...(config.resolveAlias || {}),
      // Raypack resolves aliases as directories, bypassing package exports.
      // Keep SDK subpaths on the same page context as named imports.
      '@ray-js/smart-ui/es': entries,
      '@ray-js/smart-ui/lib': entries,
      '@ray-js/smart-ui': entries,
      '@tuya/miniapp-smart-ui': sdkRoot,
      // Older SDK consumers still use this name; both names resolve one SDK.
      '@tuya-miniapp/smart-ui': sdkRoot,
    },
    esbuildConfig(opts) {
      const existing = typeof previous === 'function' ? previous(opts) : { ...opts, ...(previous || {}) };
      const append = value => ({ ...value, plugins: [namedImportsPlugin(entryRoot), ...(value.plugins || []).filter(plugin => plugin.name !== 'smart-ui-named-imports')] });
      return existing && typeof existing.then === 'function' ? existing.then(append) : append(existing);
    },
  };
}
function checkSmartUIHosts(dist, options = {}) {
  const app = JSON.parse(fs.readFileSync(path.join(dist, 'app.json'), 'utf8'));
  const pages = [
    ...(app.pages || []),
    ...(app.subPackages || []).flatMap(pkg => pkg.pages.map(page => `${pkg.root}/${page}`)),
  ];
  // Independent subpackages are built without the app config, as in pageRegistrationPlugin.
  const independent = new Set(
    (app.subPackages || [])
      .filter(pkg => pkg.independent)
      .flatMap(pkg => pkg.pages.map(page => `${pkg.root}/${page}`))
  );
  assert.ok(pages.length, 'No built pages found');
  const hosts = require('./page-hosts.json');
  for (const route of pages) {
    const config = JSON.parse(fs.readFileSync(path.join(dist, `${route}.json`), 'utf8'));
    const native = config.renderer === 'native';
    const components = Object.values(config.usingComponents || {});
    const scoped =
      config.renderer === 'native' ||
      config.renderer === 'webview' ||
      (app.renderer !== 'native' && !independent.has(route));
    if (options.registration === 'page' && scoped) {
      const foreign = components.find(value => {
        const tree = smartUIComponentRenderer(value);
        return tree && (tree === 'native') !== native;
      });
      const kind = native ? 'Lynx' : 'WebView';
      assert.ok(
        !foreign,
        `${route}: ${kind} page registers the other renderer's component: ${foreign}`
      );
    }
    for (const host of hosts) {
      const entry = components.find(
        value => value.endsWith(`/dist/${host}/index`) && value.includes('/lynx/') === native
      );
      assert.ok(
        entry,
        `${route}: missing ${native ? 'Lynx' : 'WebView'} ${host} host registration` +
          (native ? '. Check withSmartUI(config) from @ray-js/smart-ui/config and SmartUIPage.' : '')
      );
      assert.ok(
        fs.existsSync(path.join(dist, entry.replace(/^\//, '') + '.json')),
        `${route}: ${host} component file is missing: ${entry}`
      );
    }
  }
  return pages.length;
}

module.exports = { withSmartUI, namedImportsPlugin, checkSmartUIHosts };
