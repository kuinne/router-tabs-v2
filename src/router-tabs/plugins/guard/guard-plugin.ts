import type { RouterTabsPlugin, TabEntity } from '../../core/types'

export type BeforeCloseNext = (allow?: boolean) => void

export type BeforeCloseGuard = (tab: TabEntity, next: BeforeCloseNext) => void | Promise<void>

/**
 * 将回调风格的关闭守卫封装为 Promise 结果。
 *
 * @param tab 待关闭页签
 * @param guard 守卫函数
 * @returns 守卫执行是否放行
 */
function resolveGuard(tab: TabEntity, guard: BeforeCloseGuard) {
  return new Promise<boolean>((resolve) => {
    let settled = false

    const next: BeforeCloseNext = (allow = true) => {
      if (settled) {
        return
      }
      settled = true
      resolve(allow !== false)
    }

    Promise.resolve(guard(tab, next)).catch(() => {
      next(false)
    })
  })
}

/**
 * 创建关闭守卫插件，提供按 tab 注册与执行关闭前校验能力。
 *
 * @returns guard 插件与注册 API
 */
export function createGuardPlugin() {
  const guards = new Map<string, BeforeCloseGuard>()

  const plugin: RouterTabsPlugin = {
    name: 'guard',
    hooks: {
      async beforeCloseTab(tab) {
        const guard = guards.get(tab.id)
        if (!guard) {
          return true
        }

        return resolveGuard(tab, guard)
      },
      afterCloseTab(tab) {
        guards.delete(tab.id)
      },
    },
  }

  return {
    plugin,
    registerBeforeClose(tabId: string, guard: BeforeCloseGuard) {
      guards.set(tabId, guard)
      return () => {
        guards.delete(tabId)
      }
    },
  }
}
