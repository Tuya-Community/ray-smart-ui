---
category: 开发指南
---

# 快速开始（Nova）

本文档介绍在启用 Nova 渲染的 Ray 小程序中接入和使用 `@ray-js/smart-ui`。小程序如何开启 Nova 渲染以及 Nova 的通用页面适配规范，请先阅读涂鸦官方 [Nova 开发指南](https://developer.tuya.com/cn/miniapp/develop/ray/guide/nova)。

`@ray-js/smart-ui` 提供页面级 WebView / Nova 双渲染接入能力，组件与命令式 API 沿用原有写法。纯 WebView 项目升级后不改动 `ray.config.ts` 即可继续仅引入 WebView 实现，不影响打包体积。

## 版本要求与安装

- `@ray-js/smart-ui`：`2.14.0-beta-1` 及以上
- `@ray-js/ray`、`@ray-js/cli`：`1.7.83` 及以上（纯 WebView 项目继续支持 `1.7.58+`）

```bash
# 推荐使用 yarn 安装
yarn add --exact @ray-js/smart-ui@2.14.0-beta-1
```

底层 `@tuya/miniapp-smart-ui` 与 `@ray-js/components-ty-slider` 已由 `@ray-js/smart-ui` 精确锁定，业务项目只需安装 `@ray-js/smart-ui`，无需重复声明底层依赖。

如果项目中有第三方 SDK 间接依赖 `@ray-js/smart-ui`，请在 `package.json` 的 `resolutions` 中统一 `@ray-js/smart-ui` 版本，避免打包出两份 React Context：

```json
{
  "resolutions": {
    "@ray-js/smart-ui": "2.14.0-beta-1"
  }
}
```

## 第一步：在 `ray.config.ts` 中接入 `withSmartUI`

只要项目中有任意页面使用 Nova 渲染，就必须在 `ray.config.ts` 中使用 `withSmartUI` 包装原有配置。仅配置页面 `renderer` 或单独使用 `SmartUIAutoImport` 不会引入 Nova 版组件实现。

```ts
import { RayConfig } from '@ray-js/types';
import { withSmartUI } from '@ray-js/smart-ui/config';

const config: RayConfig = {
  // 保留项目原有的 resolveAlias、esbuildConfig 等配置
};

export default withSmartUI(config, {
  registration: 'page',
});
```

`withSmartUI` 会保留项目现有的别名与 esbuild 配置，并内置按需导入、间接 SDK 根具名导入收窄及新旧底层包名解析。请勿手动将 `@tuya/miniapp-smart-ui` alias 到 `/lynx`。

### 配置项说明

- **`registration: 'page'`（推荐）**：默认混合模式（`registration: 'all'`）会在每个页面的 `usingComponents` 中同时注册 WebView 与 Nova 两套组件；开启 `registration: 'page'` 后，每个页面只注册与自身 `renderer` 对应的一套 Smart UI 组件。
  - 前提：页面内所有 Smart UI 组件与该页 `renderer` 保持一致（不逐组件传相反的 `renderMode`，也不在页面内嵌套相反 `renderer` 的 `SmartUIPage`）。
  - 独立分包、功能页或 App 级默认 `renderer: 'native'` 的页面，如需按页裁剪，需在页面配置中显式声明 `renderer`。
- **`renderer: 'mixed' | 'webview'`**：默认为 `'mixed'`。若项目需通过构建开关同时输出纯 WebView 包与 Nova 混合包，可按需切换：

```ts
const isWebViewOnly = process.env.PANEL_RENDERER === 'webview';

export default withSmartUI(config, {
  renderer: isWebViewOnly ? 'webview' : 'mixed',
  registration: 'page',
});
```

## 第二步：在页面入口包裹 `SmartUIPage`

每个使用 Smart UI（尤其是 `DialogInstance`、`ToastInstance`、`NotifyInstance`）的主包和分包页面，在页面入口静态包裹一层 `SmartUIPage`，并复用页面配置中的 `renderer`（TypeScript 项目建议在 `index.config.ts` 中使用 `as const` 保留字面量类型）：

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

### 配合 HOC 或多页面统一包装

当页面外层已有初始化 HOC（如 `withInitialization`）或需要统一包装多个页面时，可以抽一个静态包装函数并在各页面文件中静态调用（保留 `ref` 与 props）：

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

> 请勿仅通过 App 级运行时插件动态注入 `SmartUIPage`；静态导入才能让 Ray 在构建期正确收集各页面的宿主组件注册。

### 使用 `Notify` 宿主

`SmartUIPage` 默认挂载 `Dialog` 与 `Toast` 宿主。如页面使用了 `NotifyInstance`，需在同一 `SmartUIPage` 边界内静态挂载 `Notify`：

```tsx
import { Notify, SmartUIPage } from '@ray-js/smart-ui';

<SmartUIPage renderer={pageConfig.renderer}>
  <Home />
  <Notify id="smart-notify" />
</SmartUIPage>
```

## 第三步：沿用原有组件与实例 API

组件和命令式 API 均保持原有导入路径与用法，内部自动根据当前页面的 `SmartUIPage` Context 选择 Nova 或 WebView 实现：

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

- 无需逐组件传入 `renderMode`，也无需导入 `/lynx/dist`。
- 异步回调需要绑定原页面时，继续使用原 API 支持的 `context` 参数。
- 业务如需判断当前页 Smart UI 渲染器，可调用 `useSmartUIRenderer()`（返回 `'native' | 'webview'`）。

## 第四步：构建后校验宿主注册

Ray 构建完成后，运行 `checkSmartUIHosts` 校验各页面的 Dialog/Toast 宿主注册与渲染器隔离情况；开启 `registration: 'page'` 时传入 `{ registration: 'page' }`：

```bash
node -e "const { checkSmartUIHosts } = require('@ray-js/smart-ui/config'); console.log('Checked pages:', checkSmartUIHosts('dist/tuya', { registration: 'page' }))"
```

也可以直接串进 `package.json` 的 `build` 脚本作为构建门禁：

```json
{
  "scripts": {
    "build": "ray build --target tuya && node -e \"require('@ray-js/smart-ui/config').checkSmartUIHosts('dist/tuya', { registration: 'page' })\""
  }
}
```

## Smart UI 使用注意点

- **`SmartUIPage` 宿主节点**：在 Nova 页面下，`SmartUIPage` 会将内置的 `Dialog` 与 `Toast` 宿主收拢进单个容器节点（合计占 1 个页面根节点）；显式挂载的 `Notify` 会额外计入同级节点数。
- **`Button`、`Tag` 同行排列**：需要并排展示多个 `Button` 或 `Tag` 时，在外层容器显式设置 `display: flex; flex-direction: row; flex-wrap: wrap;`。
- **`Picker` / `DatetimePicker` 遮罩重置隔离**：若业务全局样式对 `.smart-picker__columns` 重置了 `mask-image: none`，请用 `.smart-lynx-picker-columns` 隔离，避免 Android Nova 下时间列不可见：
  ```css
  .smart-picker__columns:not(.smart-lynx-picker-columns) {
    -webkit-mask-image: none !important;
    mask-image: none !important;
  }
  ```

更多 Smart UI 双端实现细节与验证说明见 [WebView 与 Nova 详细接入指南](../README-LYNX.md)。
