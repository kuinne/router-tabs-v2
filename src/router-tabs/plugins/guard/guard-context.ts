import type { InjectionKey } from 'vue'
import type { BeforeCloseGuard } from './guard-plugin'

export interface RouterTabsGuardApi {
  registerBeforeClose: (tabId: string, guard: BeforeCloseGuard) => () => void
}

export const routerTabsGuardKey: InjectionKey<RouterTabsGuardApi> = Symbol('router-tabs-guard')
