import { onActivated, onDeactivated, ref, toValue, watchEffect } from 'vue'
import type { MaybeRefOrGetter } from 'vue'
import { useRoute } from 'vue-router'
import { useRouterTabs } from './use-router-tabs'

/**
 * 在当前页签处于激活态时同步更新页签标题。
 *
 * @param title 页签标题，可传入 ref、getter 或普通字符串
 */
export function useSetTabTitle(title: MaybeRefOrGetter<string>) {
  const route = useRoute()
  const tabs = useRouterTabs()
  const tabId = tabs.resolveTabId(route)
  const isActive = ref(true)

  onActivated(() => {
    isActive.value = true
  })

  onDeactivated(() => {
    isActive.value = false
  })

  watchEffect(() => {
    if (!isActive.value) {
      return
    }

    if (tabs.resolveTabId(route) !== tabId) {
      return
    }

    const nextTitle = toValue(title)
    if (!nextTitle) {
      return
    }

    tabs.update(tabId, {
      title: nextTitle,
    })
  })
}
