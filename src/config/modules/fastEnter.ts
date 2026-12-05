/**
 * 快速入口配置
 * 包含：应用列表、快速链接等配置
 */
import { WEB_LINKS } from '@/utils/constants'
import type { FastEnterConfig } from '@/types/config'

const fastEnterConfig: FastEnterConfig = {
  // 显示条件（屏幕宽度）
  minWidth: 1200,
  // 应用列表
  applications: [
    {
      name: '工作台',
      description: '系统概览与数据统计',
      icon: 'ri:dashboard-3-line',
      iconColor: '#377dff',
      enabled: true,
      order: 1,
      routeName: 'Console'
    },
    {
      name: '商品列表',
      description: '管理商品新增/修改/删除等',
      icon: 'ri:shopping-bag-2-line',
      iconColor: '#377dff',
      enabled: true,
      order: 1,
      routeName: 'ProductList'
    },
    {
      name: '款式批量监控',
      description: '针对款式进行批量监控',
      icon: 'ri:bar-chart-2-line',
      iconColor: '#f10180',
      enabled: true,
      order: 1,
      routeName: 'CompassStyleMonitor'
    },
    {
      name: '销售数据总览',
      description: '洞悉近期销售数据变化',
      icon: 'ri:line-chart-line',
      iconColor: '#f10180',
      enabled: true,
      order: 1,
      routeName: 'CompassAnalysisOverview'
    },
    {
      name: '销售品类分析',
      description: '三级品类销售分析',
      icon: 'ri:line-chart-line',
      iconColor: '#f10180',
      enabled: true,
      order: 1,
      routeName: 'CompassAnalysisCategory'
    },
    {
      name: '在线款数分析',
      description: '各仓在线款数和新品数分析',
      icon: 'ri:rss-line',
      iconColor: '#f10180',
      enabled: true,
      order: 1,
      routeName: 'CompassAnalysisWarehouseOnline'
    },
    {
      name: 'API文档',
      description: '使用指南与开发文档',
      icon: 'ri:bill-line',
      iconColor: '#ffb100',
      enabled: true,
      order: 5,
      link: WEB_LINKS.DOCS
    }
  ],
  // 快速链接
  quickLinks: [
    {
      name: '个人中心',
      icon: 'ri:user-3-line',
      iconColor: '#377dff',
      enabled: true,
      order: 5,
      routeName: 'UserCenter'
    }
  ]
}

export default Object.freeze(fastEnterConfig)
