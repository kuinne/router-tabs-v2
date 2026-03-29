import { computed, reactive } from 'vue'
import { useRoute } from 'vue-router'
import { getRouterTabsContext } from '../context'

/**
 * 提供 router-tabs 的响应式能力与常用操作集合。
 *
 * @returns router-tabs 实例、当前页签与 keep-alive 相关状态
 */
export function useRouterTabs() {
  const context = getRouterTabsContext()

  if (!context) {
    throw new Error(
      'useRouterTabs() must be used under an initialized router-tabs context.',
    )
  }

  const route = useRoute()
  const tabs = context.tabs
  const currentTab = computed(() => tabs.getTabById(tabs.state.activeTabId) ?? null)

  const actions = {
    close: tabs.close,
    closeAll: tabs.closeAll,
    closeCurrent: async () => {
      if (!currentTab.value) {
        return
      }
      await tabs.close(currentTab.value.id)
    },
    closeLeft: tabs.closeLeft,
    closeRight: tabs.closeRight,
    closeOthers: tabs.closeOthers,
    clearStoredState: tabs.clearStoredState,
    open: tabs.open,
    reorder: tabs.reorder,
    refresh: tabs.refresh,
    refreshCurrent: () => {
      if (!currentTab.value) {
        return
      }
      tabs.refresh(currentTab.value.id)
    },
    switchTo: tabs.switchTo,
  }

  const keepAlive = {
    include: computed(() => [...tabs.state.cachedViews]),
    max: computed(() => context.keepAlive.max),
    renderKey: computed(() => {
      if (!currentTab.value) {
        return route.fullPath
      }
      return `${currentTab.value.id}:${currentTab.value.refreshedAt}`
    }),
  }

  return reactive({
    ...tabs,
    actions,
    currentTab,
    keepAlive,
  })
}
