<script setup lang="ts">
defineOptions({ name: 'OrdersPage' })

import {
  ElButton,
  ElCard,
  ElForm,
  ElFormItem,
  ElInput,
  ElSelect,
  ElOption,
  ElTable,
  ElTableColumn,
  ElTag,
} from 'element-plus'
import { computed, onActivated, ref } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const fetchCount = ref(1)
const filters = ref({
  keyword: '',
  status: '',
})

const rows = [
  {
    id: 'A1001',
    customer: '华南渠道中心',
    amount: '¥ 128,000',
    status: '待审核',
  },
  {
    id: 'A1002',
    customer: '华东零售事业部',
    amount: '¥ 96,500',
    status: '处理中',
  },
  {
    id: 'A1003',
    customer: '跨境电商团队',
    amount: '¥ 52,300',
    status: '已完成',
  },
  {
    id: 'A1004',
    customer: '华南渠道中心',
    amount: '¥ 128,000',
    status: '待审核',
  },
  {
    id: 'A1005',
    customer: '华东零售事业部',
    amount: '¥ 96,500',
    status: '处理中',
  },
  {
    id: 'A1006',
    customer: '跨境电商团队',
    amount: '¥ 52,300',
    status: '已完成',
  },
  {
    id: 'A1007',
    customer: '华南渠道中心',
    amount: '¥ 128,000',
    status: '待审核',
  },
  {
    id: 'A1008',
    customer: '华东零售事业部',
    amount: '¥ 96,500',
    status: '处理中',
  },
  {
    id: 'A1009',
    customer: '跨境电商团队',
    amount: '¥ 52,300',
    status: '已完成',
  },
  {
    id: 'A1010',
    customer: '华南渠道中心',
    amount: '¥ 128,000',
    status: '待审核',
  },
  {
    id: 'A1011',
    customer: '华东零售事业部',
    amount: '¥ 96,500',
    status: '处理中',
  },
]

const filteredRows = computed(() =>
  rows.filter((row) => {
    const keyword = filters.value.keyword.trim()
    const matchesKeyword =
      !keyword || row.id.includes(keyword) || row.customer.includes(keyword)
    const matchesStatus = !filters.value.status || row.status === filters.value.status
    return matchesKeyword && matchesStatus
  }),
)

function openDetail(id: string, mode?: string) {
  router.push({
    path: mode === 'edit' ? `/orders/edit/${id}` : `/orders/detail/${id}`,
  })
}

function openCreate() {
  router.push('/orders/create')
}

function refreshList() {
  fetchCount.value += 1
}

onActivated(() => {
  refreshList()
})
</script>

<template>
  <ElCard shadow="never" class="page-card">
    <template #header>
      <div class="page-card__header">
        <div>
          <p class="page-card__kicker">Orders</p>
          <h2>订单列表</h2>
        </div>
        <p>新增 / 编辑 / 详情共用同一个页面组件。返回列表时只刷新数据，不重置筛选条件。当前刷新次数：{{ fetchCount }}</p>
      </div>
    </template>

    <ElForm inline class="page-inline-form">
      <ElFormItem label="关键词">
        <ElInput v-model="filters.keyword" placeholder="订单号 / 客户名" clearable />
      </ElFormItem>
      <ElFormItem label="状态">
        <ElSelect v-model="filters.status" placeholder="全部状态" clearable style="width: 160px;">
          <ElOption label="待审核" value="待审核" />
          <ElOption label="处理中" value="处理中" />
          <ElOption label="已完成" value="已完成" />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="refreshList">手动刷新数据</ElButton>
        <ElButton type="primary" @click="openCreate">新增订单</ElButton>
      </ElFormItem>
    </ElForm>

    <ElTable :data="filteredRows">
      <ElTableColumn prop="id" label="订单号" min-width="120" />
      <ElTableColumn prop="customer" label="客户" min-width="220" />
      <ElTableColumn prop="amount" label="金额" min-width="120" />
      <ElTableColumn label="状态" min-width="120">
        <template #default="{ row }">
          <ElTag
            :type="
              row.status === '已完成'
                ? 'success'
                : row.status === '处理中'
                  ? 'warning'
                  : 'info'
            "
          >
            {{ row.status }}
          </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" min-width="220" fixed="right">
        <template #default="{ row }">
          <div class="table-actions">
            <ElButton link type="primary" @click="openDetail(row.id)">详情</ElButton>
            <ElButton link type="primary" @click="openDetail(row.id, 'edit')">编辑</ElButton>
          </div>
        </template>
      </ElTableColumn>
    </ElTable>
  </ElCard>
</template>
