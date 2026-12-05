/**
 * 菜单状态管理模块
 *
 * 提供菜单数据和动态路由的状态管理
 *
 * ## 主要功能
 *
 * - 菜单列表存储和管理
 * - 首页路径配置
 * - 动态路由注册和移除
 * - 路由移除函数管理
 * - 菜单宽度配置
 *
 * ## 使用场景
 *
 * - 动态菜单加载和渲染
 * - 路由权限控制
 * - 首页路径动态设置
 * - 登出时清理动态路由
 *
 * ## 工作流程
 *
 * 1. 获取菜单数据（前端/后端模式）
 * 2. 设置菜单列表和首页路径
 * 3. 注册动态路由并保存移除函数
 * 4. 登出时调用移除函数清理路由
 *
 * @module store/modules/menu
 * @author Art Design Pro Team
 */
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { AppRouteRecord } from '@/types/router'
import { getFirstMenuPath } from '@/utils'
import { HOME_PAGE_PATH } from '@/router'

/**
 * 菜单状态管理
 * 管理应用的菜单列表、首页路径、菜单宽度和动态路由移除函数
 */
export const useMenuStore = defineStore('menuStore', () => {
  /** 首页路径 */
  const homePath = ref(HOME_PAGE_PATH)
  /** 菜单列表（已按个人隐藏设置过滤，用于侧边栏和工作台） */
  const menuList = ref<AppRouteRecord[]>([])
  /** 完整菜单列表（路由注册与权限校验使用） */
  const allMenuList = ref<AppRouteRecord[]>([])
  /** 菜单宽度 */
  const menuWidth = ref('')
  /** 存储路由移除函数的数组 */
  const removeRouteFns = ref<(() => void)[]>([])

  const normalizePath = (path: string): string => {
    const trimmed = (path || '').trim()
    if (!trimmed) return ''
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed
    const withLeading = trimmed.startsWith('/') ? trimmed : `/${trimmed}`
    return withLeading.length > 1 ? withLeading.replace(/\/$/, '') : withLeading
  }

  /** 按当前账号的隐藏路径过滤菜单；隐藏父级时整棵子树一并隐藏 */
  const filterByHiddenPaths = (
    list: AppRouteRecord[],
    hiddenPaths: string[]
  ): AppRouteRecord[] => {
    const hidden = new Set(hiddenPaths.map((path) => normalizePath(path)).filter(Boolean))
    const walk = (items: AppRouteRecord[]): AppRouteRecord[] =>
      items.flatMap((item) => {
        if (hidden.has(normalizePath(item.path || ''))) return []
        if (!item.children?.length) return [item]
        const children = walk(item.children)
        if (!children.length) return []
        return [{ ...item, children }]
      })
    return walk(list)
  }

  const containsMenuPath = (list: AppRouteRecord[], path: string): boolean =>
    list.some(
      (item) =>
        normalizePath(item.path || '') === normalizePath(path) ||
        (item.children?.length ? containsMenuPath(item.children, path) : false)
    )

  const pickHomePath = (visibleMenus: AppRouteRecord[]): string => {
    if (containsMenuPath(visibleMenus, HOME_PAGE_PATH)) return HOME_PAGE_PATH
    return getFirstMenuPath(visibleMenus) || HOME_PAGE_PATH
  }

  /**
   * 设置菜单列表
   * @param list 完整菜单路由记录
   * @param hiddenPaths 当前账号隐藏的菜单路径
   */
  const setMenuList = (list: AppRouteRecord[], hiddenPaths: string[] = []) => {
    allMenuList.value = list
    menuList.value = filterByHiddenPaths(list, hiddenPaths)
    setHomePath(pickHomePath(menuList.value))
  }

  /** 个人菜单显示设置变更后，立即按完整菜单重新计算可见菜单 */
  const applyHiddenMenuPaths = (hiddenPaths: string[]) => {
    menuList.value = filterByHiddenPaths(allMenuList.value, hiddenPaths)
    setHomePath(pickHomePath(menuList.value))
  }

  /**
   * 获取首页路径
   * @returns 首页路径字符串
   */
  const getHomePath = () => homePath.value

  /**
   * 设置主页路径
   * @param path 主页路径
   */
  const setHomePath = (path: string) => {
    homePath.value = path
  }

  /**
   * 添加路由移除函数
   * @param fns 要添加的路由移除函数数组
   */
  const addRemoveRouteFns = (fns: (() => void)[]) => {
    removeRouteFns.value.push(...fns)
  }

  /**
   * 移除所有动态路由
   * 执行所有存储的路由移除函数并清空数组
   */
  const removeAllDynamicRoutes = () => {
    removeRouteFns.value.forEach((fn) => fn())
    removeRouteFns.value = []
  }

  /**
   * 清空路由移除函数数组
   */
  const clearRemoveRouteFns = () => {
    removeRouteFns.value = []
  }

  return {
    menuList,
    allMenuList,
    menuWidth,
    removeRouteFns,
    setMenuList,
    applyHiddenMenuPaths,
    getHomePath,
    setHomePath,
    addRemoveRouteFns,
    removeAllDynamicRoutes,
    clearRemoveRouteFns
  }
})
