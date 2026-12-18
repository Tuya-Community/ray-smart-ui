const fs = require('node:fs');
const path = require('node:path');

function readNativeLayoutProps(packageRoot) {
  const manifest = path.join(packageRoot, 'lynx', 'native-layout-props.json');
  let components;
  try {
    components = JSON.parse(fs.readFileSync(manifest, 'utf8'));
  } catch (cause) {
    throw new Error(`Cannot read Lynx layout prop manifest at ${manifest}. Install a built MiniApp Smart UI package.`, { cause });
  }
  if (!Array.isArray(components) || components.some(name => typeof name !== 'string' || !/^[a-z][a-z0-9-]*$/.test(name))) {
    throw new Error(`Invalid Lynx layout prop manifest at ${manifest}: expected component directory names`);
  }
  return new Set(components);
}

module.exports = { readNativeLayoutProps };
