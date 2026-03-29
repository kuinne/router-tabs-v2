<script setup lang="ts">
defineOptions({ name: 'SettingsPage' })

import { ElCard, ElForm, ElFormItem, ElInput, ElOption, ElSelect, ElSwitch } from 'element-plus'
</script>

<template>
  <ElCard shadow="never" class="page-card">
    <template #header>
      <div class="page-card__header">
        <div>
          <p class="page-card__kicker">Settings</p>
          <h2>系统设置</h2>
        </div>
        <p>普通业务页签示例，可关闭，可在关闭全部时被清理。</p>
      </div>
    </template>

    <ElForm label-width="120px">
      <ElFormItem label="系统名称">
        <ElInput model-value="Router Tabs Demo" />
      </ElFormItem>
      <ElFormItem label="默认唯一规则">
        <ElSelect model-value="fullPath">
          <ElOption label="fullPath" value="fullPath" />
          <ElOption label="path" value="path" />
          <ElOption label="name" value="name" />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="启用持久化">
        <ElSwitch :model-value="false" />
      </ElFormItem>
    </ElForm>
  </ElCard>
</template>
