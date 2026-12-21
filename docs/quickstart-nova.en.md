---
category: Guide
---

# Quick Start (Nova)

Nova (formerly codenamed Lynx) is Tuya MiniApp's native rendering engine. `@ray-js/smart-ui` provides page-scoped WebView/Nova dual rendering so you can migrate pages incrementally while keeping existing component and imperative APIs unchanged.

## Prerequisites & Installation

- `@ray-js/smart-ui`: `2.14.0-beta-1` or later
- `@ray-js/ray` and `@ray-js/cli`: `1.7.83` or later (WebView-only projects can keep their existing setup and remain supported from `1.7.58+`)

```bash
# Recommended: install with yarn
yarn add --exact @ray-js/smart-ui@2.14.0-beta-1
```

`@ray-js/smart-ui` pins exact versions of `@tuya/miniapp-smart-ui` and `@ray-js/components-ty-slider`. Your app only needs to depend on `@ray-js/smart-ui`.

If any third-party SDK in your project indirectly depends on `@ray-js/smart-ui`, unify the wrapper version via `resolutions` in `package.json` to prevent duplicate React Context instances:

```json
{
  "resolutions": {
    "@ray-js/smart-ui": "2.14.0-beta-1"
  }
}
```

## Step 1: Wrap `ray.config.ts` with `withSmartUI`

Whenever any page in your project uses Nova rendering, you must wrap your Ray config with `withSmartUI` in `ray.config.ts`. Setting page `renderer` alone or using `SmartUIAutoImport` by itself will not include the Nova component implementations.

```ts
import { RayConfig } from '@ray-js/types';
import { withSmartUI } from '@ray-js/smart-ui/config';

const config: RayConfig = {
  // Keep your existing resolveAlias, esbuildConfig, etc.
};

module.exports = withSmartUI(config, {
  registration: 'page',
});
```

`withSmartUI` preserves your existing aliases and esbuild hooks while enabling on-demand imports, narrowing root named imports from indirect SDKs, and resolving legacy package names. Do not manually alias `@tuya/miniapp-smart-ui` to `/lynx`.

### Build Options

- **`registration: 'page'` (recommended)**: By default (`registration: 'all'`), mixed builds register both WebView and Nova components in every page's `usingComponents`. Enabling `registration: 'page'` keeps only the set matching each page's `renderer`, avoiding unused templates and styles.
  - Requirement: every Smart UI component on a page must follow that page's `renderer` (no per-component `renderMode` overrides or nested opposite `SmartUIRendererContext`).
  - For independent subpackages, functional pages, or apps whose app-level default is `renderer: 'native'`, declare `renderer` explicitly on pages that should be trimmed.
- **`renderer: 'mixed' | 'webview'`**: Defaults to `'mixed'`. If you also build a WebView-only baseline from the same codebase, switch via an environment variable:

```ts
const isWebViewOnly = process.env.PANEL_RENDERER === 'webview';

module.exports = withSmartUI(config, {
  renderer: isWebViewOnly ? 'webview' : 'mixed',
  registration: 'page',
});
```

## Step 2: Declare `renderer: 'native'` in Page Config

Add `renderer: 'native'` to the config file of each page you migrate to Nova (for example, `src/pages/home/index.config.ts`). Other pages stay on WebView by default (or declare `renderer: 'webview'` explicitly):

```ts
export default {
  renderer: 'native' as const,
  navigationStyle: 'custom',
  disableScroll: true,
};
```

If your build toggles the home page renderer via an environment variable, centralize the mapping in a helper shared by both the page config and the page entry:

```ts
// src/utils/renderer.ts
export const isNovaHome = process.env.PANEL_RENDERER !== 'webview';

export function getHomePageRendererConfig() {
  return {
    renderer: (isNovaHome ? 'native' : 'webview') as 'native' | 'webview',
  };
}
```

## Step 3: Wrap Each Page Entry with `SmartUIPage`

Wrap every main-package and subpackage page that uses Smart UI (especially `DialogInstance`, `ToastInstance`, or `NotifyInstance`) with a static `SmartUIPage` boundary using the same `renderer` value:

```tsx
import React from 'react';
import { View } from '@ray-js/ray';
import { SmartUIPage } from '@ray-js/smart-ui';
import pageConfig from './index.config';

export default function HomePage() {
  return (
    <SmartUIPage renderer={pageConfig.renderer}>
      <View>
        {/* Page content */}
      </View>
    </SmartUIPage>
  );
}
```

