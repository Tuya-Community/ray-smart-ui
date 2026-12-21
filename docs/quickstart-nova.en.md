---
category: Guide
---

# Quick Start (Nova)

This guide covers integrating and using `@ray-js/smart-ui` in Ray MiniApps with Nova rendering enabled. For how to enable Nova and adapt general MiniApp pages to Nova, see the official [Nova Development Guide](https://developer.tuya.com/cn/miniapp/develop/ray/guide/nova).

`@ray-js/smart-ui` provides page-scoped WebView/Nova dual rendering while keeping existing component and imperative APIs unchanged. WebView-only projects can upgrade without modifying `ray.config.ts` and will continue bundling only the WebView implementation.

## Prerequisites & Installation

- `@ray-js/smart-ui`: `2.14.0-beta-1` or later
- `@ray-js/ray` and `@ray-js/cli`: `1.7.83` or later (WebView-only projects remain supported from `1.7.58+`)

```bash
# Recommended: install with yarn
yarn add --exact @ray-js/smart-ui@2.14.0-beta-1
```

`@ray-js/smart-ui` pins exact versions of `@tuya/miniapp-smart-ui` and `@ray-js/components-ty-slider`. Your app only needs to install `@ray-js/smart-ui`.

If any third-party SDK indirectly depends on `@ray-js/smart-ui`, unify the version via `resolutions` in `package.json` to avoid duplicate React Context instances:

```json
{
  "resolutions": {
    "@ray-js/smart-ui": "2.14.0-beta-1"
  }
}
```

## Step 1: Wrap `ray.config.ts` with `withSmartUI`

Whenever any page uses Nova rendering, wrap your Ray config with `withSmartUI` in `ray.config.ts`. Setting page `renderer` alone or using `SmartUIAutoImport` by itself will not include the Nova component implementations.

```ts
import { RayConfig } from '@ray-js/types';
import { withSmartUI } from '@ray-js/smart-ui/config';

const config: RayConfig = {
  // Keep your existing resolveAlias, esbuildConfig, etc.
};

export default withSmartUI(config, {
  registration: 'page',
});
```

`withSmartUI` preserves your existing aliases and esbuild hooks while enabling on-demand imports, narrowing root named imports from indirect SDKs, and resolving legacy package names. Do not manually alias `@tuya/miniapp-smart-ui` to `/lynx`.

### Build Options

- **`registration: 'page'` (recommended)**: By default (`registration: 'all'`), mixed builds register both WebView and Nova components in every page's `usingComponents`. Enabling `registration: 'page'` registers only the Smart UI set matching each page's `renderer`.
  - Requirement: every Smart UI component on a page must follow that page's `renderer` (no per-component `renderMode` overrides or nested `SmartUIPage` with the opposite `renderer`).
  - For independent subpackages, functional pages, or apps whose app-level default is `renderer: 'native'`, declare `renderer` explicitly on pages that should be trimmed.
- **`renderer: 'mixed' | 'webview'`**: Defaults to `'mixed'`. If your project also builds a WebView-only bundle from the same codebase, toggle it via an environment variable:

```ts
const isWebViewOnly = process.env.PANEL_RENDERER === 'webview';

export default withSmartUI(config, {
  renderer: isWebViewOnly ? 'webview' : 'mixed',
  registration: 'page',
});
```

## Step 2: Wrap Each Page Entry with `SmartUIPage`

Wrap every main-package and subpackage page that uses Smart UI (especially `DialogInstance`, `ToastInstance`, or `NotifyInstance`) with a static `SmartUIPage` boundary reusing the page config's `renderer` (in TypeScript, use `as const` in `index.config.ts` so `renderer` narrows to `'native' | 'webview'`):

```tsx
import React from 'react';
import { SmartUIPage } from '@ray-js/smart-ui';
import pageConfig from './index.config';

export default function HomePage() {
  return (
    <SmartUIPage renderer={pageConfig.renderer}>
      <Home />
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

`SmartUIPage` mounts the default `Dialog` and `Toast` hosts automatically. If a page uses `NotifyInstance`, mount `<Notify id="smart-notify" />` statically inside the same `SmartUIPage`:

```tsx
import { Notify, SmartUIPage } from '@ray-js/smart-ui';

<SmartUIPage renderer={pageConfig.renderer}>
  <Home />
  <Notify id="smart-notify" />
</SmartUIPage>
```

## Step 3: Keep Existing Component & Instance APIs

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
- Call `useSmartUIRenderer()` (`'native' | 'webview'`) when business logic needs to check the active Smart UI renderer.

## Step 4: Verify Host Registrations After Build

After running `ray build --target tuya`, run `checkSmartUIHosts` to verify Dialog/Toast host registrations and renderer isolation across all pages. Pass `{ registration: 'page' }` when page-scoped registration is enabled:

```bash
node -e "const { checkSmartUIHosts } = require('@ray-js/smart-ui/config'); console.log('Checked pages:', checkSmartUIHosts('dist/tuya', { registration: 'page' }))"
```

You can also chain this check directly into your `package.json` build script:

```json
{
  "scripts": {
    "build": "ray build --target tuya && node -e \"require('@ray-js/smart-ui/config').checkSmartUIHosts('dist/tuya', { registration: 'page' })\""
  }
}
```

## Smart UI Usage Notes

- **`SmartUIPage` host nodes**: Under Nova, `SmartUIPage` groups the built-in `Dialog` and `Toast` hosts into a single container node (1 root child in total); an explicitly mounted `Notify` counts as an additional sibling node.
- **Side-by-side `Button` and `Tag` components**: Wrap sibling `Button` or `Tag` elements in a container with `display: flex; flex-direction: row; flex-wrap: wrap;`.
- **Scoping `Picker` / `DatetimePicker` mask resets**: If global styles reset `mask-image: none` on `.smart-picker__columns`, scope the selector with `:not(.smart-lynx-picker-columns)` so columns remain visible on Android Nova:
  ```css
  .smart-picker__columns:not(.smart-lynx-picker-columns) {
    -webkit-mask-image: none !important;
    mask-image: none !important;
  }
  ```

For full dual-renderer implementation details and verification guidelines, see the [WebView & Nova Integration Guide (Chinese)](../README-LYNX.md).
