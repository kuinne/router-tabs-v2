import type { App, Plugin } from 'vue'
import type { Router } from 'vue-router'
import { createRouterTabs } from './core/create-router-tabs'
import { setRouterTabsContext } from './context'
import { createGuardPlugin } from './plugins/guard/guard-plugin'
import type { RouterTabsInstance, RouterTabsOptions } from './core/types'
import type { PersistRouterTabsPlugin } from './plugins/persist/persist-plugin'

export interface RouterTabsPluginOptions extends Omit<RouterTabsOptions, 'plugins'> {
  plugins?: RouterTabsOptions['plugins']
  router: Router
}

export type RouterTabsVuePlugin = Plugin & {
  tabs: RouterTabsInstance
}

/**
 * 创建可安装到 Vue 应用的 router-tabs 插件。
 *
 * @param options 插件初始化参数
 * @returns 包含 `install` 方法与 `tabs` 实例的 Vue 插件对象
 */
export function createRouterTabsPlugin(
  options: RouterTabsPluginOptions,
): RouterTabsVuePlugin {
  const guardPlugin = createGuardPlugin()
  const plugins = [...(options.plugins ?? []), guardPlugin.plugin]
  const cachePlugin = plugins.find((plugin) => plugin.name === 'cache') as
    | (Plugin & { max?: number })
    | undefined
  const persistPlugin = plugins.find((plugin) => plugin.name === 'persist') as
    | PersistRouterTabsPlugin
    | undefined
  const tabs = createRouterTabs(options.router, {
    ...options,
    plugins,
  })
  const tabsWithPersistence: RouterTabsInstance = {
    ...tabs,
    clearStoredState: persistPlugin?.clearStoredState ?? tabs.clearStoredState,
  }

  return {
    tabs: tabsWithPersistence,
    install(_app: App) {
      setRouterTabsContext({
        tabs: tabsWithPersistence,
        guard: {
          registerBeforeClose: guardPlugin.registerBeforeClose,
        },
        keepAlive: {
          max: cachePlugin?.max,
        },
      })
    },
  }
}
