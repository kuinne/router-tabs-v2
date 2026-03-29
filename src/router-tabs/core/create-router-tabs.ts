import { reactive, readonly } from 'vue'
import type { RouteLocationNormalizedLoaded, Router } from 'vue-router'
import type {
  OpenTabInput,
  RouterTabsEventListener,
  RouterTabsEventMap,
  RouterTabsEventName,
  RouterTabsInstance,
  RouterTabsOptions,
  RouterTabsPlugin,
  RouterTabsPluginContext,
  TabEntity,
  UpdateTabPatch,
} from './types'

interface RouterTabsState {
  tabs: TabEntity[]
  activeTabId: string
  cachedViews: string[]
}

const DEFAULT_TITLE = 'Untitled'

/**
 * 从路由匹配记录中提取组件名，用于 keep-alive cacheKey 回退。
 *
 * @param route 当前路由
 * @returns 组件名，无法解析时返回 undefined
 */
function resolveComponentName(route: RouteLocationNormalizedLoaded) {
  const matchedRecord = route.matched[route.matched.length - 1]
  const component = matchedRecord?.components?.default

  if (typeof component !== 'object' || component === null) {
    return undefined
  }

  const namedComponent = component as { name?: unknown; __name?: unknown }
  if (typeof namedComponent.name === 'string' && namedComponent.name) {
    return namedComponent.name
  }
  if (typeof namedComponent.__name === 'string' && namedComponent.__name) {
    return namedComponent.__name
  }

  return undefined
}

/**
 * 通过插件链或默认策略解析路由对应的页签 id。
 *
 * @param route 当前路由
 * @param plugins 插件列表
 * @param ctx 插件上下文
 * @returns 解析得到的页签 id
 */
function resolveRouteTabId(
  route: RouteLocationNormalizedLoaded,
  plugins: RouterTabsPlugin[],
  ctx: RouterTabsPluginContext,
) {
  return (
    plugins
      .map((plugin) => plugin.hooks?.resolveTabId?.(route, ctx))
      .find(Boolean) ?? route.fullPath
  )
}

/**
 * 根据路由快照构建标准页签实体。
 *
 * @param route 当前路由
 * @param options router-tabs 配置
 * @param plugins 插件列表
 * @param ctx 插件上下文
 * @returns 标准化后的页签实体
 */
function createTabEntity(
  route: RouteLocationNormalizedLoaded,
  options: RouterTabsOptions,
  plugins: RouterTabsPlugin[],
  ctx: RouterTabsPluginContext,
): TabEntity {
  // Core 只负责组装标准 TabEntity，唯一性和额外约束交给插件处理。
  const resolvedId = resolveRouteTabId(route, plugins, ctx)
  const title = options.getTabTitle?.(route) ?? String(route.meta.title ?? route.name ?? DEFAULT_TITLE)
  const fixed = Boolean(route.meta.affix)
  const closable = options.isTabClosable?.(route) ?? !fixed
  const metaCacheKey =
    typeof route.meta.cacheKey === 'string' ? route.meta.cacheKey : undefined
  const routeName = typeof route.name === 'string' ? route.name : undefined
  const cacheKey =
    metaCacheKey ?? resolveComponentName(route) ?? routeName
  const now = Date.now()

  return {
    id: resolvedId,
    path: route.path,
    fullPath: route.fullPath,
    name: typeof route.name === 'string' ? route.name : undefined,
    title,
    closable,
    fixed,
    cacheKey,
    meta: { ...route.meta },
    createdAt: now,
    refreshedAt: now,
    updatedAt: now,
  }
}

/**
 * 创建 router-tabs 核心实例，并绑定路由同步逻辑。
 *
 * @param router Vue Router 实例
 * @param options router-tabs 配置
 * @returns router-tabs 运行时实例
 */
