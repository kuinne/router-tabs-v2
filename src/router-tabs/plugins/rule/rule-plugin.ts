import type { RouteLocationNormalizedLoaded } from 'vue-router'
import type { RouterTabsPlugin, TabEntity } from '../../core/types'

export interface RulePluginOptions {
  mode?: 'single' | 'multiple'
  maxTabs?: number
  exclude?: Array<string | RegExp>
  resolveTabId?: (route: RouteLocationNormalizedLoaded) => string | undefined
  uniqueBy?: 'path' | 'fullPath' | 'name' | 'tabKey'
}

/**
 * 判断路由是否命中排除规则。
 *
 * @param route 当前路由
 * @param exclude 排除规则列表
 * @returns 是否需要排除
 */
function isExcluded(route: RouteLocationNormalizedLoaded, exclude: RulePluginOptions['exclude']) {
  if (!exclude?.length) {
    return false
  }

  return exclude.some((rule) => {
    if (typeof rule === 'string') {
      return route.path === rule
    }
    return rule.test(route.path)
  })
}

/**
 * 按唯一键策略计算页签 id。
 *
 * @param route 当前路由
 * @param uniqueBy 唯一键策略
 * @returns 解析后的页签 id
 */
function resolveId(route: RouteLocationNormalizedLoaded, uniqueBy: RulePluginOptions['uniqueBy']) {
  switch (uniqueBy) {
    case 'path':
      return route.path
    case 'tabKey':
      return typeof route.meta.tabKey === 'string' ? route.meta.tabKey : route.fullPath
    case 'name':
      return typeof route.name === 'string' ? route.name : route.fullPath
    case 'fullPath':
    default:
      return route.fullPath
  }
}

/**
 * 创建规则插件，提供排除、去重与数量限制能力。
 *
 * @param options 规则配置
 * @returns rule 插件实例
 */
export function createRulePlugin(options: RulePluginOptions = {}): RouterTabsPlugin {
  const {
    exclude,
    maxTabs = 12,
    mode = 'multiple',
    resolveTabId: resolveCustomTabId,
    uniqueBy = 'fullPath',
  } = options

  return {
    name: 'rule',
    hooks: {
      beforeResolveTab(route) {
        // 命中排除规则的路由不会进入页签系统。
        if (isExcluded(route, exclude)) {
          return false
        }
        return route
      },
      resolveTabId(route) {
        // 唯一键策略集中在这里，Core 不感知 path/fullPath/name 的差异。
        return resolveCustomTabId?.(route) ?? resolveId(route, uniqueBy)
      },
      beforeAddTab(tab, ctx) {
        if (mode === 'single') {
          // 单页签模式下，仅保留固定页签和当前页签。
          const fixedTabs = ctx.getTabs().filter((item) => item.fixed)
          const nextTabs = sortSingleModeTabs(fixedTabs, tab)
          ctx.setTabs(nextTabs)
          return nextTabs.find((item) => item.id === tab.id) ?? tab
        }

        const tabs = ctx.getTabs()
        const exists = tabs.some((item) => item.id === tab.id)
        if (exists) {
          return tab
        }

        const normalTabs = tabs.filter((item) => !item.fixed)
        if (normalTabs.length >= maxTabs) {
          // 先做最简单的超限策略：移除最早的普通页签。
          const removable = normalTabs[0]
          if (removable) {
            ctx.setTabs(tabs.filter((item) => item.id !== removable.id))
          }
        }

        return tab
      },
    },
  }
}

/**
 * 在单页签模式下合并固定页签与当前目标页签。
 *
 * @param fixedTabs 已存在的固定页签
 * @param incoming 即将写入的目标页签
 * @returns 合并后的页签列表
 */
function sortSingleModeTabs(fixedTabs: TabEntity[], incoming: TabEntity) {
  const next = fixedTabs.filter((tab) => tab.id !== incoming.id)
  if (incoming.fixed) {
    return [...next, incoming]
  }
  return [...next, incoming]
}
