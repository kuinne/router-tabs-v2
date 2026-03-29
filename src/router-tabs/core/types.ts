import type {
  RouteLocationNormalizedLoaded,
  RouteLocationRaw,
  Router,
} from 'vue-router'

/**
 * 页签实体的标准数据结构。
 */
export interface TabEntity {
  /** 页签主键，由规则插件决定如何生成。 */
  id: string
  /** 路由 path，主要用于规则匹配。 */
  path: string
  /** 路由 fullPath，用于恢复和精确跳转。 */
  fullPath: string
  /** 路由名称快照。 */
  name?: string
  /** 页签标题。 */
  title: string
  /** 是否允许关闭。 */
  closable: boolean
  /** 是否为固定页签。 */
  fixed: boolean
  /** keep-alive 缓存键。 */
  cacheKey?: string
  /** 路由 meta 快照。 */
  meta: Record<string, unknown>
  /** 首次创建时间戳。 */
  createdAt: number
  /** 最近刷新时间戳。 */
  refreshedAt: number
  /** 最近更新时间戳。 */
  updatedAt: number
}

/**
 * router-tabs 插件运行时上下文。
 *
 * 插件通过该上下文读取或更新核心状态。
 */
export interface RouterTabsPluginContext {
  /** 当前 Router 实例。 */
  router: Router
  /** 读取当前全部页签。 */
  getTabs: () => TabEntity[]
  /** 读取当前缓存视图 key 列表。 */
  getCachedViews: () => string[]
  /** 读取当前激活页签 id。 */
  getActiveTabId: () => string
  /** 按 id 查找页签。 */
  getTabById: (tabId: string) => TabEntity | undefined
  /** 覆盖缓存视图 key 列表。 */
  setCachedViews: (views: string[]) => void
  /** 覆盖页签列表。 */
  setTabs: (tabs: TabEntity[]) => void
  /** 更新当前激活页签 id。 */
  setActiveTabId: (tabId: string) => void
  /** 按补丁更新指定页签。 */
  updateTab: (tabId: string, patch: UpdateTabPatch) => void
  /** 派发 router-tabs 事件。 */
  emitEvent: <K extends RouterTabsEventName>(
    event: K,
    payload: RouterTabsEventMap[K],
  ) => void
}

/**
 * router-tabs 插件定义。
 */
export interface RouterTabsPlugin {
  /** 插件名称。 */
  name: string
  /** 插件初始化入口。 */
  setup?: (ctx: RouterTabsPluginContext) => void
  /** 插件生命周期钩子集合。 */
  hooks?: {
    /** 在路由进入页签系统前执行，可返回 false 阻止。 */
    beforeResolveTab?: (
      route: RouteLocationNormalizedLoaded,
      ctx: RouterTabsPluginContext,
    ) => RouteLocationNormalizedLoaded | false
    /** 自定义页签 id 解析。 */
    resolveTabId?: (
      route: RouteLocationNormalizedLoaded,
      ctx: RouterTabsPluginContext,
    ) => string
    /** 页签写入前执行，可改写或阻止写入。 */
    beforeAddTab?: (
      tab: TabEntity,
      ctx: RouterTabsPluginContext,
    ) => TabEntity | false
    /** 页签新增后执行。 */
    afterAddTab?: (tab: TabEntity, ctx: RouterTabsPluginContext) => void
    /** 页签更新后执行。 */
    afterUpdateTab?: (
      tab: TabEntity,
      previousTab: TabEntity,
      ctx: RouterTabsPluginContext,
    ) => void
    /** 页签关闭前执行，可返回 false 阻止关闭。 */
    beforeCloseTab?: (
      tab: TabEntity,
      ctx: RouterTabsPluginContext,
    ) => boolean | Promise<boolean>
    /** 页签关闭后执行。 */
    afterCloseTab?: (tab: TabEntity, ctx: RouterTabsPluginContext) => void
    /** 页签刷新后执行。 */
    afterRefreshTab?: (tab: TabEntity, ctx: RouterTabsPluginContext) => void
    /** 激活页签变化后执行。 */
    onActiveTabChange?: (
      activeTabId: string,
      previousActiveTabId: string,
      ctx: RouterTabsPluginContext,
    ) => void
    /** 页签列表变化后执行。 */
    onTabsChange?: (
      tabs: TabEntity[],
      activeTabId: string,
      ctx: RouterTabsPluginContext,
    ) => void
  }
}

