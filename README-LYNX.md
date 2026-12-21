# Smart UI WebView 与 Nova（Lynx）接入

> 如需按步骤快速上手，请先阅读 [快速开始（Nova）](./docs/quickstart-nova.md)（[English](./docs/quickstart-nova.en.md)）。本文档提供完整的构建配置、布局差异与验收细节。

本版本由 `@ray-js/smart-ui` 统一提供 React 接口、WebView / Nova（原 Lynx）分流、页面宿主和构建配置。底层 `@tuya/miniapp-smart-ui` 与 Slider 由包装层精确依赖，业务只安装包装层。


## 同行排列按钮和标签

Lynx 没有 WebView 的 inline 流式布局。Button、Tag 等组件可以按内容收窄，同组组件需要并排时，请在业务页面用一层容器包住它们，并为容器设置以下样式：

```css
.actions {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
}
```

其中 `flex-wrap: wrap` 用于空间不足时换行。只需单行时可以省略。

### 让动态文字保持同行

在 Ray JSX 中，`<View>内容 {n}</View>` 里的固定文字和表达式会生成相邻的文本节点。Lynx 可能把这两段文字排成两行。需要同行显示时，可以用模板字符串生成一个文本值，或把整段文字放进同一个 `Text`：

```tsx
import { Text, View } from '@ray-js/ray';

const withTemplate = <View>{`内容 ${n}`}</View>;
const withText = <View><Text>内容{n}</Text></View>;
```

需要保留固定文字与变量之间的空格时，推荐模板字符串。

## 安装

```bash
yarn add --exact @ray-js/smart-ui@2.14.0-beta-1
```

当前版本（`2.14.0-beta-1`）精确依赖已发布的 `@tuya/miniapp-smart-ui@2.14.0-beta-0` 和 `@ray-js/components-ty-slider@1.0.0`。

本地联调时，可以用匹配的底层组件包构建 Ray 包，再用 `npm pack --ignore-scripts` 生成 tgz。业务可通过 `yarn add --exact file:vendor/<实际文件名>.tgz` 安装归档，构建只需能解析包装层声明的依赖。

已有 WebView 项目保持原来的导入和配置，继续支持 Ray `1.7.58` 及以上版本。Nova（Lynx）接入推荐使用已验证的 Ray `1.7.83` 及以上版本。

已有第三方 SDK 间接依赖包装层时，可在业务 resolutions 里统一包装层版本，防止出现第二份 React Context。业务不用再声明底层 SDK 的直接依赖或额外版本覆盖。若暂存旧 Slider resolution，核对它与本包锁定版本相同。

## 选择构建入口

包根、组件子路径和 `es`、`lib` 下的组件入口默认只引入 WebView 实现。已有 WebView 项目可以保留原来的导入和 Ray 配置，包括单独使用 `SmartUIAutoImport` 的项目。

**只要有页面使用 Lynx，就必须在 `ray.config.ts` 中接入 `withSmartUI`**。从允许零配置使用 Lynx 的预发布版升级时也要接入，包括通过第三方 SDK 使用组件的项目。只设置页面的 `renderer`、传入 `renderMode="lynx"` 或只配置按需导入都无法引入 Lynx 实现。

```ts
import { withSmartUI } from '@ray-js/smart-ui/config';

export default withSmartUI(existingRayConfig);
```

未接入时，开发环境下的 `<SmartUIPage renderer="native">` 和 `renderMode="lynx"` 会抛出接入提示。只在页面配置里写 `renderer: 'native'` 时，普通组件也会在宿主提供页面配置清单时检查该声明。清单属于宿主内部实现，发布前请用下文的 `checkSmartUIHosts` 检查构建产物。

`withSmartUI` 保留现有配置、别名和 esbuild hook，接入官方按需导入、间接 SDK 根具名导入收窄，以及新旧底层包名的统一解析。接入后的默认混合模式保留两种实现。纯 WebView 项目如需同时启用按需导入，可用以下配置。

```ts
export default withSmartUI(existingRayConfig, { renderer: 'webview' });
```

此选项只决定组件实现图，不能替代页面自身 renderer 配置。不要手动 alias 整个底层包到 `/lynx`；按页面配置 renderer，并通过包装层的公开入口使用组件。

### 按页面渲染器注册组件

混合构建默认使用 `registration: 'all'`。每个页面的 `usingComponents` 同时注册 WebView（`dist`）与 Lynx（`lynx/dist`）两套 Smart UI 组件。Lynx 页面的 bundle 会编入 WebView 版模板与样式，WebView 页面也会带上 Lynx 版组件的样式。需要按页面渲染器只注册一套组件时，使用以下配置。

```ts
export default withSmartUI(existingRayConfig, { registration: 'page' });
```

- 判定依据是页面配置的 `renderer`，即 `SmartUIPage` 收到的同一个值：`native` 只保留 `lynx/dist`，`webview` 只保留 `dist`。页面未声明时按 App 级 `renderer` 判定：App 级未设置或为 `webview` 时只保留 `dist`；App 级为 `native`，或构建时拿不到 App 级配置（独立分包、`functionalRoot` 功能页）时无法判定，该页保留两套。这些页面需要裁剪时显式声明 `renderer`。
- 只裁剪 `@tuya/miniapp-smart-ui`（含旧包名）的组件；业务和其他库的原生组件（包括 Slider 依赖的 `@ray-js/components-ty-slider`）不变。Dialog/Toast 宿主随页面渲染器保留对应的一套。
- 实现方式是 Ray 构建插件的 `onPageConfig` 钩子；纯 WebView 构建（`renderer: 'webview'`）本来就不引入 Lynx 实现，此选项不生效。
- 前提：页面内组件的实现必须与页面 renderer 一致。逐组件传 `renderMode`、或在页面内嵌套另一渲染器的 `SmartUIRendererContext` 时，另一套组件未注册，不能使用此选项。
- 构建后可用 `checkSmartUIHosts(dist, { registration: 'page' })` 额外检查没有页面注册另一端的组件。

