<script setup lang="ts">
import {
  ElBreadcrumb,
  ElBreadcrumbItem,
  ElButton,
  ElCard,
  ElContainer,
  ElAside,
  ElHeader,
  ElMain,
  ElMenu,
  ElSpace,
  ElTag,
} from 'element-plus'
import { computed, onMounted } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import { resolveBreadcrumbs, usePermissionMenus } from '../app/permission/runtime'
import SidebarMenuTree from '../components/SidebarMenuTree.vue'
import { useRouterTabs } from '../router-tabs'
import RouterTabsBar from '../router-tabs/ui/RouterTabsBar.vue'

const tabs = useRouterTabs()
const route = useRoute()
const { sidebarMenus } = usePermissionMenus()
const activeMenuPath = computed(() =>
  typeof route.meta.activeMenu === 'string' ? route.meta.activeMenu : route.path,
)
const breadcrumbItems = computed(() => {
  const items = resolveBreadcrumbs(route)
  if (!items.length || !tabs.currentTab || tabs.currentTab.fullPath !== route.fullPath) {
    return items
  }

  const nextItems = [...items]
  nextItems[nextItems.length - 1] = {
    ...nextItems[nextItems.length - 1],
    title: tabs.currentTab.title,
  }
  return nextItems
})

onMounted(() => {
  tabs.on('tab:add', ({ tab }) => {
    console.info('[router-tabs] add', tab.id)
  })
})
</script>

<template>
  <ElContainer class="workspace-shell">
    <ElAside class="workspace-sidebar" width="240px">
      <div class="workspace-sidebar__brand">
        <p class="workspace-sidebar__eyebrow">Vue Vben Admin Style</p>
        <h1 class="workspace-sidebar__title">Router Tabs</h1>
        <p class="workspace-sidebar__copy">接口驱动菜单权限树 + 动态路由演示布局。</p>
      </div>

      <ElMenu
        class="workspace-sidebar__menu"
        :default-active="activeMenuPath"
        :default-openeds="sidebarMenus.map((item) => item.path)"
      >
        <SidebarMenuTree
          :items="sidebarMenus"
          @navigate="tabs.actions.open({ to: $event })"
        />
      </ElMenu>
    </ElAside>

    <ElContainer class="workspace-main">
      <ElHeader class="workspace-header">
        <div>
          <p class="workspace-panel__label">Router Tabs Demo</p>
          <strong class="workspace-header__title">通用中台路由页签演示</strong>
          <ElBreadcrumb class="workspace-header__breadcrumb" separator="/">
            <ElBreadcrumbItem
              v-for="item in breadcrumbItems"
              :key="item.title + item.path"
              :to="item.path ? { path: item.path } : undefined"
            >
              {{ item.title }}
            </ElBreadcrumbItem>
          </ElBreadcrumb>
        </div>
        <ElSpace>
          <ElTag>Active: {{ tabs.currentTab?.id || 'none' }}</ElTag>
          <ElTag type="info">Tabs: {{ tabs.state.tabs.length }}</ElTag>
          <ElButton type="primary" plain @click="tabs.actions.open({ to: '/orders' })">
            打开订单列表
          </ElButton>
          <ElButton
            plain
            :disabled="!tabs.currentTab"
            @click="tabs.actions.refreshCurrent"
          >
            刷新当前页签
          </ElButton>
          <ElButton plain @click="tabs.actions.clearStoredState">
            清持久化状态
          </ElButton>
        </ElSpace>
      </ElHeader>

      <RouterTabsBar
        :actions="tabs.actions"
        :tabs="tabs.state.tabs"
        :active-tab-id="tabs.state.activeTabId"
      />

      <ElMain class="workspace-panel">
        <div class="workspace-overview">
          <ElCard shadow="never" class="workspace-overview__card">
            <p class="workspace-panel__label">唯一策略</p>
            <strong>fullPath</strong>
          </ElCard>
          <ElCard shadow="never" class="workspace-overview__card">
            <p class="workspace-panel__label">最大页签</p>
            <strong>8</strong>
          </ElCard>
          <ElCard shadow="never" class="workspace-overview__card">
            <p class="workspace-panel__label">固定页签</p>
            <strong>工作台</strong>
          </ElCard>
        </div>

        <section class="workspace-panel__body">
          <RouterView v-slot="{ Component }">
            <KeepAlive :include="tabs.keepAlive.include" :max="tabs.keepAlive.max">
              <component :is="Component" :key="tabs.keepAlive.renderKey" />
            </KeepAlive>
          </RouterView>
        </section>
      </ElMain>
    </ElContainer>
  </ElContainer>
</template>
