<script setup lang="ts">
import { ElMenuItem, ElSubMenu } from 'element-plus'
import type { SidebarMenuNode } from '../app/permission/types'

defineProps<{
  items: ReadonlyArray<SidebarMenuNode>
}>()

const emit = defineEmits<{
  navigate: [path: string]
}>()

function handleNavigate(path: string) {
  emit('navigate', path)
}
</script>

<template>
  <template v-for="item in items" :key="item.id">
    <ElSubMenu
      v-if="item.children?.length"
      :index="item.path"
      popper-class="workspace-sidebar__submenu"
    >
      <template #title>{{ item.title }}</template>
      <SidebarMenuTree :items="item.children" @navigate="handleNavigate" />
    </ElSubMenu>
    <ElMenuItem v-else :index="item.path" @click="handleNavigate(item.path)">
      {{ item.title }}
    </ElMenuItem>
  </template>
</template>
