/** 拼多多日销数据 全部维度与编辑分组（label 为 page 语言包中的指标键） */
export interface MetricDef {
  key: string
  label: string
  kind: 'int' | 'amount' | 'decimal' | 'percent' | 'score'
}

export interface MetricGroup {
  key: string
  label: string
  metrics: MetricDef[]
}

export const PDD_METRICS: MetricDef[] = [
  { key: 'netVisitors', label: 'm_net_visitors', kind: 'int' },
  { key: 'salesAmount', label: 'm_sales_amount', kind: 'amount' },
  { key: 'orderCount', label: 'm_order_count', kind: 'int' },
  { key: 'buyerCount', label: 'm_buyer_count', kind: 'int' },
  { key: 'visitors', label: 'm_visitors', kind: 'int' },
  { key: 'favoriteCount', label: 'm_favorite_count', kind: 'int' },
  { key: 'favoriteRate', label: 'm_favorite_rate', kind: 'percent' },
  { key: 'uvValue', label: 'm_uv_value', kind: 'decimal' },
  { key: 'supplementAmount', label: 'm_supplement_amount', kind: 'amount' },
  { key: 'refundAmount', label: 'm_refund_amount', kind: 'amount' },
  { key: 'avgOrderValue', label: 'm_avg_order_value', kind: 'decimal' },
  { key: 'totalCost', label: 'm_total_cost', kind: 'amount' },
  { key: 'totalDeal', label: 'm_total_deal', kind: 'amount' },
  { key: 'dealRatio', label: 'm_deal_ratio', kind: 'percent' },
  { key: 'outputRatio', label: 'm_output_ratio', kind: 'decimal' },
  { key: 'payConversionRate', label: 'm_pay_conversion_rate', kind: 'percent' },
  { key: 'dealConversionRate', label: 'm_deal_conversion_rate', kind: 'percent' },
  { key: 'netIncome', label: 'm_net_income', kind: 'amount' },
  { key: 'refundRate', label: 'm_refund_rate', kind: 'percent' },
  { key: 'refundOrders', label: 'm_refund_orders', kind: 'int' },
  { key: 'roughShipOrders', label: 'm_rough_ship_orders', kind: 'int' },
  { key: 'supplementQty', label: 'm_supplement_qty', kind: 'int' },
  { key: 'salesQty', label: 'm_sales_qty', kind: 'int' },
  { key: 'conversionRate', label: 'm_conversion_rate', kind: 'percent' }
]

export const PDD_METRICS_GROUPS: MetricGroup[] = [
  {
    key: 'gCore',
    label: 'g_core',
    metrics: [
      { key: 'netVisitors', label: 'm_net_visitors', kind: 'int' },
      { key: 'visitors', label: 'm_visitors', kind: 'int' },
      { key: 'favoriteCount', label: 'm_favorite_count', kind: 'int' },
      { key: 'favoriteRate', label: 'm_favorite_rate', kind: 'percent' }
    ]
  },
  {
    key: 'gSales',
    label: 'g_sales',
    metrics: [
      { key: 'salesAmount', label: 'm_sales_amount', kind: 'amount' },
      { key: 'orderCount', label: 'm_order_count', kind: 'int' },
      { key: 'buyerCount', label: 'm_buyer_count', kind: 'int' },
      { key: 'avgOrderValue', label: 'm_avg_order_value', kind: 'decimal' },
      { key: 'uvValue', label: 'm_uv_value', kind: 'decimal' }
    ]
  },
  {
    key: 'gConv',
    label: 'g_conv',
    metrics: [
      { key: 'payConversionRate', label: 'm_pay_conversion_rate', kind: 'percent' },
      { key: 'dealConversionRate', label: 'm_deal_conversion_rate', kind: 'percent' },
      { key: 'conversionRate', label: 'm_conversion_rate', kind: 'percent' },
      { key: 'dealRatio', label: 'm_deal_ratio', kind: 'percent' },
      { key: 'outputRatio', label: 'm_output_ratio', kind: 'decimal' }
    ]
  },
  {
    key: 'gCost',
    label: 'g_cost',
    metrics: [
      { key: 'totalCost', label: 'm_total_cost', kind: 'amount' },
      { key: 'totalDeal', label: 'm_total_deal', kind: 'amount' },
      { key: 'supplementAmount', label: 'm_supplement_amount', kind: 'amount' }
    ]
  },
  {
    key: 'gRefund',
    label: 'g_refund',
    metrics: [
      { key: 'refundAmount', label: 'm_refund_amount', kind: 'amount' },
      { key: 'netIncome', label: 'm_net_income', kind: 'amount' },
      { key: 'refundRate', label: 'm_refund_rate', kind: 'percent' },
      { key: 'refundOrders', label: 'm_refund_orders', kind: 'int' },
      { key: 'roughShipOrders', label: 'm_rough_ship_orders', kind: 'int' },
      { key: 'supplementQty', label: 'm_supplement_qty', kind: 'int' },
      { key: 'salesQty', label: 'm_sales_qty', kind: 'int' }
    ]
  }
]