export function createRouterTabs(
  router: Router,
  options: RouterTabsOptions = {},
): RouterTabsInstance {
  const plugins = options.plugins ?? []
  const listeners = new Map<RouterTabsEventName, Set<Function>>()
  const state = reactive<RouterTabsState>({
    tabs: [],
    activeTabId: '',
    cachedViews: [],
  })

  const ctx: RouterTabsPluginContext = {
    router,
    getTabs: () => state.tabs,
    getCachedViews: () => state.cachedViews,
    getActiveTabId: () => state.activeTabId,
    getTabById: (tabId) => state.tabs.find((tab) => tab.id === tabId),
    setCachedViews: (views) => {
      state.cachedViews = views
    },
    setTabs: (tabs) => {
      state.tabs = tabs
    },
    setActiveTabId: (tabId) => {
      state.activeTabId = tabId
    },
    updateTab: update,
    emitEvent: emitEvent,
  }

  /**
   * 触发指定事件并广播给订阅者。
   *
   * @param event 事件名称
   * @param payload 事件负载
   */
  function emitEvent<K extends RouterTabsEventName>(
    event: K,
    payload: RouterTabsEventMap[K],
  ) {
    const handlers = listeners.get(event)
    if (!handlers?.size) {
      return
    }
    for (const handler of handlers) {
      ;(handler as RouterTabsEventListener<K>)(payload)
    }
  }

  /**
   * 订阅指定事件。
   *
   * @param event 事件名称
   * @param listener 监听器
   * @returns 取消订阅函数
   */
  function on<K extends RouterTabsEventName>(
    event: K,
    listener: RouterTabsEventListener<K>,
  ) {
    const handlers = listeners.get(event) ?? new Set()
    handlers.add(listener)
    listeners.set(event, handlers)

    return () => {
      off(event, listener)
    }
  }

  /**
   * 取消订阅指定事件监听器。
   *
   * @param event 事件名称
   * @param listener 监听器
   */
  function off<K extends RouterTabsEventName>(
    event: K,
    listener: RouterTabsEventListener<K>,
  ) {
    listeners.get(event)?.delete(listener)
  }

  /**
   * 更新当前激活页签 id，并触发插件 active-change 钩子。
   *
   * @param nextActiveTabId 下一个激活页签 id
   */
  function setActiveTabId(nextActiveTabId: string) {
    if (state.activeTabId === nextActiveTabId) {
      return
    }

    const previousActiveTabId = state.activeTabId
    state.activeTabId = nextActiveTabId

    for (const plugin of plugins) {
      plugin.hooks?.onActiveTabChange?.(nextActiveTabId, previousActiveTabId, ctx)
    }
  }

  /**
   * 通知插件页签列表发生变化。
   */
  function notifyTabsChange() {
    // 所有状态提交后的副作用都收口到这里，便于后续接持久化/事件插件。
    for (const plugin of plugins) {
      plugin.hooks?.onTabsChange?.(state.tabs, state.activeTabId, ctx)
    }
  }

  /**
   * 对页签列表排序：固定页签在前，普通页签保序。
   *
   * @param tabs 待排序页签列表
   * @returns 排序后的页签列表
   */
  function sortTabs(tabs: TabEntity[]) {
    // 固定页签始终排在前面，普通页签保持插入顺序。
    const fixedTabs = tabs.filter((tab) => tab.fixed)
    const normalTabs = tabs.filter((tab) => !tab.fixed)
    return [...fixedTabs, ...normalTabs]
  }

  /**
   * 基于路由快照执行页签新增或更新流程。
   *
   * @param route 当前路由
   */
  function upsertTab(route: RouteLocationNormalizedLoaded) {
    let nextRoute: RouteLocationNormalizedLoaded | false = route

    // 路由先经过插件链过滤，例如白名单排除、重定向处理等。
    for (const plugin of plugins) {
      if (!nextRoute) {
        return
      }
      nextRoute = plugin.hooks?.beforeResolveTab?.(nextRoute, ctx) ?? nextRoute
    }

    if (!nextRoute) {
      return
    }

    const baseTab = createTabEntity(nextRoute, options, plugins, ctx)
    let nextTab: TabEntity | false = baseTab

    // Tab 创建后再进入 beforeAdd 阶段，插件可改写或阻止本次入栈。
    for (const plugin of plugins) {
      if (!nextTab) {
        return
      }
      nextTab = plugin.hooks?.beforeAddTab?.(nextTab, ctx) ?? nextTab
    }

    if (!nextTab) {
      return
    }

    const existingIndex = state.tabs.findIndex((tab) => tab.id === nextTab.id)

    if (existingIndex >= 0) {
      // 已存在则只更新快照，不重复新增，保证一个 id 对应一个活跃页签实例。
      const previous = state.tabs[existingIndex]
      const updatedTab = {
        ...previous,
        ...nextTab,
        createdAt: previous.createdAt,
        refreshedAt: previous.refreshedAt,
        updatedAt: Date.now(),
      }
      state.tabs.splice(existingIndex, 1, updatedTab)
      setActiveTabId(updatedTab.id)

      for (const plugin of plugins) {
        plugin.hooks?.afterUpdateTab?.(updatedTab, previous, ctx)
      }

      notifyTabsChange()
      return
    }

    // 不存在则新增并激活；afterAdd 只在真正新增时触发。
    state.tabs = sortTabs([...state.tabs, nextTab])
    setActiveTabId(nextTab.id)

    for (const plugin of plugins) {
      plugin.hooks?.afterAddTab?.(nextTab, ctx)
    }

    notifyTabsChange()
  }

  /**
   * 关闭指定页签。
   *
   * @param tabId 目标页签 id
   */
  async function close(tabId: string) {
    const targetIndex = state.tabs.findIndex((tab) => tab.id === tabId)

    if (targetIndex < 0) {
      return
    }

    const target = state.tabs[targetIndex]

    if (!target.closable) {
      return
    }

    // 关闭守卫必须先于状态提交执行，否则异步阻断时会产生回滚复杂度。
    for (const plugin of plugins) {
      const result = await plugin.hooks?.beforeCloseTab?.(target, ctx)
      if (result === false) {
        return
      }
    }

    const nextTabs = state.tabs.filter((tab) => tab.id !== tabId)
    state.tabs = nextTabs

    for (const plugin of plugins) {
      plugin.hooks?.afterCloseTab?.(target, ctx)
    }

    if (state.activeTabId === tabId) {
      // 关闭当前激活页签时，退回到相邻页签，并以 router 跳转结果作为最终激活态来源。
      const fallback = nextTabs[Math.max(targetIndex - 1, 0)] ?? nextTabs[0]
      setActiveTabId(fallback?.id ?? '')
      if (fallback) {
        await router.push(fallback.fullPath)
      }
    }

    notifyTabsChange()
  }

  /**
   * 仅保留目标页签，关闭其它可关闭页签。
   *
   * @param tabId 需保留的页签 id
   */
  async function closeOthers(tabId: string) {
    const retained = state.tabs.find((tab) => tab.id === tabId)

    if (!retained) {
      return
    }

    const closableTabs = state.tabs.filter((tab) => tab.id !== tabId && tab.closable)
    for (const tab of closableTabs) {
      await close(tab.id)
    }

    if (state.activeTabId !== retained.id) {
      await switchTo(retained.id)
    }
  }

  /**
   * 关闭目标页签左侧所有可关闭页签。
   *
   * @param tabId 参考页签 id
   */
  async function closeLeft(tabId: string) {
    const targetIndex = state.tabs.findIndex((tab) => tab.id === tabId)
    if (targetIndex < 0) {
      return
    }

    const closableTabs = state.tabs
      .slice(0, targetIndex)
      .filter((tab) => tab.closable)

    for (const tab of closableTabs) {
      await close(tab.id)
    }
  }

  /**
   * 关闭目标页签右侧所有可关闭页签。
   *
   * @param tabId 参考页签 id
   */
  async function closeRight(tabId: string) {
    const targetIndex = state.tabs.findIndex((tab) => tab.id === tabId)
    if (targetIndex < 0) {
      return
    }

    const closableTabs = state.tabs
      .slice(targetIndex + 1)
      .filter((tab) => tab.closable)

    for (const tab of closableTabs) {
      await close(tab.id)
    }
  }

  /**
   * 关闭所有可关闭页签。
   */
  async function closeAll() {
    const closableTabs = state.tabs.filter((tab) => tab.closable)
    for (const tab of closableTabs) {
      await close(tab.id)
    }
  }

  /**
   * 切换到指定页签（通过路由跳转实现）。
   *
   * @param tabId 目标页签 id
   */
  async function switchTo(tabId: string) {
    const target = state.tabs.find((tab) => tab.id === tabId)
    if (!target) {
      return
    }
    // 切换动作不直接改 activeTabId，统一等待路由成功后由 afterEach 同步。
    await router.push(target.fullPath)
  }

  /**
   * 打开指定路由目标，触发页签创建流程。
   *
   * @param input 打开参数
   */
  async function open(input: OpenTabInput) {
    await router.push(input.to)
  }

  /**
   * 更新指定页签的可变字段。
   *
   * @param tabId 目标页签 id
   * @param patch 更新补丁
   */
  function update(tabId: string, patch: UpdateTabPatch) {
    const targetIndex = state.tabs.findIndex((tab) => tab.id === tabId)
    if (targetIndex < 0) {
      return
    }

    const previous = state.tabs[targetIndex]
    const nextTab: TabEntity = {
      ...previous,
      ...patch,
      id: previous.id,
      createdAt: previous.createdAt,
      refreshedAt: previous.refreshedAt,
      updatedAt: Date.now(),
    }

    state.tabs.splice(targetIndex, 1, nextTab)

    for (const plugin of plugins) {
      plugin.hooks?.afterUpdateTab?.(nextTab, previous, ctx)
    }

    notifyTabsChange()
  }

  /**
   * 按给定顺序重排普通页签（固定页签不参与重排）。
   *
   * @param orderedTabIds 普通页签的新顺序 id 列表
   */
  function reorder(orderedTabIds: string[]) {
    if (!orderedTabIds.length) {
      return
    }

    const fixedTabs = state.tabs.filter((tab) => tab.fixed)
    const normalTabs = state.tabs.filter((tab) => !tab.fixed)
    const normalTabMap = new Map(normalTabs.map((tab) => [tab.id, tab]))
    const nextNormalTabs = orderedTabIds
      .map((tabId) => normalTabMap.get(tabId))
      .filter((tab): tab is TabEntity => Boolean(tab))

    if (nextNormalTabs.length !== normalTabs.length) {
      return
    }

    const nextOrder = [...fixedTabs, ...nextNormalTabs]
    const unchanged = nextOrder.every((tab, index) => state.tabs[index]?.id === tab.id)
    if (unchanged) {
      return
    }

    state.tabs = nextOrder
    notifyTabsChange()
  }

  /**
   * 刷新指定页签，更新刷新时间戳并触发插件钩子。
   *
   * @param tabId 目标页签 id
   */
  function refresh(tabId: string) {
    const targetIndex = state.tabs.findIndex((tab) => tab.id === tabId)
    if (targetIndex < 0) {
      return
    }

    const nextTab: TabEntity = {
      ...state.tabs[targetIndex],
      refreshedAt: Date.now(),
      updatedAt: Date.now(),
    }
    state.tabs.splice(targetIndex, 1, nextTab)

    for (const plugin of plugins) {
      plugin.hooks?.afterRefreshTab?.(nextTab, ctx)
    }

    notifyTabsChange()
  }

  /**
   * 以当前路由为准同步一次页签状态。
   */
  function syncFromCurrentRoute() {
    upsertTab(router.currentRoute.value)
  }

  for (const plugin of plugins) {
    plugin.setup?.(ctx)
  }

  // 路由是单一事实来源：无论是菜单跳转、浏览器前进后退还是程序化 push，最终都回流到这里。
  router.afterEach((to) => {
    upsertTab(to)
  })

  void router.isReady().then(() => {
    syncFromCurrentRoute()
  })

  return {
    state: readonly(state),
    clearStoredState: () => {},
    open,
    close,
    closeLeft,
    closeRight,
    closeOthers,
    closeAll,
    getTabById: ctx.getTabById,
    on,
    off,
    reorder,
    refresh,
    resolveTabId: (route) => resolveRouteTabId(route, plugins, ctx),
    switchTo,
    syncFromCurrentRoute,
    update,
  }
}
