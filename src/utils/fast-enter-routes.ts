/**
 * 快速入口可选路由
 *
 * 从静态路由模块中提取可跳转的页面路由（排除布局容器和带动态参数的详情页），
 * 供系统配置里选择快速入口的跳转目标。
 */
import { routeModules } from '@/router/modules'
import { formatMenuTitle } from '@/utils/router'
import type { AppRouteRecord } from '@/types/router'

export interface FastEnterRouteOption {
  /** 路由名称（router.push({ name }) 使用） */
  name: string
  /** 完整路径，仅用于展示 */
  path: string
  /** 页面标题 */
  title: string
  /** 一级菜单名称，用于分组展示 */
  group: string
}

function joinPath(parent: string, child: string): string {
  if (child.startsWith('/')) return child
  return `${parent.replace(/\/$/, '')}/${child}`.replace(/\/+/g, '/')
}

export function getFastEnterRouteOptions(): FastEnterRouteOption[] {
  const options: FastEnterRouteOption[] = []

  const walk = (route: AppRouteRecord, parentPath: string, group?: string) => {
    const fullPath = joinPath(parentPath, route.path)
    const title = route.meta?.title ? formatMenuTitle(String(route.meta.title)) : ''
    const currentGroup = group || title

    // 布局容器（/index/index）和带 :id 的详情页不适合作为固定入口
    const isLayout = route.component === '/index/index'
    if (route.name && route.component && !isLayout && !fullPath.includes(':')) {
      options.push({
        name: String(route.name),
        path: fullPath,
        title: title || String(route.name),
        group: currentGroup
      })
    }

    route.children?.forEach((child) => walk(child, fullPath, currentGroup))
  }

  routeModules.forEach((route) => walk(route, ''))
  return options
}
