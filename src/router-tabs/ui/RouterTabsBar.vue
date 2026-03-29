<script setup lang="ts">
import draggable from 'vuedraggable'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ElButton, ElDropdown, ElDropdownMenu, ElDropdownItem } from 'element-plus'
import type { TabEntity } from '../core/types'

const props = defineProps<{
  actions: {
    close: (tabId: string) => void | Promise<void>
    closeAll: () => void | Promise<void>
    closeLeft: (tabId: string) => void | Promise<void>
    closeRight: (tabId: string) => void | Promise<void>
    closeOthers: (tabId: string) => void | Promise<void>
    reorder: (orderedTabIds: string[]) => void
    refresh: (tabId: string) => void
    switchTo: (tabId: string) => void | Promise<void>
  }
  tabs: ReadonlyArray<TabEntity>
  activeTabId: string
}>()

const activeTab = computed(() => props.tabs.find((tab) => tab.id === props.activeTabId) ?? null)
const fixedTabs = computed(() => props.tabs.filter((tab) => tab.fixed))
const normalTabs = computed(() => props.tabs.filter((tab) => !tab.fixed))
const scrollHostRef = ref<HTMLElement | null>(null)
const contextMenuTab = ref<TabEntity | null>(null)
const contextMenuPosition = ref({ x: 0, y: 0 })
const draggableTabs = ref<TabEntity[]>([])

watch(
  normalTabs,
  (tabs) => {
    draggableTabs.value = [...tabs]
  },
  { immediate: true },
)

function scrollActiveTabIntoView() {
  const scrollHost = scrollHostRef.value
  if (!scrollHost || !props.activeTabId) {
    return
  }

  const activeElement = scrollHost.querySelector<HTMLElement>(
    `[data-tab-id="${CSS.escape(props.activeTabId)}"]`,
  )

  if (!activeElement) {
    return
  }

  const targetLeft =
    activeElement.offsetLeft - scrollHost.clientWidth / 2 + activeElement.clientWidth / 2
  const nextLeft = Math.max(
    0,
    Math.min(targetLeft, scrollHost.scrollWidth - scrollHost.clientWidth),
  )

  if (Math.abs(scrollHost.scrollLeft - nextLeft) < 4) {
    return
  }

  scrollHost.scrollTo({
    left: nextLeft,
    behavior: 'smooth',
  })
}

watch(
  () => [props.activeTabId, props.tabs.length],
  async () => {
    await nextTick()
    scrollActiveTabIntoView()
  },
  { immediate: true },
)

function closeContextMenu() {
  contextMenuTab.value = null
}

function refreshContextTab() {
  if (!contextMenuTab.value) {
    return
  }
  props.actions.refresh(contextMenuTab.value.id)
  closeContextMenu()
}

function closeContextTab() {
  if (!contextMenuTab.value?.closable) {
    return
  }
  props.actions.close(contextMenuTab.value.id)
  closeContextMenu()
}

function closeOtherContextTabs() {
  if (!contextMenuTab.value) {
    return
  }
  props.actions.closeOthers(contextMenuTab.value.id)
  closeContextMenu()
}

function closeLeftContextTabs() {
  if (!contextMenuTab.value) {
    return
  }
  props.actions.closeLeft(contextMenuTab.value.id)
  closeContextMenu()
}

function closeRightContextTabs() {
  if (!contextMenuTab.value) {
    return
  }
  props.actions.closeRight(contextMenuTab.value.id)
  closeContextMenu()
}

function closeAllContextTabs() {
  props.actions.closeAll()
  closeContextMenu()
}

function openContextMenu(event: MouseEvent, tab: TabEntity) {
  event.preventDefault()
  contextMenuTab.value = tab
  contextMenuPosition.value = {
    x: event.clientX,
    y: event.clientY,
  }
}

function handleGlobalPointerDown(event: MouseEvent) {
  const target = event.target as HTMLElement | null
  if (target?.closest('.router-tabs__context-menu')) {
    return
  }
  closeContextMenu()
}

