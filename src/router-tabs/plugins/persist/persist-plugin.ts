import type { RouterTabsPlugin, TabEntity } from '../../core/types'

export interface PersistRouterTabsPlugin extends RouterTabsPlugin {
  clearStoredState: () => void
}

export interface PersistPluginOptions {
  storageKey?: string
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
}

interface PersistedTabsState {
  tabs: TabEntity[]
  activeTabId: string
}

/**
 * 将存储中的 JSON 字符串解析为合法的持久化页签状态。
 *
 * @param payload 存储层读取到的原始字符串
 * @returns 合法状态对象，无法解析或结构异常时返回 null
 */
function normalizePersistedState(payload: string | null): PersistedTabsState | null {
  if (!payload) {
    return null
  }

  try {
    const parsed = JSON.parse(payload) as Partial<PersistedTabsState>
    if (!Array.isArray(parsed.tabs) || typeof parsed.activeTabId !== 'string') {
      return null
    }

    return {
      tabs: parsed.tabs
        .filter(
          (tab): tab is TabEntity =>
            Boolean(tab) &&
            typeof tab.id === 'string' &&
            typeof tab.fullPath === 'string' &&
            typeof tab.path === 'string' &&
            typeof tab.title === 'string',
        )
        .map((tab) => ({
          ...tab,
          refreshedAt:
            typeof tab.refreshedAt === 'number'
              ? tab.refreshedAt
              : typeof tab.updatedAt === 'number'
                ? tab.updatedAt
                : typeof tab.createdAt === 'number'
                  ? tab.createdAt
                  : Date.now(),
        })),
      activeTabId: parsed.activeTabId,
    }
  } catch {
    return null
  }
}

/**
 * 创建页签持久化插件，用于恢复与保存 tabs 状态。
 *
 * @param options 持久化行为配置
 * @returns persist 插件实例
 */
export function createPersistPlugin(
  options: PersistPluginOptions = {},
): PersistRouterTabsPlugin {
  const storageKey = options.storageKey ?? 'router-tabs:state'
  const storage = options.storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined)

  return {
    clearStoredState() {
      const safeStorage = storage ?? null
      if (!safeStorage || typeof window === 'undefined') {
        return
      }
      safeStorage.removeItem(storageKey)
    },
    name: 'persist',
    setup(ctx) {
      const safeStorage = storage ?? null
      if (!safeStorage || typeof window === 'undefined') {
        return
      }

      const restored = normalizePersistedState(safeStorage.getItem(storageKey))
      if (!restored?.tabs.length) {
        return
      }

      ctx.setTabs(restored.tabs)
      ctx.setActiveTabId(restored.activeTabId)
    },
    hooks: {
      onTabsChange(tabs, activeTabId) {
        const safeStorage = storage ?? null
        if (!safeStorage || typeof window === 'undefined') {
          return
        }

        safeStorage.setItem(
          storageKey,
          JSON.stringify({
            tabs,
            activeTabId,
          }),
        )
      },
    },
  }
}
