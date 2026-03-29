import type { RouteLocationResolved } from 'vue-router'
import type { RouterTabsPlugin, TabEntity } from '../../core/types'

export interface CacheRouterTabsPlugin extends RouterTabsPlugin {
  max?: number
}

export interface CachePluginOptions {
  max?: number
  resolveCacheKey?: (
    tab: TabEntity,
    route: RouteLocationResolved,
  ) => string | undefined
  shouldCache?: (tab: TabEntity) => boolean
}

/**
 * 判断页签是否应进入 keep-alive 缓存。
 *
 * @param tab 页签对象
 * @param shouldCache 自定义缓存判定函数
 * @returns 是否可缓存
 */
function isCacheable(
  tab: TabEntity,
  shouldCache?: CachePluginOptions['shouldCache'],
) {
  if (shouldCache) {
    return shouldCache(tab)
  }
  return Boolean(tab.meta.keepAlive && tab.cacheKey)
}

/**
 * 将页签 cacheKey 加入缓存视图列表（若未存在）。
 *
 * @param views 现有缓存视图列表
 * @param tab 页签对象
 * @returns 更新后的缓存视图列表
 */
function addView(views: string[], tab: TabEntity) {
  if (!tab.cacheKey) {
    return views
  }
  if (views.includes(tab.cacheKey)) {
    return views
  }
  return [...views, tab.cacheKey]
}

/**
 * 从缓存视图列表中移除页签 cacheKey。
 *
 * @param views 现有缓存视图列表
 * @param tab 页签对象
 * @returns 更新后的缓存视图列表
 */
function removeView(views: string[], tab: TabEntity) {
  if (!tab.cacheKey) {
    return views
  }
  return views.filter((view) => view !== tab.cacheKey)
}

/**
 * 检查是否存在与目标页签共享 cacheKey 的其它可缓存页签。
 *
 * @param tabs 当前页签列表
 * @param targetTab 目标页签
 * @param resolveTab 页签预处理函数
 * @param shouldCache 自定义缓存判定函数
 * @returns 是否存在共享 cacheKey 的可缓存页签
 */
function hasSharedCacheKey(
  tabs: TabEntity[],
  targetTab: TabEntity,
  resolveTab: (tab: TabEntity) => TabEntity,
  shouldCache?: CachePluginOptions['shouldCache'],
) {
  if (!targetTab.cacheKey) {
    return false
  }

  return tabs.some((tab) => {
    if (tab.id === targetTab.id) {
      return false
    }

    const nextTab = resolveTab(tab)
    return isCacheable(nextTab, shouldCache) && nextTab.cacheKey === targetTab.cacheKey
  })
}

/**
 * 根据当前页签列表重建 keep-alive include 列表。
 *
 * @param tabs 当前页签列表
 * @param resolveTab 页签预处理函数
 * @param shouldCache 自定义缓存判定函数
 * @returns 重建后的缓存视图 key 列表
 */
function rebuildCachedViews(
  tabs: TabEntity[],
  resolveTab: (tab: TabEntity) => TabEntity,
  shouldCache?: CachePluginOptions['shouldCache'],
) {
  return tabs.reduce<string[]>((views, tab) => {
    const nextTab = resolveTab(tab)
    if (!isCacheable(nextTab, shouldCache)) {
      return views
    }
    return addView(views, nextTab)
  }, [])
}

/**
 * 创建缓存插件，维护 keep-alive include 视图列表。
 *
 * @param options 缓存策略配置
 * @returns cache 插件实例
 */
export function createCachePlugin(
  options: CachePluginOptions = {},
): CacheRouterTabsPlugin {
  const { max, resolveCacheKey, shouldCache } = options

  /**
   * 解析并回填页签 cacheKey。
   *
   * @param tab 页签对象
   * @param route 解析后的路由对象
   * @returns cacheKey 处理后的页签对象
   */
  function withResolvedCacheKey(
    tab: TabEntity,
    route: RouteLocationResolved,
  ) {
    const nextCacheKey = resolveCacheKey?.(tab, route) ?? tab.cacheKey
    if (nextCacheKey === tab.cacheKey) {
      return tab
    }
    return {
      ...tab,
      cacheKey: nextCacheKey,
    }
  }

  return {
    name: 'cache',
    max,
    setup(ctx) {
      const views = rebuildCachedViews(
        ctx.getTabs(),
        (tab) => withResolvedCacheKey(tab, ctx.router.resolve(tab.fullPath)),
        shouldCache,
      )
      ctx.setCachedViews(views)
    },
    hooks: {
      afterAddTab(tab, ctx) {
        const route = ctx.router.resolve(tab.fullPath)
        const nextTab = withResolvedCacheKey(tab, route)
        if (nextTab.cacheKey !== tab.cacheKey) {
          ctx.updateTab(tab.id, { cacheKey: nextTab.cacheKey })
        }
        if (!isCacheable(nextTab, shouldCache)) {
          return
        }
        ctx.setCachedViews(addView(ctx.getCachedViews(), nextTab))
      },
      afterUpdateTab(tab, _previousTab, ctx) {
        const route = ctx.router.resolve(tab.fullPath)
        const nextTab = withResolvedCacheKey(tab, route)
        if (nextTab.cacheKey !== tab.cacheKey) {
          ctx.updateTab(tab.id, { cacheKey: nextTab.cacheKey })
        }
        const cachedViews = ctx.getCachedViews()
        if (isCacheable(nextTab, shouldCache)) {
          ctx.setCachedViews(addView(cachedViews, nextTab))
          return
        }
        if (
          hasSharedCacheKey(
            ctx.getTabs(),
            nextTab,
            (currentTab) => withResolvedCacheKey(currentTab, ctx.router.resolve(currentTab.fullPath)),
            shouldCache,
          )
        ) {
          return
        }
        ctx.setCachedViews(removeView(cachedViews, nextTab))
      },
      afterCloseTab(tab, ctx) {
        const route = ctx.router.resolve(tab.fullPath)
        const nextTab = withResolvedCacheKey(tab, route)
        if (!isCacheable(nextTab, shouldCache)) {
          return
        }
        if (
          hasSharedCacheKey(
            ctx.getTabs(),
            nextTab,
            (currentTab) => withResolvedCacheKey(currentTab, ctx.router.resolve(currentTab.fullPath)),
            shouldCache,
          )
        ) {
          return
        }
        ctx.setCachedViews(removeView(ctx.getCachedViews(), nextTab))
      },
      afterRefreshTab(tab, ctx) {
        const route = ctx.router.resolve(tab.fullPath)
        const nextTab = withResolvedCacheKey(tab, route)
        if (!isCacheable(nextTab, shouldCache)) {
          return
        }

        ctx.setCachedViews(removeView(ctx.getCachedViews(), nextTab))
        queueMicrotask(() => {
          ctx.setCachedViews(addView(ctx.getCachedViews(), nextTab))
        })
      },
      onTabsChange(tabs, _activeTabId, ctx) {
        const views = rebuildCachedViews(
          tabs,
          (tab) => withResolvedCacheKey(tab, ctx.router.resolve(tab.fullPath)),
          shouldCache,
        )
        ctx.setCachedViews(views)
      },
    },
  }
}
