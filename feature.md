# 路由页签技术方案设计

## 1. 背景与目标
在当前 Vue3 中台项目中，路由页签（Router Tabs）是高频使用的核心组件。为了解决功能不断堆叠导致的模块耦合度高、扩展性差的问题，本次重构旨在引入插件化架构。
- **核心尽量小**：保证页签最基础的状态管理“可用”，通过插件扩展使其“好用”。
- **低耦合**：各功能模块互相独立，可按需启用或禁用。
- **易迭代**：新增能力优先开发独立插件，避免修改核心流程。
- **技术边界明确**：深度绑定 `Vue3 + vue-router@4`，不做脱离当前架构的过度抽象和跨框架兼容。

## 2. 总体架构设计

整体架构采用 **Core + Plugins + UI** 的三层结构：
- **Core（内核）**：负责基础的页签状态管理和路由双向同步。
- **Plugins（插件）**：通过统一的 Hooks 接入内核，提供持久化、缓存、交互等扩展能力。
- **UI（渲染层）**：只消费核心状态和插件注入的能力，负责视图展现。

### 2.1 架构图

```mermaid
flowchart LR
  A[业务应用] --> B[Router Tabs 入口]
  B --> C[Core 内核]
  C --> U[UI 渲染层]

  C --> P1[RulePlugin]
  C --> P2[PersistPlugin]
  C --> P3[CachePlugin]
  C --> P4[EventPlugin]
  C --> P5[InteractionPlugin]
  C --> P6[ViewPlugin]
  C --> P7[GuardPlugin]

  C <--> R[Vue Router]
  P2 <--> S[持久化存储]
  P3 <--> K[页面缓存]
  P4 <--> E[事件总线]

  U --> T[页签栏/右键菜单/工具栏/iframe]
```

### 2.2 核心主流程

```mermaid
flowchart TD
  R1[路由变化] --> C1[Core 同步页签状态]
  C1 --> PL[插件链按顺序执行]
  PL --> UI1[UI 更新]
  UI1 --> E1[事件通知]
  UI1 --> S1[状态持久化]
  UI1 --> K1[缓存处理]
  UI1 --> R2[必要时触发路由跳转]
```

### 2.3 框架绑定策略（Vue3 深度绑定）
- **Core 绑定**：直接使用 `useRoute/useRouter` 与 `router.beforeEach`。
- **路由模型**：直接采用 `RouteLocationNormalized`，不增加额外路由抽象层。
- **路由扩展**：基于 `meta`（如 `_affix`、缓存策略、标题策略）进行能力扩展。
- **插件 API**：插件通过 `ctx.router` 直接访问真实 `vue-router` 实例，减少二次封装成本。

## 3. 功能范围与需求说明

系统按功能域划分为以下几大模块：

### 3.1 核心模型与配置
- **模式切换**：支持单页签模式与多页签模式。
- **数量控制**：支持页签数量上限与超限处理策略。
- **范围控制**：支持不加入页签的路径白名单。
- **唯一规则**：支持按路径、完整路径、名称、元信息等维度控制唯一性。

### 3.2 核心行为（用户态）
- **常规操作**：支持新增、切换、更新、刷新页签。
- **关闭操作**：支持关闭当前、关闭其他、关闭全部页签。

### 3.3 路由联动
- 路由变化时，页签自动同步更新。
- 页签变化时，路由自动跳转同步。
- 支持异常路由与重定向场景的联动处理策略。

### 3.4 状态与缓存
- **缓存适配**：适配 `keep-alive` 页面缓存能力。
- **持久化**：刷新页面后可恢复页签状态。
- **缓存清理**：支持清除单个缓存、清除全部缓存。
- **缓存策略**：支持按路由、按页面、按规则失效的灵活缓存策略。

### 3.5 交互与扩展
- 支持拖拽排序。
- 支持激活页签自动滚入可视区域。
- 支持右键菜单操作（包含关闭操作与刷新）。
- 支持自定义页签标题。
- 支持插槽（Tab/Item/Extra）与工具栏扩展。
- 支持 iframe 视图。

### 3.6 对外接口与生命周期
- **事件通知**：提供细粒度的事件派发（如新增、关闭、切换、更新、刷新、清理等）。
- **程序化控制**：提供手动关闭页签等 API 能力。
- **生命周期守卫**：提供关闭前（beforeClose）等守卫能力。

## 4. 核心模块与插件设计

### 4.1 A. Core（内核）
负责提供不可或缺的最小闭环能力：
- 页签的基础状态管理（新增、关闭、切换、更新）。
- 路由双向同步（路由变 -> 页签变；页签变 -> 路由跳转）。
- 暴露统一的对外 API 和生命周期拦截。
- 内建 `router.beforeEach` 路由拦截与 `KeepAlive` 的 include/exclude 调度入口。

### 4.2 B. Plugins（插件规范）
插件需通过统一 Hooks 接入，且不得越层直接调用内部私有实现。