此选项只决定页面注册，各页面实际产物由编译器按注册关系生成，正式构建仍须检查包体积。已知编译器行为（MiniPack 5.0.21）：只被 Lynx 页面注册的组件仍会生成 WebView 模板文件（`c-*.tpl.js`）；WebView 页面的组件不再被主包页面引用后，会复制到每个使用它的分包。

## 每页一个静态边界

页面 renderer 使用 Ray 已有的 `native / webview`。页面入口直接复用同一配置：

```tsx
import { SmartUIPage } from '@ray-js/smart-ui';
import pageConfig from './index.config';

export default function Page() {
  return (
    <SmartUIPage renderer={pageConfig.renderer}>
      <Home />
    </SmartUIPage>
  );
}
```

配置没有 renderer 字段时，可省略边界的 renderer（默认 WebView），或在配置中显式声明 `renderer: 'webview' as const`。包装已有 HOC 时保留其 props、ref 与初始化。所有需要命令式提示的主包/分包页面都使用静态边界；不要只靠 App 运行时插件注入。边界提供 Context，挂载 `smart-dialog`、`smart-toast` 并登记当前页模式；卸载只清理自己的登记，隐藏页面保留登记以支持显式 context 调用。

可选 `route` 应为无前导 `/` 的真实路由；通常无需传入，边界首次挂载捕获当前页面。特殊宿主初始化阶段尚取不到页面时，应传 `route` 或真实页面 `context`，避免实例找不到归属。不要在同一页面重复挂载边界或保留同 id 的 App 宿主。

### Lynx 页面根布局

Ray 页面交给 Lynx 渲染时，页面根的直接子节点达到 15 个就可能漏渲染。直接用 Ray 的 Lynx 页面应以一个 `View` 作为内容的根容器，避免在页面根平铺 15 个或更多节点。使用 `SmartUIPage` 的页面可以在边界内用一个 `View` 归拢业务内容，边界继续挂载 Dialog 和 Toast 宿主。

在 Lynx 下，`SmartUIPage` 将内置的 Dialog 和 Toast 放进一个零尺寸的绝对定位容器。这两个宿主合计占用一个页面根节点，业务内容仍按原来的层级渲染。业务显式挂载的 Notify 如果与内容同级，也计入根节点总数。

增加容器后，检查满高 `ScrollView` 的视口高度、长页滚动范围和固定底栏位置。需要保留 `height: 100%` 的 `ScrollView` 时，可以让它留在页面根，仅合并其余同级内容，确保根节点数低于触发阈值。

## 组件和实例沿用原 API

```tsx
import { Popup, Picker, Slider, ToastInstance, DialogInstance } from '@ray-js/smart-ui';
```

组件从页面 Context 自动选择实现，保持原 props、插槽、事件及 ref 转发；普通 Slider 与 RangeSlider 一起分流。业务无需逐组件传 renderMode，也无需导入 `/lynx/dist`。

ToastInstance / DialogInstance / NotifyInstance 自动选择当前页实现。异步任务绑定原页面时，继续传原 API 支持的 `context`。同名路由重复入栈优先按页面对象定位；clear/close 等清理操作处理两端队列，避免页面切换遗留提示。

Notify 宿主按实际使用静态挂载在边界内：

```tsx
<SmartUIPage renderer={pageConfig.renderer}>
  <Home />
  <Notify id="smart-notify" />
</SmartUIPage>
```

只调用 NotifyInstance 而不挂载同页面宿主不会显示。业务可通过 `useSmartUIRenderer()` 获取当前 Context 的 `native / webview`，用于业务自己的渲染分支。

### 关系组件的首帧

在 `renderer="native"` 的页面上，父子都使用 Ray 的 Lynx 包装时，Radio、Checkbox 和 GridItem 会在首帧读取父级数据。后续父级属性变化和 GridItem 顺序仍通过组件关系同步。直接使用 miniapp 组件时沿用原有关系同步，现有业务写法无需调整。

## 验证

组件库：`yarn build` → `yarn test` → `yarn verify:package` → `npm pack --ignore-scripts --dry-run`。prepack / prepublishOnly 会拦截缺失构建产物，发布前不会静默补编译。归档必须带 `es`、`lib`、`webview`、`mixed`、`lynx`、`config.cjs`、类型及清单。

业务 Ray 编译完成后，检查页面宿主注册：

```bash
node -e "const { checkSmartUIHosts } = require('@ray-js/smart-ui/config'); console.log(checkSmartUIHosts('dist/tuya'))"
```

检查默认 Dialog/Toast 的主包、分包注册、渲染分支和组件文件。使用 `registration: 'page'` 时传第二个参数 `{ registration: 'page' }`，同时检查各页面没有注册另一端的组件。自定义 selector 和 Notify 按实际场景另外核验。分别构建纯 WebView 与混合模式，检查最终页面 renderer、组件路径及包体积；通过业务已有类型、配置和 ESLint 门禁。

真机覆盖 Popup/Picker、Switch、Slider 拖动取消、Toast/Dialog 回调、跨页面实例归属、隐藏返回/卸载重进、目标平台和主题、大屏，以及播放器/地图上的遮挡和触摸恢复。源码测试与构建不替代真机验收。
