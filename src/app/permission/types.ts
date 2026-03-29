export type PermissionNodeType = 'directory' | 'menu' | 'button'

export interface PermissionNode {
  id: string
  type: PermissionNodeType
  name: string
  tabKey?: string
  title: string
  path: string
  hidden?: boolean
  affix?: boolean
  cacheKey?: string
  keepAlive?: boolean
  component?: string
  children?: PermissionNode[]
}

export interface SidebarMenuNode {
  id: string
  title: string
  path: string
  type: Extract<PermissionNodeType, 'directory' | 'menu'>
  children?: ReadonlyArray<SidebarMenuNode>
}
