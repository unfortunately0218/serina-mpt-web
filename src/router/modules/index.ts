import { AppRouteRecord } from '@/types/router'
import { dashboardRoutes } from './dashboard'
import { productRoutes } from './product'
import { orderRoutes } from './order'
import { aikucunSalesRoutes } from './aikucun-sales'
import { compassRoutes } from './compass'
import { offlineReconRoutes } from './offline-recon'
import { inventoryRoutes } from './inventory'
import { monitorRoutes } from './monitor'
import { ecommerceRoutes } from './ecommerce'
import { automationRoutes } from './automation'
import { systemRoutes, userCenterRoutes } from './system'

/**
 * 导出所有模块化路由
 */
export const routeModules: AppRouteRecord[] = [
  dashboardRoutes,
  productRoutes,
  orderRoutes,
  aikucunSalesRoutes,
  compassRoutes,
  offlineReconRoutes,
  inventoryRoutes,
  monitorRoutes,
  ecommerceRoutes,
  automationRoutes,
  systemRoutes,
  userCenterRoutes
]
