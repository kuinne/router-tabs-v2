import { computed, reactive, readonly } from 'vue'
import type {
  RouteLocationNormalizedLoaded,
  RouteRecordRaw,
  Router,
} from 'vue-router'
import { fetchPermissionTree } from './mock'
import type { PermissionNode, SidebarMenuNode } from './types'

const viewModules = import.meta.glob('../../views/**/*.vue')

interface PermissionRuntimeState {
  initialized: boolean
  tree: PermissionNode[]
  sidebarMenus: SidebarMenuNode[]
}

export interface BreadcrumbItem {
  title: string
  path?: string
}

const state = reactive<PermissionRuntimeState>({
  initialized: false,
  tree: [],
  sidebarMenus: [],
})

function toChildPath(path: string) {
  return path.replace(/^\//, '')
}

function resolveViewComponent(componentPath?: string) {
  if (!componentPath) {
    return undefined
  }

  const normalizedPath = `../../${componentPath}`
  const loader = viewModules[normalizedPath]
  if (!loader) {
    throw new Error(`Unknown route component: ${componentPath}`)
  }

  return loader
}

function buildSidebarMenus(nodes: PermissionNode[]): SidebarMenuNode[] {
  return nodes.reduce<SidebarMenuNode[]>((menus, node) => {
    if (node.type === 'button' || node.hidden) {
      return menus
    }

    const children = node.children ? buildSidebarMenus(node.children) : undefined
    if (node.type === 'directory' && !children?.length) {
      return menus
    }

    menus.push({
      id: node.id,
      title: node.title,
      path: node.path,
      type: node.type,
      children: children?.length ? children : undefined,
    })
    return menus
  }, [])
}

function buildRouteRecords(
  nodes: PermissionNode[],
  parentMenuPath?: string,
) {
  return nodes.reduce<RouteRecordRaw[]>((routes, node) => {
    if (node.type === 'button') {
      return routes
    }

    const nextParentMenuPath =
      node.type === 'menu' && !node.hidden ? node.path : parentMenuPath

    if (node.type === 'menu') {
      const component = resolveViewComponent(node.component)
      if (!component) {
        throw new Error(`Menu route requires component: ${node.path}`)
      }

      routes.push({
        path: toChildPath(node.path),
        name: node.name,
        component,
        meta: {
          activeMenu: node.hidden ? parentMenuPath : undefined,
          affix: node.affix,
          cacheKey: node.cacheKey ?? node.name,
          hidden: node.hidden,
          keepAlive: node.keepAlive,
          permissionId: node.id,
          tabKey: node.tabKey ?? node.name,
          title: node.title,
        },
      })
    }

    if (node.children?.length) {
      routes.push(...buildRouteRecords(node.children, nextParentMenuPath))
    }

    return routes
  }, [])
}

function findNodeTrailByPath(
  nodes: PermissionNode[],
  path: string,
  trail: PermissionNode[] = [],
): PermissionNode[] | null {
  for (const node of nodes) {
    const nextTrail = [...trail, node]
    if (node.path === path) {
      return nextTrail
    }
    if (node.children?.length) {
      const childTrail = findNodeTrailByPath(node.children, path, nextTrail)
      if (childTrail) {
        return childTrail
      }
    }
  }

  return null
}

export async function initializePermissionRoutes(router: Router) {
  if (state.initialized) {
    return
  }

  const tree = await fetchPermissionTree()
  const routes = buildRouteRecords(tree)
  for (const route of routes) {
    if (!route.name || router.hasRoute(route.name)) {
      continue
    }
    router.addRoute('workspace-root', route)
  }

  state.tree = tree
  state.sidebarMenus = buildSidebarMenus(tree)
  state.initialized = true
}

export function isPermissionRoutesInitialized() {
  return state.initialized
}

export function resolveBreadcrumbs(route: RouteLocationNormalizedLoaded) {
  const activeMenuPath =
    typeof route.meta.activeMenu === 'string' ? route.meta.activeMenu : route.path
  const activeTrail = findNodeTrailByPath(state.tree, activeMenuPath) ?? []
  const breadcrumbItems: BreadcrumbItem[] = activeTrail
    .filter((node) => node.type !== 'button')
    .map((node) => ({
      path: node.type === 'menu' && !node.hidden ? node.path : undefined,
      title: node.title,
    }))

  if (route.path !== activeMenuPath) {
    breadcrumbItems.push({
      title: String(route.meta.title ?? route.name ?? route.path),
    })
  }

  return breadcrumbItems
}

export function usePermissionMenus() {
  return {
    permissionTree: readonly(computed(() => state.tree)),
    sidebarMenus: readonly(computed(() => state.sidebarMenus)),
  }
}