onMounted(() => {
  window.addEventListener('mousedown', handleGlobalPointerDown)
  window.addEventListener('resize', closeContextMenu)
})

onBeforeUnmount(() => {
  window.removeEventListener('mousedown', handleGlobalPointerDown)
  window.removeEventListener('resize', closeContextMenu)
})

function syncDragOrder() {
  props.actions.reorder(draggableTabs.value.map((tab) => tab.id))
}
</script>

<template>
  <section class="router-tabs">
    <div ref="scrollHostRef" class="router-tabs__scroll">
      <div class="router-tabs__track">
        <div
          v-for="tab in fixedTabs"
          :key="tab.id"
          :data-tab-id="tab.id"
          class="router-tabs__item is-fixed"
          :class="{ 'is-active': tab.id === activeTabId }"
          @click="actions.switchTo(tab.id)"
          @contextmenu="openContextMenu($event, tab)"
        >
          <span class="router-tabs__label">{{ tab.title }}</span>
          <button
            v-if="tab.closable"
            class="router-tabs__close"
            type="button"
            @click.stop="actions.close(tab.id)"
          >
            ×
          </button>
        </div>

        <draggable
          v-model="draggableTabs"
          item-key="id"
          class="router-tabs__draggable"
          ghost-class="router-tabs__item--ghost"
          chosen-class="router-tabs__item--chosen"
          drag-class="router-tabs__item--dragging"
          @end="syncDragOrder"
        >
          <template #item="{ element: tab }">
            <div
              :key="tab.id"
              :data-tab-id="tab.id"
              class="router-tabs__item"
              :class="{ 'is-active': tab.id === activeTabId }"
              @click="actions.switchTo(tab.id)"
              @contextmenu="openContextMenu($event, tab)"
            >
              <span class="router-tabs__label">{{ tab.title }}</span>
              <button
                v-if="tab.closable"
                class="router-tabs__close"
                type="button"
                @click.stop="actions.close(tab.id)"
              >
                ×
              </button>
            </div>
          </template>
        </draggable>
      </div>
    </div>

    <div class="router-tabs__actions">
      <ElButton text bg :disabled="!activeTab" @click="activeTab && actions.closeOthers(activeTab.id)">
        关闭其他
      </ElButton>
      <ElDropdown trigger="click">
        <ElButton text bg>
          页签操作
        </ElButton>
        <template #dropdown>
          <ElDropdownMenu>
            <ElDropdownItem :disabled="!activeTab" @click="activeTab && actions.closeOthers(activeTab.id)">
              关闭其他
            </ElDropdownItem>
            <ElDropdownItem @click="actions.closeAll()">关闭全部</ElDropdownItem>
          </ElDropdownMenu>
        </template>
      </ElDropdown>
    </div>

    <teleport to="body">
      <div
        v-if="contextMenuTab"
        class="router-tabs__context-menu"
        :style="{
          left: `${contextMenuPosition.x}px`,
          top: `${contextMenuPosition.y}px`,
        }"
      >
        <button
        class="router-tabs__context-item"
        type="button"
        @click="refreshContextTab"
        >
          刷新当前
        </button>
        <button
          class="router-tabs__context-item"
          type="button"
          :disabled="!contextMenuTab.closable"
          @click="closeContextTab"
        >
          关闭当前
        </button>
        <button
          class="router-tabs__context-item"
          type="button"
          @click="closeLeftContextTabs"
        >
          关闭左侧
        </button>
        <button
          class="router-tabs__context-item"
          type="button"
          @click="closeRightContextTabs"
        >
          关闭右侧
        </button>
        <button
          class="router-tabs__context-item"
          type="button"
          @click="closeOtherContextTabs"
        >
          关闭其他
        </button>
        <button
          class="router-tabs__context-item"
          type="button"
          @click="closeAllContextTabs"
        >
          关闭全部
        </button>
      </div>
    </teleport>
  </section>
</template>
