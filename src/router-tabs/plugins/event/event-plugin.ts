import type { RouterTabsPlugin } from '../../core/types'

/**
 * 创建事件分发插件，将 tabs 生命周期事件透传为统一事件总线事件。
 *
 * @returns event 插件实例
 */
export function createEventPlugin(): RouterTabsPlugin {
  return {
    name: 'event',
    hooks: {
      afterAddTab(tab, ctx) {
        ctx.emitEvent('tab:add', { tab })
      },
      afterUpdateTab(tab, previousTab, ctx) {
        ctx.emitEvent('tab:update', { tab, previousTab })
      },
      afterCloseTab(tab, ctx) {
        ctx.emitEvent('tab:close', { tab })
      },
      afterRefreshTab(tab, ctx) {
        ctx.emitEvent('tab:refresh', { tab })
      },
      onActiveTabChange(activeTabId, previousActiveTabId, ctx) {
        ctx.emitEvent('tab:active-change', {
          activeTabId,
          previousActiveTabId,
        })
      },
      onTabsChange(tabs, activeTabId, ctx) {
        ctx.emitEvent('tabs:change', { tabs: [...tabs], activeTabId })
      },
    },
  }
}
