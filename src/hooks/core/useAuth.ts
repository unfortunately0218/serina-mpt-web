/**
 * useAuth - 权限验证管理
 *
 * 基于 /api/profile/info 返回的权限码（sys_permission.code）判断按钮/操作可见性。
 *
 * ```typescript
 * const { hasAuth } = useAuth()
 * <el-button v-if="hasAuth('product:list:create')">新增</el-button>
 * ```
 *
 * @module useAuth
 */

import { usePermission } from '@/hooks/core/usePermission'

export const useAuth = () => {
  const { hasPermission, hasAnyPermission } = usePermission()

  const hasAuth = (auth: string): boolean => hasPermission(auth)

  return {
    hasAuth,
    hasPermission,
    hasAnyPermission
  }
}