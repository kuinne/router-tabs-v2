import { onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import type { BeforeCloseGuard } from '../plugins/guard/guard-plugin'
import { getRouterTabsContext } from '../context'
import { useRouterTabs } from './use-router-tabs'

/**
 * 为当前页签注册关闭前守卫，并在组件卸载时自动注销。
 *
 * @param guard 关闭前守卫函数
 * @returns 手动注销该守卫的函数
 */
export function useBeforeCloseGuard(guard: BeforeCloseGuard) {
  const route = useRoute()
  const tabs = useRouterTabs()
  const context = getRouterTabsContext()
  const guardApi = context?.guard

  if (!guardApi) {
    throw new Error(
      'useBeforeCloseGuard() must be used under an initialized router-tabs guard context.',
    )
  }

  const tabId = tabs.resolveTabId(route)
  const unregister = guardApi.registerBeforeClose(tabId, guard)

  onBeforeUnmount(() => {
    unregister()
  })

  return () => {
    unregister()
  }
}
