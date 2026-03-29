# Router Tabs Demo

一个基于 `Vue 3 + vue-router 4 + Element Plus` 的中台路由页签演示项目。当前实现重点是：

- 动态菜单权限树驱动路由和左侧菜单
- 路由页签的开、关、切、拖拽、右键操作
- `KeepAlive` 适配
- 持久化恢复
- 关闭前守卫
- 列表页激活即刷新、筛选状态保留的中台常见链路

## 启动

```bash
pnpm install
pnpm dev
```

构建验证：

```bash
pnpm build
```

## 当前结构

```text
src/
  app/
    auth/                 # mock token
    permission/           # 权限树 mock + 动态路由初始化
  router-tabs/
    core/                 # 内核状态与动作
    plugins/              # rule / persist / cache / event / guard
    composables/          # useRouterTabs / useBeforeCloseGuard / useSetTabTitle
    ui/                   # RouterTabsBar
  views/
    WorkspaceLayout.vue   # 中台布局
    pages/                # demo 页面
```

## 核心能力

### 动态菜单与路由

- 菜单数据来自 mock 接口，使用 `setTimeout` 模拟异步获取。
- 菜单节点类型支持：
  - `directory`
  - `menu`
  - `button`
- `directory` 只参与菜单分组，不生成路由。
- `menu` 生成动态路由。
- `button` 不生成路由，预留权限点扩展。
- `hidden: true` 的菜单不显示在左侧菜单里，但仍可通过路由访问。

相关实现：

- [src/app/permission/mock.ts](/Users/kuinne/Desktop/ugreen/router-tabs/src/app/permission/mock.ts)
- [src/app/permission/runtime.ts](/Users/kuinne/Desktop/ugreen/router-tabs/src/app/permission/runtime.ts)
- [src/router/index.ts](/Users/kuinne/Desktop/ugreen/router-tabs/src/router/index.ts)

### 路由页签

统一消费入口：

```ts
const tabs = useRouterTabs()
```

当前可直接使用：

- `tabs.state.tabs`
- `tabs.state.activeTabId`
- `tabs.currentTab`
- `tabs.actions.open`
- `tabs.actions.switchTo`
- `tabs.actions.close`
- `tabs.actions.closeLeft`
- `tabs.actions.closeRight`
- `tabs.actions.closeOthers`
- `tabs.actions.closeAll`
- `tabs.actions.closeCurrent`
- `tabs.actions.refresh`
- `tabs.actions.refreshCurrent`
- `tabs.actions.reorder`
- `tabs.actions.clearStoredState`
- `tabs.keepAlive.include`
- `tabs.keepAlive.max`
- `tabs.keepAlive.renderKey`

相关实现：

- [src/router-tabs/composables/use-router-tabs.ts](/Users/kuinne/Desktop/ugreen/router-tabs/src/router-tabs/composables/use-router-tabs.ts)
- [src/router-tabs/ui/RouterTabsBar.vue](/Users/kuinne/Desktop/ugreen/router-tabs/src/router-tabs/ui/RouterTabsBar.vue)

### 关闭前守卫

页面里直接注册：

```ts
useBeforeCloseGuard((_tab, next) => {
  if (!isDirty.value) {
    next()
    return
  }

  ElMessageBox.confirm('当前内容尚未提交，确认离开当前页面吗？')
    .then(() => next())
    .catch(() => next(false))
})
```

约束：

- 守卫只负责“是否允许关闭”
- 脏状态由业务页面自己维护
- `next()` 继续关闭
- `next(false)` 取消关闭

### 动态标题

页面里直接设置：

```ts
useSetTabTitle(computed(() => `订单 ${orderId.value}`))
```

该 hook 已处理 `keep-alive` 场景下的标题串写问题，只会更新当前组件所绑定的页签。

## 当前约束

这是目前这套实现最重要的约束，后续扩展都应基于它们。

### 1. `route.name` 必须全局唯一

这是 `vue-router` 的要求，不能把两个不同路由注册成同一个 `name`。

因此：

- 路由层的唯一标识用 `route.name`
- 页签层的唯一标识不要直接复用有冲突风险的路由名

