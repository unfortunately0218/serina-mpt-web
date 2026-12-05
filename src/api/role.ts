import request from '@/utils/http'

/**
 * 后台角色管理接口
 * 对接 /api/role/**
 */

/** 全部角色下拉（分配角色弹窗用） */
export function fetchRoleOptions() {
  return request.get<Api.SystemManage.RoleItem[]>({
    url: '/api/role/list'
  })
}

/** 分页查询角色 */
export function fetchRolePage(params: Api.SystemManage.RolePageParams) {
  return request.get<Api.SystemManage.RolePageResult>({
    url: '/api/role/page',
    params
  })
}

/** 新增角色，返回新 id */
export function createRole(data: Api.SystemManage.RoleSaveBody) {
  return request.post<number>({
    url: '/api/role',
    data,
    showSuccessMessage: true
  })
}

/** 编辑角色 */
export function updateRole(id: number, data: Api.SystemManage.RoleSaveBody) {
  return request.put<boolean>({
    url: `/api/role/${id}`,
    data,
    showSuccessMessage: true
  })
}

/** 删除角色（有关联用户时后端返回错误 msg，由 http 层原样提示） */
export function deleteRole(id: number) {
  return request.del<boolean>({
    url: `/api/role/${id}`,
    showSuccessMessage: true
  })
}

/** 权限树（全部权限，供角色分配使用） */
export function fetchPermissionTree() {
  return request.get<Api.SystemManage.PermissionTreeNode[]>({
    url: '/api/role/permissions/tree'
  })
}

/** 查询角色已分配的权限 ID 列表 */
export function fetchRolePermissionIds(roleId: number) {
  return request.get<number[]>({
    url: `/api/role/${roleId}/permissions`
  })
}

/** 更新角色权限（全量替换） */
export function updateRolePermissions(roleId: number, permissionIds: number[]) {
  return request.put<boolean>({
    url: `/api/role/${roleId}/permissions`,
    data: { permissionIds },
    showSuccessMessage: true
  })
}
