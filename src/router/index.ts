import { createRouter, createWebHistory } from 'vue-router'
import { getAccessToken } from '../app/auth/token'
import {
  initializePermissionRoutes,
  isPermissionRoutesInitialized,
} from '../app/permission/runtime'
import WorkspaceLayout from '../views/WorkspaceLayout.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'workspace-root',
      component: WorkspaceLayout,
      redirect: '/dashboard',
      children: [],
    },
  ],
})

router.beforeEach(async (to) => {
  if (!getAccessToken()) {
    return true
  }

  if (!isPermissionRoutesInitialized()) {
    await initializePermissionRoutes(router)
    return to.fullPath
  }

  return true
})

export default router