/**
 * 创建 router-tabs 实例时的配置项。
 */
export interface RouterTabsOptions {
  /** 启用的插件列表。 */
  plugins?: RouterTabsPlugin[]
  /** 自定义标题解析策略。 */
  getTabTitle?: (route: RouteLocationNormalizedLoaded) => string
  /** 自定义是否可关闭策略。 */
  isTabClosable?: (route: RouteLocationNormalizedLoaded) => boolean
}

/**
 * 打开页签所需参数。
 */
export interface OpenTabInput {
  /** 路由跳转目标。 */
  to: RouteLocationRaw
}

/**
 * 页签可更新字段补丁。
 */
export interface UpdateTabPatch extends Partial<Omit<TabEntity, 'id' | 'createdAt'>> {}

/**
 * router-tabs 事件负载映射表。
 */
export interface RouterTabsEventMap {
  /** 页签新增事件。 */
  'tab:add': { tab: TabEntity }
  /** 页签更新事件。 */
  'tab:update': { tab: TabEntity; previousTab: TabEntity }
  /** 页签关闭事件。 */
  'tab:close': { tab: TabEntity }
  /** 页签刷新事件。 */
  'tab:refresh': { tab: TabEntity }
  /** 激活页签变化事件。 */
  'tab:active-change': { activeTabId: string; previousActiveTabId: string }
  /** 页签集合变化事件。 */
  'tabs:change': { tabs: TabEntity[]; activeTabId: string }
}

/**
 * router-tabs 支持的事件名联合类型。
 */
export type RouterTabsEventName = keyof RouterTabsEventMap

/**
 * 事件监听器函数类型。
 *
 * @template K 事件名
 */
export type RouterTabsEventListener<K extends RouterTabsEventName> = (
  payload: RouterTabsEventMap[K],
) => void

/**
 * router-tabs 核心实例公开 API。
 */
export interface RouterTabsInstance {
  /** 只读状态快照。 */
  state: Readonly<{
    /** 当前全部页签。 */
    tabs: ReadonlyArray<TabEntity>
    /** 当前激活页签 id。 */
    activeTabId: string
    /** keep-alive include 对应的缓存视图 key 列表。 */
    cachedViews: ReadonlyArray<string>
  }>
  /** 清空持久化存储状态。 */
  clearStoredState: () => void
  /** 打开新页签（通过路由跳转实现）。 */
  open: (input: OpenTabInput) => Promise<void>
  /** 关闭指定页签。 */
  close: (tabId: string) => Promise<void>
  /** 关闭指定页签左侧的可关闭页签。 */
  closeLeft: (tabId: string) => Promise<void>
  /** 关闭指定页签右侧的可关闭页签。 */
  closeRight: (tabId: string) => Promise<void>
  /** 关闭除指定页签外的可关闭页签。 */
  closeOthers: (tabId: string) => Promise<void>
  /** 关闭全部可关闭页签。 */
  closeAll: () => Promise<void>
  /** 按 id 获取页签。 */
  getTabById: (tabId: string) => TabEntity | undefined
  /** 订阅事件并返回取消订阅函数。 */
  on: <K extends RouterTabsEventName>(
    event: K,
    listener: RouterTabsEventListener<K>,
  ) => () => void
  /** 取消事件订阅。 */
  off: <K extends RouterTabsEventName>(
    event: K,
    listener: RouterTabsEventListener<K>,
  ) => void
  /** 重排普通页签顺序。 */
  reorder: (orderedTabIds: string[]) => void
  /** 刷新指定页签。 */
  refresh: (tabId: string) => void
  /** 按当前策略解析路由对应页签 id。 */
  resolveTabId: (route: RouteLocationNormalizedLoaded) => string
  /** 切换到指定页签。 */
  switchTo: (tabId: string) => Promise<void>
  /** 根据当前路由同步一次页签状态。 */
  syncFromCurrentRoute: () => void
  /** 更新指定页签字段。 */
  update: (tabId: string, patch: UpdateTabPatch) => void
}