### Composing with HOCs or Multiple Pages

If your pages already use initialization HOCs (such as `withInitialization`) or you want a shared wrapper across pages, extract a static helper and invoke it directly in each page module (preserving `ref` and props):

```tsx
import React from 'react';
import { SmartUIPage } from '@ray-js/smart-ui';

export function withSmartUIPageBoundary({
  component: Page,
  renderer,
  page,
}: {
  component: React.ElementType;
  renderer?: 'native' | 'webview';
  page: string;
}) {
  const Wrapped = React.forwardRef<unknown, Record<string, any>>((props, ref) => (
    <SmartUIPage renderer={renderer} route={page}>
      {React.createElement(Page, { ...props, ...(ref == null ? {} : { ref }) })}
    </SmartUIPage>
  ));
  Wrapped.displayName = `SmartUIPage(${page})`;
  return Wrapped;
}
```

```tsx
// src/pages/home/index.tsx
export default withSmartUIPageBoundary({
  component: withInitialization(Home),
  renderer: pageConfig.renderer,
  page: 'pages/home/index',
});
```

> Do not rely solely on an App-level runtime plugin to inject `SmartUIPage`; static imports allow Ray to collect host component registrations at build time.

### Mounting `Notify`

`SmartUIPage` mounts the default `Dialog` and `Toast` hosts automatically. If a page calls `NotifyInstance`, mount `<Notify id="smart-notify" />` statically inside the same `SmartUIPage`:

```tsx
import { Notify, SmartUIPage } from '@ray-js/smart-ui';

<SmartUIPage renderer={pageConfig.renderer}>
  <Home />
  <Notify id="smart-notify" />
</SmartUIPage>
```

## Step 4: Keep Existing Component & Instance APIs

Import components and imperative instances from `@ray-js/smart-ui` as before. Implementations are selected automatically from the page's `SmartUIPage` Context:

```tsx
import {
  Button,
  Popup,
  Picker,
  Slider,
  ToastInstance,
  DialogInstance,
  useSmartUIRenderer,
} from '@ray-js/smart-ui';
```

- No per-component `renderMode` props or `/lynx/dist` imports are needed.
- Pass `context` for async callbacks that must target the originating page.
- Call `useSmartUIRenderer()` (`'native' | 'webview'`) when business logic needs to branch on the active renderer.

## Step 5: Verify Host Registrations After Build

After running `ray build --target tuya`, run `checkSmartUIHosts` to verify Dialog/Toast host registrations and renderer isolation across all pages. Pass `{ registration: 'page' }` when page-scoped registration is enabled:

```bash
node -e "const { checkSmartUIHosts } = require('@ray-js/smart-ui/config'); console.log('Checked pages:', checkSmartUIHosts('dist/tuya', { registration: 'page' }))"
```

You can also wire this check into your `package.json` build script:

```json
{
  "scripts": {
    "build": "ray build --target tuya && node scripts/check-smart-ui-hosts.cjs"
  }
}
```

## Nova Layout & Styling Notes

- **Keep page-root direct children below 15**: Nova pages with 15 or more direct root children may drop elements. Wrap page content in a single `View` inside `SmartUIPage`; the built-in Dialog and Toast hosts share a single root container under Nova.
- **Inline layout for buttons and tags**: Nova does not have WebView's inline flow layout. Wrap side-by-side `Button` or `Tag` groups in a flex container:
  ```css
  .actions {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
  }
  ```
- **Keep dynamic text on one line**: `<View>Label {n}</View>` creates adjacent text nodes that Nova may stack vertically. Use a template string `<View>{`Label ${n}`}</View>` or a single `<Text>`.
- **Scope Picker mask resets to WebView**: Android Nova treats `mask-image: none` as an empty mask, hiding Picker columns. Scope any global reset with `:not(.smart-lynx-picker-columns)`:
  ```css
  .smart-picker__columns:not(.smart-lynx-picker-columns) {
    -webkit-mask-image: none !important;
    mask-image: none !important;
  }
  ```

For full implementation details, edge cases, and device verification checklists, see the [WebView & Nova (Lynx) Integration Guide (Chinese)](../README-LYNX.md).
