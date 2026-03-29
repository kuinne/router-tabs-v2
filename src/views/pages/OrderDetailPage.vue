<script setup lang="ts">
defineOptions({ name: 'OrderDetailPage' })

import { computed, ref } from 'vue'
import {
  ElButton,
  ElCard,
  ElDescriptions,
  ElDescriptionsItem,
  ElSpace,
  ElTag,
  ElTimeline,
  ElTimelineItem,
} from 'element-plus'
import { useRoute } from 'vue-router'
import { useSetTabTitle } from '../../router-tabs'
import { useRouterTabs } from '../../router-tabs'

const route = useRoute()
const localCounter = ref(0)
const tabs = useRouterTabs()

const orderId = computed(() => route.params.id)
const mode = computed(() => route.query.mode ?? 'default')
const tabTitle = computed(() =>
  mode.value === 'audit' ? `订单 ${orderId.value} · 审核中` : `订单 ${orderId.value}`,
)

useSetTabTitle(tabTitle)

async function submitAndBackToList() {
  await tabs.actions.closeCurrent()
}
</script>

<template>
  <div class="page-stack">
    <ElCard shadow="never" class="page-card">
      <template #header>
        <div class="page-card__header">
          <div>
            <p class="page-card__kicker">Order Detail</p>
            <h2>订单 {{ orderId }}</h2>
          </div>
          <ElTag :type="mode === 'audit' ? 'warning' : 'info'">
            {{ mode }}
          </ElTag>
        </div>
      </template>

      <ElDescriptions :column="2" border>
        <ElDescriptionsItem label="订单号">{{ orderId }}</ElDescriptionsItem>
        <ElDescriptionsItem label="打开模式">{{ mode }}</ElDescriptionsItem>
        <ElDescriptionsItem label="页签唯一键">fullPath</ElDescriptionsItem>
        <ElDescriptionsItem label="演示目的">验证 params/query 多实例</ElDescriptionsItem>
      </ElDescriptions>
    </ElCard>

    <ElCard shadow="never" class="page-card">
      <template #header>本地状态计数器</template>
      <ElSpace wrap>
        <ElTag type="success">当前值: {{ localCounter }}</ElTag>
        <ElButton type="primary" @click="localCounter += 1">+1</ElButton>
        <ElButton @click="localCounter = 0">重置</ElButton>
        <ElButton type="success" plain @click="submitAndBackToList">
          模拟提交并关闭
        </ElButton>
      </ElSpace>
      <p style="margin: 16px 0 0; color: #5f6b7a;">
        模拟提交后会关闭当前页签，并通知订单列表在重新激活时刷新数据，但保留筛选状态。
      </p>
    </ElCard>

    <ElCard shadow="never" class="page-card">
      <template #header>流转记录</template>
      <ElTimeline>
        <ElTimelineItem timestamp="09:15">订单创建</ElTimelineItem>
        <ElTimelineItem timestamp="11:20">风控校验完成</ElTimelineItem>
        <ElTimelineItem timestamp="14:05">进入 {{ mode }} 处理流程</ElTimelineItem>
      </ElTimeline>
    </ElCard>
  </div>
</template>
