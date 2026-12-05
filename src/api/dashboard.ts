import request from '@/utils/http'

/**
 * 首页唯品会看板 API
 *
 * 按款号前缀分仓配置聚合唯品会销售数据，主仓合并「主仓」「主仓（线下款）」。
 */

export interface CompassDashboardTrendPoint {
  statDate: string
  salesQty: number
  salesAmount: number
  exposureUv: number
  detailUv: number
}

export interface CompassDashboardWarehouse {
  name: string
  warehouseNames: string[]
  salesQty: number
  salesAmount: number
  exposureUv: number
  detailUv: number
  favoriteCount: number
  cartUv: number
  activeStyles: number
  activeMsns: number
  clickRate: number
  salesAmountChange: number | null
  salesQtyChange: number | null
  salesAmountShare: number
  trend: CompassDashboardTrendPoint[]
}

export interface CompassDashboardBreakdownItem {
  name: string
  salesQty: number
  salesAmount: number
  avgPrice: number
  salesQtyShare: number
  salesAmountShare: number
}

export interface CompassDashboardOverview {
  statDate: string | null
  prevDate: string | null
  importedAt: string | null
  days: number
  main: CompassDashboardWarehouse | null
  branches: CompassDashboardWarehouse[]
  total: CompassDashboardWarehouse | null
  mainCategories: CompassDashboardBreakdownItem[]
  mainPriceBands: CompassDashboardBreakdownItem[]
}

export function fetchCompassDashboard(days = 14) {
  return request.get<CompassDashboardOverview>({
    url: '/api/compass/dashboard/overview',
    params: { days },
    showErrorMessage: false
  })
}
