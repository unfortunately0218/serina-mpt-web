import request from '@/utils/http'

/**
 * 后台用户管理接口
 * 对接 /api/user/**
 */

/** 分页查询用户 */
export function fetchUserPage(params: Api.SystemManage.UserPageParams) {
  return request.get<Api.SystemManage.UserPageResult>({
    url: '/api/user/page',
    params
  })
}

/** 用户详情 */
export function fetchUserDetail(id: number) {
  return request.get<Api.SystemManage.UserDetail>({
    url: `/api/user/${id}`
  })
}

/** 新增用户，返回新 id */
export function createUser(data: Api.SystemManage.UserCreateBody) {
  return request.post<number>({
    url: '/api/user',
    data,
    showSuccessMessage: true
  })
}

/** 编辑用户（不含用户名/密码/角色） */
export function updateUser(id: number, data: Api.SystemManage.UserUpdateBody) {
  return request.put<boolean>({
    url: `/api/user/${id}`,
    data,
    showSuccessMessage: true
  })
}

/**
 * 重置密码
 * 后端为 @RequestParam query 参数；统一请求封装会把 PUT 的 params 自动转为 body，
 * 因此这里直接把 query 拼到 url 上，签名时也会带上该 query。
 */
export function resetUserPassword(id: number, password: string) {
  return request.put<boolean>({
    url: `/api/user/${id}/reset-password?password=${encodeURIComponent(password)}`,
    showSuccessMessage: true
  })
}

/** 启用/停用（enabled: 1 启用 / 0 停用） */
export function updateUserStatus(id: number, enabled: number) {
  return request.put<boolean>({
    url: `/api/user/${id}/status?enabled=${enabled}`
  })
}

/** 分配角色 */
export function assignUserRoles(id: number, roleIds: number[]) {
  return request.put<boolean>({
    url: `/api/user/${id}/roles`,
    data: { roleIds },
    showSuccessMessage: true
  })
}

/** 删除用户 */
export function deleteUser(id: number) {
  return request.del<boolean>({
    url: `/api/user/${id}`,
    showSuccessMessage: true
  })
}

/** 可绑定的聚水潭店铺选项（含唯品会 / 爱库存平台口径） */
export interface JstShopOption {
  shopKey: string
  platformSite: string
  shopCode: string
  shopName: string
  defaultName: string
  label: string
  kind: 'vip' | 'aikucun' | 'jst' | string
}

/** 用户已绑定的店铺 */
export interface UserJstShop {
  id: number
  userId: number
  shopKey: string
  platformSite: string
  shopCode: string
  shopName: string
  displayName: string
  sortOrder: number
}

/** 用户店铺绑定：多个店铺共用用户级名称 */
export interface UserJstShopBinding {
  name: string
  shops: UserJstShop[]
}

export interface UserJstShopSaveItem {
  shopKey: string
}

export interface UserJstShopsSaveBody {
  name: string
  shops: UserJstShopSaveItem[]
}

export function fetchJstShopOptions() {
  return request.get<JstShopOption[]>({
    url: '/api/user/jst-shops/options'
  })
}

export function fetchUserJstShops(id: number) {
  return request.get<UserJstShopBinding>({
    url: `/api/user/${id}/jst-shops`
  })
}

export function saveUserJstShops(id: number, data: UserJstShopsSaveBody) {
  return request.put<boolean>({
    url: `/api/user/${id}/jst-shops`,
    data,
    showSuccessMessage: true
  })
}
