<script setup lang="ts">
defineOptions({ name: 'DashboardPage' })

import { ElCard, ElCol, ElDescriptions, ElDescriptionsItem, ElProgress, ElRow, ElTag } from 'element-plus'
</script>

<template>
  <div class="page-stack">
    <ElRow :gutter="16">
      <ElCol :xs="24" :md="8">
        <ElCard shadow="hover" class="page-metric">
          <p class="page-card__kicker">Tab Status</p>
          <h2>工作台概览</h2>
          <ElTag type="success">Affix Tab</ElTag>
        </ElCard>
      </ElCol>
      <ElCol :xs="24" :md="8">
        <ElCard shadow="hover" class="page-metric">
          <p class="page-card__kicker">Sync</p>
          <strong class="page-metric__value">Route -> Tabs</strong>
          <ElProgress :percentage="100" status="success" />
        </ElCard>
      </ElCol>
      <ElCol :xs="24" :md="8">
        <ElCard shadow="hover" class="page-metric">
          <p class="page-card__kicker">Mode</p>
          <strong class="page-metric__value">Multiple</strong>
          <p>用于演示固定页签保留与切换回流。</p>
        </ElCard>
      </ElCol>
    </ElRow>

    <ElCard shadow="never" class="page-card">
      <ElDescriptions :column="2" border>
        <ElDescriptionsItem label="页签标题">工作台</ElDescriptionsItem>
        <ElDescriptionsItem label="可关闭">否</ElDescriptionsItem>
        <ElDescriptionsItem label="固定策略">meta.affix = true</ElDescriptionsItem>
        <ElDescriptionsItem label="用途">验证 affix 页签不可关闭</ElDescriptionsItem>
      </ElDescriptions>
    </ElCard>
  </div>
</template>
