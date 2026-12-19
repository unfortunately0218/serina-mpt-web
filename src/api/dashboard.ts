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
  activeStyles: number
  activeMsns: number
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

export interface CompassDashboardMonthlySales {
  month: string
  salesQty: number
  salesAmount: number
}

export interface CompassDashboardPerformance {
  month: string
  actualAmount: number
  targetAmount: number | null
  completionRate: number | null
  elapsedDays: number
  daysInMonth: number
}

export interface CompassDashboardRankingItem {
  msn: string
  osn: string
  productName: string
  imageUrl: string
  categoryName: string
  salesQty: number
  salesAmount: number
  avgPrice: number
  salesAmountShare: number
  vipStatus: number | null
  vipMid: string | null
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
  monthlySales: CompassDashboardMonthlySales[]
  performance: CompassDashboardPerformance | null
  ranking7d: CompassDashboardRankingItem[]
}

export function fetchCompassDashboard(days = 14) {
  return request.get<CompassDashboardOverview>({
    url: '/api/compass/dashboard/overview',
    params: { days },
    showErrorMessage: false
  })
}