```ts
export interface RouterTabsPlugin {
  name: string
  setup?: (ctx: PluginContext) => void
  hooks?: {
    beforeAddTab?: (tab, ctx) => tab | false
    afterAddTab?: (tab, ctx) => void
    beforeCloseTab?: (tab, ctx) => boolean | Promise<boolean>
    afterCloseTab?: (tab, ctx) => void
    onRouteChange?: (to, from, ctx) => void
    onTabsChange?: (tabs, activeKey, ctx) => void
  }
}
```
> **说明：** `ctx.router` 为 `vue-router` 实例，插件可直接调用 `push/getRoutes/currentRoute`。

### 4.3 默认插件规划
为实现功能范围，系统拆分出以下独立插件：
- **RulePlugin（规则插件）**：处理单/多模式、上限控制、白名单与唯一性校验。
- **PersistPlugin（持久化插件）**：处理状态写入与刷新恢复。
- **CachePlugin（缓存插件）**：处理 `keep-alive` 适配与缓存清理策略。
- **EventPlugin（事件插件）**：封装各类 `TAB_*_END` 事件通知。
- **InteractionPlugin（交互插件）**：注入右键菜单、拖拽排序、滚动视口等能力。
- **ViewPlugin（视图插件）**：处理自定义标题、iframe 视图和插槽协议，并对外暴露统一的获取标题 API 供面包屑等组件消费。
- **GuardPlugin（守卫插件）**：提供手动关闭 API 和关闭前守卫。

## 5. 关键 API 接口设计

### 5.1 注册与初始化
```ts
createRouterTabs({
  plugins: [
    RulePlugin(...),
    PersistPlugin(...),
    CachePlugin(...),
    EventPlugin(...),
    InteractionPlugin(...),
    ViewPlugin(...),
    GuardPlugin(...)
  ]
})
```

### 5.2 核心对外 API
```ts
// 状态与基础操作
tabsApi.open(tab)
tabsApi.switch(key)
tabsApi.update(key, patch)

// 关闭操作
tabsApi.close(key)
tabsApi.closeOthers(key)
tabsApi.closeAll()

// 缓存与刷新
tabsApi.refresh(key)
tabsApi.clearCache(key)
tabsApi.clearAllCache()

// 视图与导航扩展（可选，由插件注入）
tabsApi.setTabTitle(title, path?)
tabsApi.getTabTitle(path) // 面包屑或其他组件可调用此方法获取统一标题
```

## 6. 演进与实施路径

### 6.1 代码目录结构建议
```text
src/router-tabs/
  core/
  plugins/
    rule/
    persist/
    cache/
    event/
    interaction/
    view/
    guard/
  ui/
  index.ts
```

### 6.2 迭代交付计划
- **阶段 1（MVP 核心）**：实现 `Core` 核心流与 `RulePlugin`，保证最基本的开、关、切、同步功能可用。
- **阶段 2（增强与解耦）**：引入 `PersistPlugin` 与 `EventPlugin`，实现页面刷新不丢失状态，并对外派发业务事件。
- **阶段 3（控制与拦截）**：接入 `CachePlugin` 与 `GuardPlugin`，完善页面级缓存控制与操作异常拦截。
- **阶段 4（视图与体验）**：落地 `InteractionPlugin` 和 `ViewPlugin`，补齐全量高级交互能力和视图插槽扩展。

### 6.3 建议验收标准
- 各插件均可独立启停，任意插件停用后绝不影响 Core 的基础流程。
- 插件的注册顺序可控，发生行为冲突时有明确的优先级判定。
- 路由状态与页签状态需保持强一致，严禁出现死循环跳转或状态脱节。
- 页面刷新后，功能状态（包含页签列表、激活状态和缓存）完全符合配置预期。

## 7. 核心数据结构设计

### 7.1 Tab 实体结构 (TabEntity)
定义在内存中流动的单个页签数据结构，所有插件和 UI 层均消费此结构：

```ts
export interface TabEntity {
  /** 页签唯一标识（通常取 route.path） */
  id: string
  /** 路由完整路径，包含 query/hash（用于恢复和跳转） */
  fullPath: string
  /** 页签显示名称（支持动态解析或覆盖） */
  title: string
  /** 是否为固定页签（固定页签不可关闭，通常排在最前） */
  fixed?: boolean
  /** 路由元信息快照（用于自定义图标、缓存策略等） */
  meta?: Record<string, any>
}
```

### 7.2 插件上下文结构 (PluginContext)
定义插件在执行 Hooks 时可获取的全局上下文环境：

```ts
export interface PluginContext {
  /** 当前的响应式页签列表 */
  tabs: Ref<TabEntity[]>
  /** 当前激活的页签标识 */
  activeId: Ref<string>
  /** Vue Router 实例，供插件进行路由跳转或读取路由表 */
  router: Router
  /** 核心对外暴露的操作 API，插件可据此进行复合操作 */
  api: RouterTabsAPI
  /** 事件总线实例（可选），用于派发/监听自定义事件 */
  emitter?: Emitter
}
```