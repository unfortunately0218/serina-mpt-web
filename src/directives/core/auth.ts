/**
 * v-auth 权限指令
 *
 * 按权限码（sys_permission.code）控制 DOM 元素显示：无权限时从 DOM 移除。
 *
 * ```vue
 * <el-button v-auth="'product:list:create'">新增</el-button>
 * <el-button v-auth="['order:list:ship', 'order:list:close']">操作</el-button>
 * ```
 *
 * @module directives/auth
 */

import { App, Directive, DirectiveBinding } from 'vue'
import { useUserStore } from '@/store/modules/user'

export type AuthDirective = Directive<HTMLElement, string | string[]>

function hasAuth(value: string | string[]): boolean {
  const info = useUserStore().info
  if ((info.roles ?? []).includes('ROLE_ADMIN')) return true
  const owned = new Set(info.permissions ?? [])
  const codes = Array.isArray(value) ? value : [value]
  return codes.some((code) => owned.has(code))
}

function checkAuthPermission(el: HTMLElement, binding: DirectiveBinding<string | string[]>): void {
  if (!binding.value || hasAuth(binding.value)) return
  el.parentNode?.removeChild(el)
}

const authDirective: AuthDirective = {
  mounted: checkAuthPermission,
  updated: checkAuthPermission
}

export function setupAuthDirective(app: App): void {
  app.directive('auth', authDirective)
}