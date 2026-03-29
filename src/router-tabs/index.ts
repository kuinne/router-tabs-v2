export {
  clearRouterTabsContext,
  getRouterTabsContext,
  setRouterTabsContext,
} from './context'
export { createRouterTabsPlugin } from './plugin'
export { createRouterTabs } from './core/create-router-tabs'
export { createRulePlugin } from './plugins/rule/rule-plugin'
export { createEventPlugin } from './plugins/event/event-plugin'
export { createCachePlugin } from './plugins/cache/cache-plugin'
export { createGuardPlugin } from './plugins/guard/guard-plugin'
export { createPersistPlugin } from './plugins/persist/persist-plugin'
export { useBeforeCloseGuard } from './composables/use-before-close-guard'
export { useRouterTabs } from './composables/use-router-tabs'
export { useSetTabTitle } from './composables/use-set-tab-title'
export type {
  RouterTabsEventListener,
  RouterTabsEventMap,
  RouterTabsEventName,
  RouterTabsInstance,
  RouterTabsOptions,
  RouterTabsPlugin,
  RouterTabsPluginContext,
  TabEntity,
  UpdateTabPatch,
} from './core/types'
export type { RouterTabsGuardApi } from './plugins/guard/guard-context'
export type { BeforeCloseGuard, BeforeCloseNext } from './plugins/guard/guard-plugin'
export type { PersistRouterTabsPlugin } from './plugins/persist/persist-plugin'
export type { RouterTabsPluginOptions, RouterTabsVuePlugin } from './plugin'
