<script setup lang="ts">
defineOptions({ name: 'OrderOperatePage' })

import {
  ElAlert,
  ElButton,
  ElCard,
  ElCol,
  ElDescriptions,
  ElDescriptionsItem,
  ElForm,
  ElFormItem,
  ElInput,
  ElMessage,
  ElMessageBox,
  ElOption,
  ElRow,
  ElSelect,
  ElSwitch,
  ElTag,
} from 'element-plus'
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import {
  useBeforeCloseGuard,
  useRouterTabs,
  useSetTabTitle,
} from '../../router-tabs'

const route = useRoute()
const tabs = useRouterTabs()
const draftCount = ref(0)

const pageMode = computed(() => {
  if (route.path.startsWith('/orders/create')) {
    return 'create'
  }
  if (route.path.startsWith('/orders/edit')) {
    return 'edit'
  }
  return 'detail'
})

const isReadonly = computed(() => pageMode.value === 'detail')
const orderId = computed(() =>
  typeof route.params.id === 'string' ? route.params.id : 'NEW-2026',
)

function createFormSnapshot() {
  return {
    customerName:
      pageMode.value === 'create' ? '' : `客户 ${orderId.value}`,
    contact: pageMode.value === 'create' ? '' : '李晓晴',
    industry: 'retail',
    urgent: pageMode.value === 'edit',
    remark:
      pageMode.value === 'detail'
        ? '当前为只读详情页。'
        : '支持切走页签后保留当前编辑状态。',
  }
}

const form = ref(createFormSnapshot())

const initialSnapshot = ref(JSON.stringify(form.value))
const isDirty = computed(() => JSON.stringify(form.value) !== initialSnapshot.value)
const title = computed(() => {
  if (pageMode.value === 'create') {
    return '新增订单'
  }
  if (pageMode.value === 'edit') {
    return `编辑订单 ${orderId.value}`
  }
  return `订单 ${orderId.value}`
})

useSetTabTitle(title)

watch(
  () => route.fullPath,
  () => {
    form.value = createFormSnapshot()
    initialSnapshot.value = JSON.stringify(form.value)
    draftCount.value = 0
  },
)

useBeforeCloseGuard((_tab, next) => {
  if (isReadonly.value || !isDirty.value) {
    next()
    return
  }

  ElMessageBox.confirm('当前内容尚未提交，确认离开当前页面吗？', '离开确认', {
    type: 'warning',
    confirmButtonText: '离开',
    cancelButtonText: '继续编辑',
  })
    .then(() => next())
    .catch(() => next(false))
})

function saveDraft() {
  draftCount.value += 1
}

async function submitAndClose() {
  initialSnapshot.value = JSON.stringify(form.value)
  ElMessage.success(pageMode.value === 'create' ? '新增成功，返回列表。' : '编辑成功，返回列表。')
  await tabs.actions.closeCurrent()
}

function openEdit() {
  tabs.actions.open({ to: `/orders/edit/${orderId.value}` })
}
</script>

<template>
  <div class="page-stack">
    <ElAlert
      :title="pageMode === 'detail' ? '详情页只读展示' : '编辑态会保留表单本地状态'"
      type="info"
      :closable="false"
      :description="
        pageMode === 'detail'
          ? '详情页和编辑页共用同一个组件。'
          : '切换到其它页签后回来，表单输入和草稿次数仍会保留。'
      "
    />

    <ElRow :gutter="16">
      <ElCol :xs="24" :lg="16">
        <ElCard shadow="never" class="page-card">
          <template #header>
            <div class="page-card__header">
              <div>
                <p class="page-card__kicker">Order Operate</p>
                <h2>{{ title }}</h2>
              </div>
              <div class="page-tag-group">
                <ElTag :type="pageMode === 'detail' ? 'info' : 'warning'">
                  {{ pageMode }}
                </ElTag>
                <ElTag type="success">草稿 {{ draftCount }}</ElTag>
              </div>
            </div>
          </template>

          <ElForm label-width="110px">
            <ElFormItem label="订单编号">
              <ElInput :model-value="orderId" disabled />
            </ElFormItem>
            <ElFormItem label="客户名称">
              <ElInput v-model="form.customerName" :disabled="isReadonly" />
            </ElFormItem>
            <ElFormItem label="联系人">
              <ElInput v-model="form.contact" :disabled="isReadonly" />
            </ElFormItem>
            <ElFormItem label="业务类型">
              <ElSelect v-model="form.industry" :disabled="isReadonly" class="full-width">
                <ElOption label="零售" value="retail" />
                <ElOption label="供应链" value="supply" />
                <ElOption label="跨境" value="overseas" />
              </ElSelect>
            </ElFormItem>
            <ElFormItem label="优先处理">
              <ElSwitch v-model="form.urgent" :disabled="isReadonly" />
            </ElFormItem>
            <ElFormItem label="备注">
              <ElInput
                v-model="form.remark"
                type="textarea"
                :rows="4"
                :disabled="isReadonly"
              />
            </ElFormItem>
            <ElFormItem>
              <ElButton v-if="!isReadonly" type="primary" @click="saveDraft">
                保存草稿
              </ElButton>
              <ElButton
                v-if="!isReadonly"
                type="success"
                @click="submitAndClose"
              >
                提交并关闭
              </ElButton>
              <ElButton
                v-if="isReadonly"
                type="primary"
                plain
                @click="openEdit"
              >
                去编辑
              </ElButton>
            </ElFormItem>
          </ElForm>
        </ElCard>
      </ElCol>

      <ElCol :xs="24" :lg="8">
        <ElCard shadow="never" class="page-card">
          <template #header>当前状态</template>
          <ElDescriptions :column="1" border>
            <ElDescriptionsItem label="页面模式">{{ pageMode }}</ElDescriptionsItem>
            <ElDescriptionsItem label="是否只读">{{ isReadonly ? '是' : '否' }}</ElDescriptionsItem>
            <ElDescriptionsItem label="草稿次数">{{ draftCount }}</ElDescriptionsItem>
            <ElDescriptionsItem label="当前脏状态">{{ isDirty ? '是' : '否' }}</ElDescriptionsItem>
          </ElDescriptions>
        </ElCard>
      </ElCol>
    </ElRow>
  </div>
</template>
