---
category: 开发指南
---

# 快速开始（Nova）

Nova（原内部代号 Lynx）是涂鸦小程序的原生渲染引擎。`@ray-js/smart-ui` 提供了页面级的 WebView / Nova 双渲染接入能力，业务可以按页面粒度渐进迁移到 Nova，同时保留原有组件与命令式 API 用法。

## 环境要求与安装

- `@ray-js/smart-ui`：`2.14.0-beta-1` 及以上
- `@ray-js/ray`、`@ray-js/cli`：`1.7.83` 及以上（已有纯 WebView 项目保持原配置，继续支持 `1.7.58+`）

```bash
# 推荐使用 yarn 安装
yarn add --exact @ray-js/smart-ui@2.14.0-beta-1
```

底层 `@tuya/miniapp-smart-ui` 与 `@ray-js/components-ty-slider` 已由 `@ray-js/smart-ui` 精确锁定，业务项目只需安装 `@ray-js/smart-ui`，无需重复声明底层组件依赖。

如果项目中的第三方 SDK 间接依赖了 `@ray-js/smart-ui`，建议在 `package.json` 的 `resolutions` 中统一 `@ray-js/smart-ui` 版本，避免打包出两份 React Context：

```json
{
  "resolutions": {
    "@ray-js/smart-ui": "2.14.0-beta-1"
  }
}
```

## 第一步：在 `ray.config.ts` 中接入 `withSmartUI`

只要项目中有任意页面使用 Nova 渲染，就必须在 `ray.config.ts` 中使用 `withSmartUI` 包装原有配置。仅设置页面 `renderer` 或单独配置 `SmartUIAutoImport` 不会引入 Nova 组件实现。

```ts
import { RayConfig } from '@ray-js/types';
import { withSmartUI } from '@ray-js/smart-ui/config';

const config: RayConfig = {
  // 保留项目原有的 resolveAlias、esbuildConfig 等配置
};

module.exports = withSmartUI(config, {
  registration: 'page',
});
```

`withSmartUI` 会保留项目现有的别名与 esbuild 配置，同时自动完成官方按需导入、间接 SDK 根具名导入收窄以及新旧底层包名解析。请勿手动将 `@tuya/miniapp-smart-ui` alias 到 `/lynx`。

### 关键配置项

- **`registration: 'page'`（推荐）**：默认混合模式（`registration: 'all'`）会在每个页面的 `usingComponents` 中同时注册 WebView 与 Nova 两套组件；开启 `registration: 'page'` 后，每个页面只注册与自身 `renderer` 对应的一套组件，减少无关模板与样式打包。
  - 使用前提：页面内所有 Smart UI 组件均与该页 `renderer` 一致，不逐组件传入相反的 `renderMode`，也不在页面内嵌套相反渲染器的 `SmartUIRendererContext`。
  - 独立分包、功能页或 App 级默认 `renderer: 'native'` 的页面，如需按页裁剪，请在页面配置中显式声明 `renderer`。
- **`renderer: 'mixed' | 'webview'`**：默认为 `'mixed'`。若业务需要通过构建环境变量同时输出纯 WebView 对照包与 Nova 混合包，可按构建模式切换：

```ts
const isWebViewOnly = process.env.PANEL_RENDERER === 'webview';

module.exports = withSmartUI(config, {
  renderer: isWebViewOnly ? 'webview' : 'mixed',
  registration: 'page',
});
```

## 第二步：在页面配置中声明 `renderer: 'native'`

在需要启用 Nova 渲染的页面配置（如 `src/pages/home/index.config.ts`）中声明 `renderer: 'native'`；未迁移的分包或二级页面保持默认（或显式 `renderer: 'webview'`）即可：

```ts
export default {
  renderer: 'native' as const,
  navigationStyle: 'custom',
  disableScroll: true,
};
```

如果项目需要支持按环境变量在 Nova 与 WebView 之间切换首页渲染器，可以将映射集中到一个工具函数中，供页面配置和页面边界共同复用：

