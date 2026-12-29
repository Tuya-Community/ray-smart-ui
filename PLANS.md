# v2.14.2（未发布）

发布计划（正式发布日期待定）

# v2.14.1

发布计划（计划正式发布日期：2026.12.29）

- [x] datetime-picker：首次渲染时同步更新滚轮选项和选中位置，减少打开弹窗时空列的等待时间（[PR #266](https://github.com/Tuya-Community/miniapp-smart-ui/pull/266)）。
- [x] picker：保持 `change` 原有触发时机，修复安卓上回调偶尔读到旧选中值，导致倒计时分钟列联动错误的问题（[PR #265](https://github.com/Tuya-Community/miniapp-smart-ui/pull/265)）。
- [x] picker：修复交替滚动多列时，前一列的选中高亮反复闪烁的问题（[PR #267](https://github.com/Tuya-Community/miniapp-smart-ui/pull/267)）。
- [x] picker：修复外部更新受控值后，滚轮已定位到新选项但高亮仍停留在旧选项的问题（[PR #269](https://github.com/Tuya-Community/miniapp-smart-ui/pull/269)）。
- [x] iPhone Duo：缓存机型判断，减少重复读取同步系统信息。折叠和旋转时仍实时测量布局（[PR #268](https://github.com/Tuya-Community/miniapp-smart-ui/pull/268)）。

# v2.14.0

发布计划（计划正式发布日期：2026.12.24）

- [x] 新增 Nova 渲染支持，提供独立组件产物及配套 Ray 接入能力，保持现有 WebView 入口和组件行为不变（[PR #252](https://github.com/Tuya-Community/miniapp-smart-ui/pull/252)）。

- [x] datetime-picker：修复同时滚动前两列时选中样式闪烁的遗留问题，以及快速交替滚动月、日列后高亮卡在旧日期的问题（[PR #260](https://github.com/Tuya-Community/miniapp-smart-ui/pull/260)）。

# v2.13.9

发布计划（计划正式发布日期：2026.12.17）

- [x] nav-bar：修复旧版 minipack 无法解析 Duo 胶囊对齐样式导致构建失败的问题，保持 Duo 与非 Duo 的现有布局和交互行为。
- [x] tabs：修复 iOS 首次进入页面时选中下划线偶发偏移的问题。等标签布局稳定后再计算位置。
- [x] index-bar：首次布局未就绪时重新测量锚点，修复滚动时误吸顶并高亮末项的问题（[PR #254](https://github.com/Tuya-Community/miniapp-smart-ui/pull/254)）。
- [x] picker-column：修复 2026 年 10 月 28 日的选项缓存改动（[458e90c](https://github.com/Tuya-Community/miniapp-smart-ui/commit/458e90c122e2bd87ce4d5dcc073aad963a761f91)）引入的滚轮卡顿。重复下发相同选项时跳过重绘，避免打断惯性滚动；同时修复首次拖动失效及选项变化后停到失效位置的问题（[PR #255](https://github.com/Tuya-Community/miniapp-smart-ui/pull/255)）。短拖松手吸附时，仅更新选项文案会保留吸附动画。
- [x] switch：修正文档中的受控状态示例（[PR #248](https://github.com/Tuya-Community/miniapp-smart-ui/pull/248)）。
- [x] bottom-sheet：修复拖拽后关闭再打开时仍停留在上次吸附高度的问题。重开时恢复配置的初始档位，未配置时恢复内容的自然高度（[PR #253](https://github.com/Tuya-Community/miniapp-smart-ui/pull/253)）。

# v2.13.8

发布计划（发布正式时间：2026.12.8）

- [x] 适配 iPhone Duo：调整 Toast、Dialog、Popup、ActionSheet、BottomSheet 的定位与安全区，NavBar 避让宿主胶囊并在页面返回时刷新布局，Tabs 在窗口变化后重新计算位置。适配仅对 Duo 机型生效，非 Duo 设备保持原有行为（[PR #242](https://github.com/Tuya-Community/miniapp-smart-ui/pull/242)）。
- [x] 支持独立 Canary 预览发布，补充 SmartUI Duo 接入与 Headless 回归指南。
- [x] picker：修复恢复已保存时间或替换受控列数据时，滚轮显示旧选项、指定索引未重新定位的问题；保留未受控列及 `autoReset=false` 的原有行为（[PR #235](https://github.com/Tuya-Community/miniapp-smart-ui/pull/235)）。

# v2.13.7

发布计划（正式发布时间待定）

- [x] field: 普通输入不再每次回写 `textarea` 的 `innerValue`，减少 iOS 中间连续删除时光标跳到末尾的组件侧触发条件（[pull/231](https://github.com/Tuya-Community/miniapp-smart-ui/pull/231)），测试版本：`2.13.7-beta-1`。

# v2.13.6

发布计划（发布正式时间：2026.9.24 周四）

> 本轮 beta 版本号在 `@tuya/miniapp-smart-ui` 新包名下重新计数，与 v2.13.5 里同名的 `2.13.5-beta-*`（旧包名 `@tuya-miniapp/smart-ui`）不是同一批产物。

- [x] switch: 修复 iPhone 8 上滑块节点垂直未对齐问题，`__node` 定位由 `left: 0` 改为 `left: var(--switch-node-size)` + `translate3d(-100%, 0, 0)`，并把 transition 收窄到 `left` / `background-color`([pull/223](https://github.com/Tuya-Community/miniapp-smart-ui/pull/223))，测试版本：`2.13.5-beta-1`
- [x] picker: 修复安卓容器上滚轮初始定位丢失与 `unitGap` undefined 告警，新增 `auto-reset` 属性控制 columns 变化时是否把发生变化的列重置回第 0 项（默认 `true` 保持历史行为），补齐回归用例与「跨数据源复用滚轮」demo([pull/224](https://github.com/Tuya-Community/miniapp-smart-ui/pull/224), [pull/225](https://github.com/Tuya-Community/miniapp-smart-ui/pull/225))，测试版本：`2.13.5-beta-2`
- [x] action-sheet: 修复 title slot 渲染顺序错乱问题，title 与 title slot 拆为 `wx:if` / `wx:elif` 两个 header，DOM 与样式不变([pull/227](https://github.com/Tuya-Community/miniapp-smart-ui/pull/227))，测试版本：`2.13.6-beta-0`

# v2.13.5

发布计划（发布正式时间：2026.9.10 周四）

- [x] picker: 修复 10w 条数据时性能问题([pull/213](https://github.com/Tuya-Community/miniapp-smart-ui/pull/213))，测试版本： `2.13.5-beta-1`
- [x] package.json 支持 tree-shaking([d78ea06](https://github.com/Tuya-Community/ray-smart-ui/pull/103/commits/d78ea0609266731abbbdf575fe2af6e1c70c1bc6))，测试版本： `2.13.5-beta-1`
- [x] field: 修复 cell 组件布局改动引入组件 value 居左问题([71c0c8f](https://github.com/Tuya-Community/miniapp-smart-ui/pull/218/commits/71c0c8fc793c156c38362204008a7c0a7192fb07))，测试版本: `2.13.5-beta-2`
- [x] cell、field: 修复 field label 相对 cell title 右移 8px、cell 长 value 溢出容器问题，field 新增 `--field-value-margin-left` CSS 变量([pull/219](https://github.com/Tuya-Community/miniapp-smart-ui/pull/219))，测试版本：`2.13.5-beta-3`
- [x] 修改 @tuya-miniapp/smart-ui 包名为 @tuya/miniapp-smart-ui  `2.13.5-beta-5`

# v2.13.4

发布计划（发布正式时间：2026.8.20 周四）

- [x] datetime-picker: 新增 `loop-map` 属性，支持按列控制是否循环滚动（如关闭“日”列的循环）([1127c20](https://github.com/Tuya-Community/miniapp-smart-ui/pull/210/commits/1127c203e61df0c10c0eb66608c4fab9bc5858e2)),测试版本： `2.13.4-beta-0`
- [x] toast: 修复无法打开问题([c214934](https://github.com/Tuya-Community/miniapp-smart-ui/pull/208/commits/c2149342c2abcc214e65a8a66780659d166f815a))，测试版本: `2.13.4-beta-2`
- [x] cell: 修复内部间隔最大样式问题([pull/211](https://github.com/Tuya-Community/miniapp-smart-ui/pull/211))，新增 `--cell-value-max-width`、`--cell-value-margin-left` CSS 变量，测试版本: `2.13.4-beta-2`
- [x] tabs: 修复横向滚动（tab 数超过 `swipe-threshold`）时，Android 上布局查询过早返回 null 导致的 `Cannot read property '0' of null` 报错([pull/214](https://github.com/Tuya-Community/miniapp-smart-ui/pull/214))，同时加固 `getRect`/`getAllRect` 的空值处理，测试版本: `2.13.4-beta-4`


# v2.13.3

发布计划（发布正式时间：2026.7.30 周四）

- [x] switch: 修改 --switch-node-z-index CSS 变量默认值为 0，修复 switch-node 悬浮在其他元素之上的情况 ([5d718cb](https://github.com/Tuya-Community/miniapp-smart-ui/pull/207/commits/5d718cbfde2944464975c4d992d076630a5c9c5a))，测试版本 `2.13.3-beta-1`
- [x] picker: 修复 picker-column 中 wrapperItemStyle 的参数，移除重复的 index
 ([6e1beed](https://github.com/Tuya-Community/miniapp-smart-ui/pull/204/commits/6e1beeda02a94c70f95a10bd08c9f4914c53d9ef))，测试版本：`2.13.3-beta-0`
- [x] popup: 更新组件底部安全距离实现，使用 safe-area-inset-bottom，兼容底部 Hey Tuya([4d4d57b](https://github.com/Tuya-Community/miniapp-smart-ui/pull/206/commits/4d4d57b4057663b6dbd71f91bd67a20880e920bc))，测试版本：`2.13.2-beta-3`

# v2.13.2

发布计划（发布正式时间：2026.6.18 周四）

- [x] stepper: 支持输入负数([5105dea](https://github.com/Tuya-Community/miniapp-smart-ui/pull/200/commits/5105deaa4ffaa2f720b692c8b4d378a49bb169d4))，测试版本：`2.13.2-beta-0`
- [x] button: 修复深色模式反转问题，新增 --button-plain-color CSS 属性 ([7f92bd8](https://github.com/Tuya-Community/miniapp-smart-ui/pull/202/commits/7f92bd8d2177622f3e0db28a5f75f6acd93cdd4b))，测试版本：`2.13.2-beta-1`
- [x] config-provider: 补齐 customClass 类型([pull/95](https://github.com/Tuya-Community/ray-smart-ui/pull/95))，测试版本：`2.13.2-beta-2`


# v2.13.1

发布计划（发布正式时间：2026.5.26 周二）

- [x] stepper: 修复增减按钮 plus/minus 事件回调正确传递当前 value 参数 ([d60b64a](https://github.com/Tuya-Community/miniapp-smart-ui/pull/192/commits/d60b64a176aa1bcb79f1abb4a1fee8620313f3fe))，测试版本：`2.13.1-beta-0`
- [x] popover: 新增 overlayStyle 属性，支持自定义遮罩层样式 ([433eddd](https://github.com/Tuya-Community/miniapp-smart-ui/pull/190/commits/433eddd0699ff6756db09969c4c97f724bb52233))，测试版本：`2.13.1-beta-1`
- [x] dialog: 修复背景色依赖 APP 系统变量，新增 --dialog-input-color CSS 变量（[a61d606](https://github.com/Tuya-Community/miniapp-smart-ui/pull/194/commits/a61d606f35951c307a2fa6739c33b457e724f9f2),[08b1eee](https://github.com/Tuya-Community/miniapp-smart-ui/pull/196/commits/08b1eee36bc6f9c0311510ccbd49c912e92760cb)），测试版本：`2.13.1-beta-4`
- [x] calendar: 更新样式单位从 rpx 到 px，保持组件样式、变量定义及中英文文档一致 ([pull/191](https://github.com/Tuya-Community/miniapp-smart-ui/pull/191))，测试版本：`2.13.1-beta-5`
- [x] calendar: 新增 `--calendar-popup-height-month` 和 `--calendar-popup-height-year` CSS 变量，支持根据日历类型应用不同弹窗高度 ([fe95930](https://github.com/Tuya-Community/miniapp-smart-ui/commit/fe959302ff0b4d93549ee10bcae7d105b429bfa6))，测试版本：`2.13.1-beta-6`

# v2.13.0

发布计划（发布正式时间：2026.4.16 周四）

- [x] nav-bar: 修改顶部安全距离获取方式全部采用基础库CSS 变量；并适配 fixed 和 placeholder 参数 ([95ac811](https://github.com/Tuya-Community/miniapp-smart-ui/pull/180/commits/95ac8112501cc842c887544845d41ab279e7281a)), 测试版本：`2.12.1-beta-0`
- [x] checkbox、radio、switch、slider：新增无障碍点读功能 ([pull/168](https://github.com/Tuya-Community/miniapp-smart-ui/pull/168)), 测试版本：`2.12.1-beta-1`
- [x] picker、action-sheet、dialog、toast：新增无障碍模式样式 ([pull/168](https://github.com/Tuya-Community/miniapp-smart-ui/pull/168)), 测试版本：`2.12.1-beta-1`
- [x] picker: 更新列表文案颜色取 --picker-option-text-color CSS 变量；修复 unit 占位符颜色继承 fontStyle 参数问题 ([a6207c7](https://github.com/Tuya-Community/miniapp-smart-ui/pull/181/commits/a6207c774860ca554685138e3abd9a50b190cb39)), 测试版本：`2.12.1-beta-2`
- [x] dialog: 修复dialog 标题 padding 样式问题,新增 --dialog-header-padding-side CSS 变量 ([5e4086b](https://github.com/Tuya-Community/miniapp-smart-ui/pull/184/commits/5e4086b5d04b278056bb0f1ba2fcf659498e7471))，测试版本：`2.12.1-beta-5`
- [x] 全组件增加无障碍角色，解决部分功能无法选中问题 ([bc7088b](https://github.com/Tuya-Community/miniapp-smart-ui/pull/186/commits/bc7088bdd55bb3fb73c7275bf3a326ed86608846), [e64f00d](https://github.com/Tuya-Community/miniapp-smart-ui/pull/185/commits/e64f00d8e7ec67c0dbd019dea1eb7c04a82970bb))，测试版本：`2.12.1-beta-7`
- [x] index-bar: 新增 stickyPush 属性，可关闭滚动时上一个吸顶锚点的上推动画效果；修复第一个标题无法向下滚动取消吸顶问题 ([d9c8145](https://github.com/Tuya-Community/miniapp-smart-ui/pull/187/commits/d9c8145da97604a94b666d4a9619afd22c6abe83))，测试版本：`2.12.1-beta-8`
- [ ] popover: 修复 show 为 false 时，trigger 设置为 longpress 时还是会点击触发问题；新增受控模式（待定）

# v2.12.0

发布计划（发布正式时间：2026.3.24 周二）

- [x] tab: 修复切换时文字跳动问题([e24aff0](https://github.com/Tuya-Community/miniapp-smart-ui/pull/167/commits/e24aff0610a9432c4831235d21593e451678c50a)), 测试版本：`2.11.2-beta-0`
- [x] tabbar: 修复使用插槽插入图片，偶现切换时图片闪烁问题([93116bc](https://github.com/Tuya-Community/miniapp-smart-ui/pull/169/commits/93116bc6cd0b9d56747718e32b2ffae38acbbf5e)), 测试版本：`2.11.2-beta-2`
- [x] popup、action-sheet、bottom-sheet、dialog 组件开启 fullCoverView 时，根节点cover-view 继承组件 zIndex 属性([faff9eb](https://github.com/Tuya-Community/miniapp-smart-ui/pull/165/commits/faff9ebab1f504eed6381241c82c63c2c8dd0ff8)), 测试版本：`2.11.2-beta-3`
- [x] nav-bar: 新增 home 模式右侧插入图标能力([4175796](https://github.com/Tuya-Community/miniapp-smart-ui/pull/163/commits/417579676d3088e066abba7ccca9e7010f68ee3d)), 测试版本：`2.11.2-beta-4`
- [x] toast: 修改背景色，对齐 UED，新增边框和阴影，修改默认最大最小宽度 ([pull/171](https://github.com/Tuya-Community/miniapp-smart-ui/pull/171))，测试版本: `2.12.0-beta-2`
- [x] overlay: 支持 iOS 毛玻璃效果 ([pull/171](https://github.com/Tuya-Community/miniapp-smart-ui/pull/171))，测试版本：`2.12.0-beta-2`
- [x] calendar: 修改文档 CSS --calendar-header-title-save-color 变量书写错误问题
- [x] SmartUI 原生小程序接入 ray e.origin.stopPropagation 阻止冒泡能力 ([9c6a4ae](https://github.com/Tuya-Community/miniapp-smart-ui/pull/174/commits/9c6a4ae1cd9acd6c0179f625eb9eccd8aec7f2cf))，测试版本: `2.12.0-beta-3`
- [x] dialog: 修复 cancelButtonClass 内部值拼写错误问题 ([0779e1b](https://github.com/Tuya-Community/miniapp-smart-ui/commit/0779e1b6d210f5bc57811ccff74820eecc0915e6))，测试版本：`2.12.0-beta-4`
- [x] nav-bar: 补充 leftIconColor, rightIconClass, leftTextClass TS 类型 ([33c58e5](https://github.com/Tuya-Community/ray-smart-ui/commit/33c58e572ce9ea0c1295d8705aa23f9e357e6bde))，测试版本：`2.12.0-beta-5`
- [x] field: 新增地区数字格式化能力，导出 getNumberFormatConfig, parseFormattedNumber, formatNumber 方法 ([pull/162](https://github.com/Tuya-Community/miniapp-smart-ui/pull/162))，测试版本：`2.12.0-beta-6`
- [x] config-provider: 新增 toast、overlay 相关新增全局CSS 变量适配 ([572effd](https://github.com/Tuya-Community/miniapp-smart-ui/pull/176/commits/572effdee81ed77ea0699e0bb44fab40255e81ad))，测试版本：`2.12.0-beta-6`
- [x] index-bar: 新增拖动气泡提示功能；修复右侧栏拖动时定位不准，页面闪现分割线问题，fixed导航闪现位移问题，修复右侧列表和内容不一致时定位错误问题；([pull/166](https://github.com/Tuya-Community/miniapp-smart-ui/pull/166), [pull/178](https://github.com/Tuya-Community/miniapp-smart-ui/pull/178)), 测试版本：`2.11.2-beta-7`

# v2.11.1

发布计划（发布正式时间：2026.3.3 周二）

- [x] popup、action-sheet、bottom-sheet、dialog 组件新增 fullCoverView 属性，弹框打开时默认包裹全屏的 CoverView, [pull/161](https://github.com/Tuya-Community/miniapp-smart-ui/pull/161) 测试版本：`2.11.1-beta-0`
- [x] 修复组件插槽 slot 插入非 JSX 类型时报错问题, [1904e59](https://github.com/Tuya-Community/ray-smart-ui/commit/1904e59705c9161112d33af2ddf03fdbd4ec71cb) 测试版本：`2.11.1-beta-0`

# v2.11.0

发布计划（发布正式时间：2026.2.5 周四）

- [x] 修复 index-bar 手指触摸滚动右侧索引栏时闪烁问题 测试版本：`2.10.1-beta-0`
- [x] 新增 index-bar 右侧索引栏样式自定义能力新增 sidebarFontSize、sidebarLineHeight 属性 测试版本：`2.10.1-beta-1`
- [x] 补充文档中 switchTab 相关属性说明
- [x] 修复 Popup、ActionSheet、BottomSheet 组件内部挂载较多 children 节点导致进入页面白屏时间增加问题；从 Ray 层接入懒加载功能，减少 Popup 组件本身的默认渲染节点数量 测试版本：`2.10.1-beta-3`
- [x] 修复 tab 组件使用 important CSS 属性问题;修复 dot、info 功能显示问题 测试版本：`2.10.1-beta-5`
- [x] 修复 tab 初始化默认 active 不是第一个时，多余的定位动画问题 测试版本：`2.10.1-beta-6`

- [ ] popover: 修复 show 为 false 时，trigger 设置为 longpress 时还是会点击触发问题；新增受控模式（待定）

# v2.10.0

发布计划（发布正式时间：2026.1.13 周二）

- [x] dialog input 支持 onInput 回调；增加 then 返回实例内取 input 值 Demo;修复调用 input 方式，value 为 undefined 无法显示输入框问题；测试版本 2.9.3-beta-0
- [x] picker 新增单位和选择列之间的间隔的设置参数 unitGap；测试版本 2.9.3-beta-1
- [x] 修复 dialog emptyDisabled 默认值为 false，并且修改提交按钮禁用逻辑 测试版本 2.9.3-beta-2
- [x] 电池组件对齐全新 UED 设计 测试版本 2.10.0-beta-0

# v2.9.0

发布计划（发布正式时间：2025.12.23 周二）

- [x] 修复 dialog 组件未关闭，销毁页面后无法再次打开问题 测试版本 2.8.1-beta-0
- [x] bottom-sheet 组件支持 lockScroll 属性 禁止遮罩滚动 测试版本 2.8.1-beta-1
- [x] bottom-sheet 组件支持 lockMaxDrag 属性 禁止最大距离拖动 测试版本 2.8.1-beta-16
- [x] 简化 config-provider 主题文件体积 测试版本 2.8.1-beta-3
- [x] 组件 search、field、tab、tabbar、stepper、switch、toast、slider、index-bar、calendar、custom-keyboard 接入震动反馈 API 测试版本 2.8.1-beta-3
- [x] nav-bar sideWidth 默认值从 mid 调整为 max 测试版本 2.8.1-beta-11
- [x] calendar 组件 删除 --calendar-day-disabled-color，采用 opacity 实现禁用样式，修复深色模式禁用样式问题 测试版本 2.8.1-beta-13
- [x] 整理版本升级注意事项，官网透出 [跳转链接](https://developer.tuya.com/material/smartui?comId=help-changelog&tab=block)
- [x] circle 删除多余样式，防止导致圆环缺角 测试版本 2.8.1-beta-16
- [x] 修复 picker loop 模式部分列无法拖动选中的问题 测试版本 2.8.1-beta-16

# v2.8.0

发布计划（发布正式时间：2025.12.11 周四）

- [x] config-provider：新增 theme 属性 一键切换主题 测试版本 2.8.0-beta-0
- [x] toast: 新增 textColor、iconColor 属性 测试版本 2.8.0-beta-0
- [x] loading: 修复 color 属性效果，新增 iconColor 属性 测试版本 2.8.0-beta-0
- [x] circle：新增 angle-offset 属性，可以自定义缺口圆环角度；修改 mask-color 属性默认值为 transparent 测试版本 2.8.0-beta-0
- [x] picker: 修复 loop 模式部分列无法拖动选中的问题 测试版本 2.8.0-beta-0
- [x] datetime-picker: 修复部分情况下 1 月 无法拖动选中的问题 测试版本 2.8.0-beta-0
- [x] circle: 修复外部盒子被挤压导致圆环部分被隐藏情况 测试版本 2.8.0-beta-0
- [x] 增加 icon 组件文档复制代码能力
- [x] 修复 cascader、popover、notice-bar、switch 组件黑白主题对齐 UI 设计稿
- [x] slider 组件官网关联物料增加 CircleProgress