### 2. 页签唯一策略当前走 `meta.tabKey`

项目当前配置：

```ts
createRulePlugin({
  uniqueBy: 'tabKey',
})
```

也就是说：

- `route.name` 负责路由唯一
- `route.meta.tabKey` 负责页签唯一

这样可以实现：

- 新增一个页签
- 同一业务的详情/编辑共用一个页签
- 路由层仍然保持唯一，不和 `vue-router` 冲突

### 3. 参与缓存的页面必须有稳定组件名

当前 `KeepAlive` 仍然基于组件名工作，因此参与缓存的页面需要显式声明组件名，并与配置保持一致。

推荐约束：

- `component.name`
- `menu.name`
- `meta.cacheKey`

三者尽量保持一致或至少可映射。

当前页面都是显式通过 `defineOptions({ name })` 声明组件名。

### 4. `cacheKey` 和 `tabKey` 不是一回事

- `tabKey`
  控制页签是否复用

- `cacheKey`
  控制 `KeepAlive` 如何命中缓存

不要把两者混用。

### 5. 当前缓存模型是组件级缓存，不是 tab 实例级缓存

当前基于原生 `KeepAlive`，所以它适合：

- 列表页缓存
- 表单页缓存
- 页面切走再回来保留本地状态

但它不适合：

- 同组件多 tab 的精细实例级缓存控制
- 精确删除某个 tab 对应的组件缓存实例

这点目前是明确边界，不是 bug。

## 业务推荐模式

### 列表页

推荐：

- 开启 `keepAlive`
- 在 `onActivated` 里直接刷新列表数据
- 筛选条件、分页、滚动状态由 `keep-alive` 保留

这是当前 demo 采用的方式，见：

- [src/views/pages/OrdersPage.vue](/Users/kuinne/Desktop/ugreen/router-tabs/src/views/pages/OrdersPage.vue)

### 新增 / 编辑 / 详情

推荐：

- 新增单独一个业务页签
- 同一条数据的详情/编辑共用一个业务页签

当前 demo 已按这个模式实现：

- `/orders/create` -> `OrderCreateTab`
- `/orders/detail/:id` -> `OrderRecordTab`
- `/orders/edit/:id` -> `OrderRecordTab`

配置在：

- [src/app/permission/mock.ts](/Users/kuinne/Desktop/ugreen/router-tabs/src/app/permission/mock.ts)

### 提交后回列表

当前 demo 采用的是更常见、更朴素的中台方式：

- 提交成功后关闭当前页签
- 列表页在 `onActivated` 中刷新数据
- 筛选条件不丢

而不是使用 event bus / signal bus 做页面刷新通知。

## 不建议的做法

- 不要依赖 `route.path` 作为“路由模式串”。`route.path` 是当前实际路径，不是 `/orders/:id` 这种 record path。
- 不要让多个路由共用同一个 `route.name`。
- 不要把 `updatedAt` 当作视图重建依据。当前视图重建使用的是 `refreshedAt`。
- 不要把 `clearStoredState()` 理解成清除 `KeepAlive` 缓存。它只清理持久化存储。

## 当前已实现但仍有边界的能力

- 拖拽排序
- 右键菜单
- 自动滚动激活页签到可视区
- 面包屑
- 动态标题
- 动态路由与隐藏菜单

这些都已经可用，但如果要继续演进成独立库，还缺：

- 右键菜单扩展点
- 更强的守卫体系
- 更强的缓存模型
- 更完整的文档和示例

## 相关入口

- 设计稿与初始方案：[feature.md](/Users/kuinne/Desktop/ugreen/router-tabs/feature.md)
- 动态路由入口：[src/router/index.ts](/Users/kuinne/Desktop/ugreen/router-tabs/src/router/index.ts)
- 插件安装入口：[src/main.ts](/Users/kuinne/Desktop/ugreen/router-tabs/src/main.ts)
- Router Tabs 导出入口：[src/router-tabs/index.ts](/Users/kuinne/Desktop/ugreen/router-tabs/src/router-tabs/index.ts)
