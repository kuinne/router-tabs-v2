import type { RouterTabsInstance } from './core/types'
import type { RouterTabsGuardApi } from './plugins/guard/guard-context'

interface RouterTabsContextValue {
  tabs: RouterTabsInstance
  guard: RouterTabsGuardApi
  keepAlive: {
    max?: number
  }
}

let currentContext: RouterTabsContextValue | null = null

/**
 * 设置当前应用可访问的 router-tabs 上下文。
 *
 * @param context router-tabs 运行时上下文对象
 */
export function setRouterTabsContext(context: RouterTabsContextValue) {
  currentContext = context
}

/**
 * 清空已注册的 router-tabs 上下文。
 */
export function clearRouterTabsContext() {
  currentContext = null
}

/**
 * 获取当前 router-tabs 上下文。
 *
 * @returns 已注册上下文，未初始化时为 null
 */
export function getRouterTabsContext() {
  return currentContext
}
