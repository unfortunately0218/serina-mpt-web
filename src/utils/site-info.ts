/**
 * 站点标题（后端可在「系统配置 - 网站设置」中修改）
 *
 * 单独放在工具模块，供路由守卫、登录页、侧边栏等读取，避免与 store 形成循环依赖。
 */
import { ref } from 'vue'
import AppConfig from '@/config'

export const siteTitle = ref(AppConfig.systemInfo.name)
