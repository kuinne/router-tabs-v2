<script setup lang="ts">
defineOptions({ name: 'FormDemoPage' })

import {
  ElAlert,
  ElButton,
  ElCard,
  ElCol,
  ElForm,
  ElFormItem,
  ElInput,
  ElMessageBox,
  ElOption,
  ElRow,
  ElSelect,
  ElSwitch,
  ElTag,
} from 'element-plus'
import { computed, ref } from 'vue'
import { useBeforeCloseGuard } from '../../router-tabs'

const mountAt = new Date().toLocaleString()
const draftCount = ref(0)

const form = ref({
  customerName: '深圳核心客户',
  contact: '李晓晴',
  industry: 'retail',
  remark: '',
  urgent: false,
})

const initialForm = JSON.stringify(form.value)
const isDirty = computed(() => JSON.stringify(form.value) !== initialForm)

const industryLabel = computed(() => {
  const labels: Record<string, string> = {
    retail: '零售',
    supply: '供应链',
    overseas: '跨境',
  }
  return labels[form.value.industry] ?? form.value.industry
})

function saveDraft() {
  draftCount.value += 1
}

useBeforeCloseGuard((_tab, next) => {
  if (!isDirty.value) {
    next()
    return
  }

  ElMessageBox.confirm('表单内容尚未保存，确认关闭当前页签吗？', '关闭确认', {
    type: 'warning',
    confirmButtonText: '关闭页签',
    cancelButtonText: '继续编辑',
  })
    .then(() => next())
    .catch(() => next(false))
})
</script>

<template>
  <div class="page-stack">
    <ElAlert
      title="这个页面用于演示页签刷新"
      type="info"
      :closable="false"
      description="修改表单内容后，点击顶部“刷新当前页签”，当前组件会重新挂载；如果直接关闭页签，会触发关闭前守卫。"
    />

    <ElRow :gutter="16">
      <ElCol :xs="24" :lg="16">
        <ElCard shadow="never" class="page-card">
          <template #header>
            <div class="page-card__header">
              <div>
                <p class="page-card__kicker">Form Demo</p>
                <h2>客户录入表单</h2>
              </div>
              <div class="page-tag-group">
                <ElTag :type="isDirty ? 'danger' : 'success'">
                  {{ isDirty ? '未保存' : '已同步' }}
                </ElTag>
                <ElTag type="warning">Mount: {{ mountAt }}</ElTag>
              </div>
            </div>
          </template>

          <ElForm label-width="110px">
            <ElFormItem label="客户名称">
              <ElInput v-model="form.customerName" placeholder="请输入客户名称" />
            </ElFormItem>
            <ElFormItem label="联系人">
              <ElInput v-model="form.contact" placeholder="请输入联系人" />
            </ElFormItem>
            <ElFormItem label="业务类型">
              <ElSelect v-model="form.industry" class="full-width">
                <ElOption label="零售" value="retail" />
                <ElOption label="供应链" value="supply" />
                <ElOption label="跨境" value="overseas" />
              </ElSelect>
            </ElFormItem>
            <ElFormItem label="优先处理">
              <ElSwitch v-model="form.urgent" />
            </ElFormItem>
            <ElFormItem label="备注">
              <ElInput
                v-model="form.remark"
                type="textarea"
                :rows="4"
                placeholder="输入任意内容后再尝试刷新当前页签"
              />
            </ElFormItem>
            <ElFormItem>
              <ElButton type="primary" @click="saveDraft">保存草稿</ElButton>
              <ElButton>提交</ElButton>
            </ElFormItem>
          </ElForm>
        </ElCard>
      </ElCol>

      <ElCol :xs="24" :lg="8">
        <ElCard shadow="never" class="page-card">
          <template #header>
            <div class="page-card__header">
              <div>
                <p class="page-card__kicker">Local State</p>
                <h2>刷新观察区</h2>
              </div>
            </div>
          </template>

          <div class="form-preview">
            <p><strong>草稿保存次数：</strong>{{ draftCount }}</p>
            <p><strong>客户名称：</strong>{{ form.customerName || '-' }}</p>
            <p><strong>联系人：</strong>{{ form.contact || '-' }}</p>
            <p><strong>业务类型：</strong>{{ industryLabel }}</p>
            <p><strong>紧急处理：</strong>{{ form.urgent ? '是' : '否' }}</p>
            <p><strong>备注：</strong>{{ form.remark || '未填写' }}</p>
            <p><strong>当前脏状态：</strong>{{ isDirty ? '是' : '否' }}</p>
          </div>
        </ElCard>
      </ElCol>
    </ElRow>
  </div>
</template>