```ts
// src/utils/renderer.ts
export const isNovaHome = process.env.PANEL_RENDERER !== 'webview';

export function getHomePageRendererConfig() {
  return {
    renderer: (isNovaHome ? 'native' : 'webview') as 'native' | 'webview',
  };
}
```

## 第三步：在页面入口包裹 `SmartUIPage`

每个使用 Smart UI（尤其是 `DialogInstance`、`ToastInstance`、`NotifyInstance`）的主包和分包页面，都应在页面入口静态包裹一层 `SmartUIPage`，并复用同一 `renderer` 配置：

```tsx
import React from 'react';
import { View } from '@ray-js/ray';
import { SmartUIPage } from '@ray-js/smart-ui';
import pageConfig from './index.config';

export default function HomePage() {
  return (
    <SmartUIPage renderer={pageConfig.renderer}>
      <View>
        {/* 页面业务内容 */}
      </View>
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

### 使用 Notify 宿主

`SmartUIPage` 会自动挂载默认的 `Dialog` 与 `Toast` 宿主。如页面使用了 `NotifyInstance`，在同一 `SmartUIPage` 边界内静态挂载 `Notify`：

```tsx
import { Notify, SmartUIPage } from '@ray-js/smart-ui';

<SmartUIPage renderer={pageConfig.renderer}>
  <Home />
  <Notify id="smart-notify" />
</SmartUIPage>
```

## 第四步：沿用原有组件与实例 API

组件和命令式 API 均保持原有导入路径和用法，内部自动根据当前页面的 `SmartUIPage` Context 选择 Nova 或 WebView 实现：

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

- 业务无需逐组件传入 `renderMode`，也无需导入 `/lynx/dist`。
- 异步回调需要绑定原页面时，继续使用原 API 的 `context` 参数。
- 业务组件如需区分当前页渲染模式，可调用 `useSmartUIRenderer()`（返回 `'native' | 'webview'`）。

## 第五步：构建后校验宿主注册

Ray 构建完成后，建议运行 `checkSmartUIHosts` 校验所有页面的 Dialog/Toast 宿主注册与渲染器隔离情况。开启 `registration: 'page'` 时同时传入 `{ registration: 'page' }`：

```bash
node -e "const { checkSmartUIHosts } = require('@ray-js/smart-ui/config'); console.log('Checked pages:', checkSmartUIHosts('dist/tuya', { registration: 'page' }))"
```

也可以将校验脚本接入 `package.json` 的构建命令中，作为发布前门禁：

```json
{
  "scripts": {
    "build": "ray build --target tuya && node scripts/check-smart-ui-hosts.cjs"
  }
}
```

## Nova 页面常见注意点

- **控制页面根直接子节点数量**：Nova 页面根的直接子节点达到 15 个时可能出现漏渲染。建议在 `SmartUIPage` 内用一个 `View` 归拢业务内容；`SmartUIPage` 内置的 Dialog 与 Toast 宿主在 Nova 下合计只占用 1 个根节点。
- **同行排列按钮与标签**：Nova 没有 WebView 的 inline 流式布局。需要并排显示 `Button`、`Tag` 等组件时，在外层包一层 Flex 容器：
  ```css
  .actions {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
  }
  ```
- **保持动态文本同行**：`<View>内容 {n}</View>` 在 Nova 下可能将静态文本与表达式拆成两行。需要同行展示时使用模板字符串 `<View>{`内容 ${n}`}</View>` 或放入同一个 `<Text>`。
- **Picker 遮罩重置隔离**：Android Nova 宿主将 `mask-image: none` 视为清空遮罩，会导致 Picker 列不可见。若业务样式存在全局遮罩重置，请限定在 WebView：
  ```css
  .smart-picker__columns:not(.smart-lynx-picker-columns) {
    -webkit-mask-image: none !important;
    mask-image: none !important;
  }
  ```

更多底层细节、组件行为说明与完整真机验收清单，请参见 [WebView 与 Nova（Lynx）详细接入指南](../README-LYNX.md)。
