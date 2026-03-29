import type { PermissionNode } from './types'

const permissionTree: PermissionNode[] = [
  {
    id: 'catalog-workspace',
    type: 'directory',
    name: 'WorkspaceCatalog',
    title: '工作台',
    path: '/workspace',
    children: [
      {
        id: 'menu-dashboard',
        type: 'menu',
        name: 'DashboardPage',
        title: '工作台',
        path: '/dashboard',
        affix: true,
        component: 'views/pages/DashboardPage.vue',
      },
    ],
  },
  {
    id: 'catalog-order',
    type: 'directory',
    name: 'OrderCatalog',
    title: '订单中心',
    path: '/orders-center',
    children: [
      {
        id: 'menu-orders',
        type: 'menu',
        name: 'OrdersPage',
        title: '订单列表',
        path: '/orders',
        keepAlive: true,
        component: 'views/pages/OrdersPage.vue',
        children: [
          {
            id: 'menu-order-create',
            type: 'menu',
            name: 'OrderDetail',
            tabKey: 'OrderCreateTab',
            title: '新增订单',
            hidden: true,
            keepAlive: true,
            cacheKey: 'OrderOperatePage',
            path: '/orders/create',
            component: 'views/pages/OrderOperatePage.vue',
          },
          {
            id: 'menu-order-edit',
            type: 'menu',
            name: 'OrderEditRoute',
            tabKey: 'OrderRecordTab',
            title: '编辑订单',
            hidden: true,
            keepAlive: true,
            cacheKey: 'OrderOperatePage',
            path: '/orders/edit/:id',
            component: 'views/pages/OrderOperatePage.vue',
          },
          {
            id: 'menu-order-detail',
            type: 'menu',
            name: 'OrderDetailRoute',
            tabKey: 'OrderRecordTab',
            title: '订单详情',
            hidden: true,
            keepAlive: true,
            cacheKey: 'OrderOperatePage',
            path: '/orders/detail/:id',
            component: 'views/pages/OrderOperatePage.vue',
          },
          {
            id: 'button-order-view',
            type: 'button',
            name: 'OrderViewButton',
            title: '查看订单',
            path: '/orders:view',
          },
          {
            id: 'button-order-audit',
            type: 'button',
            name: 'OrderAuditButton',
            title: '审核订单',
            path: '/orders:audit',
          },
        ],
      },
      {
        id: 'menu-form-demo',
        type: 'menu',
        name: 'FormDemoPage',
        title: '客户表单',
        path: '/form-demo',
        keepAlive: true,
        component: 'views/pages/FormDemoPage.vue',
      },
    ],
  },
  {
    id: 'catalog-system',
    type: 'directory',
    name: 'SystemCatalog',
    title: '系统配置',
    path: '/system',
    children: [
      {
        id: 'menu-settings',
        type: 'menu',
        name: 'SettingsPage',
        title: '系统设置',
        path: '/settings',
        component: 'views/pages/SettingsPage.vue',
      },
    ],
  },
]

export function fetchPermissionTree() {
  return new Promise<PermissionNode[]>((resolve) => {
    window.setTimeout(() => {
      resolve(permissionTree)
    }, 700)
  })
}
