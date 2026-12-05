/**
 * 功能级权限判断
 *
 * 权限码来自 /api/profile/info 的 permissions（sys_permission.code）。
 * 管理员角色额外放行，避免新增权限码落后于种子数据时管理员被误拦截。
 */
import { storeToRefs } from 'pinia'
import { useUserStore } from '@/store/modules/user'

export const usePermission = () => {
  const userStore = useUserStore()
  const { info } = storeToRefs(userStore)

  const isAdmin = (): boolean => (info.value?.roles ?? []).includes('ROLE_ADMIN')

  const hasPermission = (code?: string | null): boolean => {
    if (!code) return true
    if (isAdmin()) return true
    return (info.value?.permissions ?? []).includes(code)
  }

  const hasAnyPermission = (codes: string[]): boolean => {
    if (!codes.length) return true
    if (isAdmin()) return true
    const owned = new Set(info.value?.permissions ?? [])
    return codes.some((code) => owned.has(code))
  }

  return { hasPermission, hasAnyPermission }
}