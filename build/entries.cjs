const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const kebab = name => name.replace(/[A-Z]/g, c => '-' + c.toLowerCase()).replace(/^-/, '');

function writeModule(dir, source, format = 'es') {
  fs.mkdirSync(dir, { recursive: true });
  const code = format === 'es' ? source : ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2018 },
  }).outputText;
  fs.writeFileSync(path.join(dir, 'index.js'), code);
}

function defaultEntry(group, format) {
  const definitions = group.names.map(name => {
    if (name.endsWith('Instance') || !/^[A-Z]/.test(name)) return `export const ${name} = Web.${name};`;
    const checked = `/* @__PURE__ */ withWebViewCheck(Web.${name}, '${name}')`;
    const value = name === 'SmartUIPage' ? checked : `process.env.NODE_ENV === 'production' ? Web.${name} : ${checked}`;
    return `export const ${name} = ${value};`;
  });
  return `import * as Web from '../../webview/${format}/${group.dir}';
import { withWebViewCheck } from '../renderer/webview';
${definitions.join('\n')}
`;
}

function mixedEntry(group, slotReaders) {
  const definitions = group.names.map(name => {
    if (name.endsWith('Instance')) return `export const ${name} = /* @__PURE__ */ selectInstance(Web.${name}, Native.${name});`;
    if (!/^[A-Z]/.test(name)) return `export const ${name} = Web.${name};`;
    const readsSlots = !slotReaders || slotReaders.includes(kebab(name)) || slotReaders.includes(group.dir);
    return `export const ${name} = /* @__PURE__ */ selectComponent(Web.${name}, Native.${name}, '${name}', ${readsSlots});`;
  });
  return `import * as Web from '../../../webview/es/${group.dir}';
import * as Native from '../../../lynx/es/${group.dir}';
import { selectComponent, selectInstance } from '../../../es/renderer/select';
${definitions.join('\n')}
`;
}

function writeEntries(groups, slotReaders) {
  // Raypack aliases all JS imports to one ESM tree so SDKs share the page context.
  const mixed = path.join(root, 'mixed/es');
  for (const dir of ['', 'smart-ui-page']) {
    writeModule(path.join(mixed, dir), fs.readFileSync(path.join(root, 'es', dir, 'index.js')));
  }
  for (const branch of ['webview', 'mixed']) {
    writeModule(path.join(root, branch, 'es/renderer'), "export * from '../../../es/renderer';\n");
  }
  for (const group of groups) {
    if (group.dir === 'renderer') continue;
    for (const format of ['es', 'lib']) {
      writeModule(path.join(root, format, group.dir), defaultEntry(group, format), format);
    }
    if (group.dir === 'smart-ui-page') continue;
    writeModule(path.join(mixed, group.dir), mixedEntry(group, slotReaders));
    for (const name of group.names) {
      const alias = kebab(name);
      if (groups.some(value => value.dir === alias)) continue;
      const declaration = path.join(root, 'es', alias, 'index.d.ts');
      const source = fs.existsSync(declaration)
        ? fs.readFileSync(declaration, 'utf8')
        : `export { ${name} } from '../${group.dir}';\n`;
      writeModule(path.join(mixed, alias), source);
      for (const format of ['es', 'lib']) {
        for (const branch of ['', 'webview', 'lynx']) {
          const dir = path.join(root, branch, format, alias);
          writeModule(dir, source, format);
          fs.writeFileSync(path.join(dir, 'index.d.ts'), source);
        }
      }
    }
  }
}

module.exports = { writeEntries };
