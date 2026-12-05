/** 天猫日销数据 全部维度与编辑分组（label 为 page 语言包中的指标键） */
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

export const TMALL_METRICS: MetricDef[] = [
  { key: 'visitors', label: 'm_visitors', kind: 'int' },
  { key: 'liveVisitors', label: 'm_live_visitors', kind: 'int' },
  { key: 'shortVideoVisitors', label: 'm_short_video_visitors', kind: 'int' },
  { key: 'imageTextVisitors', label: 'm_image_text_visitors', kind: 'int' },
  { key: 'shopPageVisitors', label: 'm_shop_page_visitors', kind: 'int' },
  { key: 'app3dVisitors', label: 'm_app3d_visitors', kind: 'int' },
  { key: 'wirelessVisitors', label: 'm_wireless_visitors', kind: 'int' },
  { key: 'pcVisitors', label: 'm_pc_visitors', kind: 'int' },
  { key: 'pageViews', label: 'm_page_views', kind: 'int' },
  { key: 'wirelessPageViews', label: 'm_wireless_page_views', kind: 'int' },
  { key: 'pcPageViews', label: 'm_pc_page_views', kind: 'int' },
  { key: 'productVisitors', label: 'm_product_visitors', kind: 'int' },
  { key: 'wirelessProductVisitors', label: 'm_wireless_product_visitors', kind: 'int' },
  { key: 'pcProductVisitors', label: 'm_pc_product_visitors', kind: 'int' },
  { key: 'productPageViews', label: 'm_product_page_views', kind: 'int' },
  { key: 'wirelessProductPageViews', label: 'm_wireless_product_page_views', kind: 'int' },
  { key: 'pcProductPageViews', label: 'm_pc_product_page_views', kind: 'int' },
  { key: 'avgStayDuration', label: 'm_avg_stay_duration', kind: 'decimal' },
  { key: 'wirelessAvgStayDuration', label: 'm_wireless_avg_stay_duration', kind: 'decimal' },
  { key: 'pcAvgStayDuration', label: 'm_pc_avg_stay_duration', kind: 'decimal' },
  { key: 'bounceRate', label: 'm_bounce_rate', kind: 'percent' },
  { key: 'wirelessBounceRate', label: 'm_wireless_bounce_rate', kind: 'percent' },
  { key: 'pcBounceRate', label: 'm_pc_bounce_rate', kind: 'percent' },
  { key: 'productFavoriteBuyers', label: 'm_product_favorite_buyers', kind: 'int' },
  {
    key: 'wirelessProductFavoriteBuyers',
    label: 'm_wireless_product_favorite_buyers',
    kind: 'int'
  },
  { key: 'pcProductFavoriteBuyers', label: 'm_pc_product_favorite_buyers', kind: 'int' },
  { key: 'productFavoriteCount', label: 'm_product_favorite_count', kind: 'int' },
  {
    key: 'wirelessProductFavoriteCount',
    label: 'm_wireless_product_favorite_count',
    kind: 'int'
  },
  { key: 'pcProductFavoriteCount', label: 'm_pc_product_favorite_count', kind: 'int' },
  { key: 'addCartBuyers', label: 'm_add_cart_buyers', kind: 'int' },
  { key: 'wirelessAddCartBuyers', label: 'm_wireless_add_cart_buyers', kind: 'int' },
  { key: 'pcAddCartBuyers', label: 'm_pc_add_cart_buyers', kind: 'int' },
  { key: 'payAmount', label: 'm_pay_amount', kind: 'amount' },
  { key: 'wirelessPayAmount', label: 'm_wireless_pay_amount', kind: 'amount' },
  { key: 'pcPayAmount', label: 'm_pc_pay_amount', kind: 'amount' },
  { key: 'payBuyers', label: 'm_pay_buyers', kind: 'int' },
  { key: 'wirelessPayBuyers', label: 'm_wireless_pay_buyers', kind: 'int' },
  { key: 'pcPayBuyers', label: 'm_pc_pay_buyers', kind: 'int' },
  { key: 'paySubOrders', label: 'm_pay_sub_orders', kind: 'int' },
  { key: 'wirelessPaySubOrders', label: 'm_wireless_pay_sub_orders', kind: 'int' },
  { key: 'pcPaySubOrders', label: 'm_pc_pay_sub_orders', kind: 'int' },
  { key: 'payItems', label: 'm_pay_items', kind: 'int' },
  { key: 'wirelessPayItems', label: 'm_wireless_pay_items', kind: 'int' },
  { key: 'pcPayItems', label: 'm_pc_pay_items', kind: 'int' },
  { key: 'orderAmount', label: 'm_order_amount', kind: 'amount' },
  { key: 'wirelessOrderAmount', label: 'm_wireless_order_amount', kind: 'amount' },
  { key: 'pcOrderAmount', label: 'm_pc_order_amount', kind: 'amount' },
  { key: 'orderBuyers', label: 'm_order_buyers', kind: 'int' },
  { key: 'wirelessOrderBuyers', label: 'm_wireless_order_buyers', kind: 'int' },
  { key: 'pcOrderBuyers', label: 'm_pc_order_buyers', kind: 'int' },
  { key: 'orderItems', label: 'm_order_items', kind: 'int' },
  { key: 'wirelessOrderItems', label: 'm_wireless_order_items', kind: 'int' },
  { key: 'pcOrderItems', label: 'm_pc_order_items', kind: 'int' },
  { key: 'viewsPerVisitor', label: 'm_views_per_visitor', kind: 'decimal' },
  { key: 'wirelessViewsPerVisitor', label: 'm_wireless_views_per_visitor', kind: 'decimal' },
  { key: 'pcViewsPerVisitor', label: 'm_pc_views_per_visitor', kind: 'decimal' },
  { key: 'orderConversionRate', label: 'm_order_conversion_rate', kind: 'percent' },
  {
    key: 'wirelessOrderConversionRate',
    label: 'm_wireless_order_conversion_rate',
    kind: 'percent'
  },
  { key: 'pcOrderConversionRate', label: 'm_pc_order_conversion_rate', kind: 'percent' },
  { key: 'payConversionRate', label: 'm_pay_conversion_rate', kind: 'percent' },
  { key: 'wirelessPayConversionRate', label: 'm_wireless_pay_conversion_rate', kind: 'percent' },
  { key: 'pcPayConversionRate', label: 'm_pc_pay_conversion_rate', kind: 'percent' },
  { key: 'avgOrderValue', label: 'm_avg_order_value', kind: 'decimal' },
  { key: 'wirelessAvgOrderValue', label: 'm_wireless_avg_order_value', kind: 'decimal' },
  { key: 'pcAvgOrderValue', label: 'm_pc_avg_order_value', kind: 'decimal' },
  { key: 'uvValue', label: 'm_uv_value', kind: 'decimal' },
  { key: 'wirelessUvValue', label: 'm_wireless_uv_value', kind: 'decimal' },
  { key: 'pcUvValue', label: 'm_pc_uv_value', kind: 'decimal' },
  { key: 'oldVisitors', label: 'm_old_visitors', kind: 'int' },
  { key: 'wirelessOldVisitors', label: 'm_wireless_old_visitors', kind: 'int' },
  { key: 'pcOldVisitors', label: 'm_pc_old_visitors', kind: 'int' },
  { key: 'newVisitors', label: 'm_new_visitors', kind: 'int' },
  { key: 'wirelessNewVisitors', label: 'm_wireless_new_visitors', kind: 'int' },
  { key: 'pcNewVisitors', label: 'm_pc_new_visitors', kind: 'int' },
  { key: 'addCartItems', label: 'm_add_cart_items', kind: 'int' },
  { key: 'wirelessAddCartItems', label: 'm_wireless_add_cart_items', kind: 'int' },
  { key: 'pcAddCartItems', label: 'm_pc_add_cart_items', kind: 'int' },
  { key: 'payNewBuyers', label: 'm_pay_new_buyers', kind: 'int' },
  { key: 'payOldBuyers', label: 'm_pay_old_buyers', kind: 'int' },
  { key: 'wirelessPayOldBuyers', label: 'm_wireless_pay_old_buyers', kind: 'int' },
  { key: 'pcPayOldBuyers', label: 'm_pc_pay_old_buyers', kind: 'int' },
  { key: 'payOldBuyerAmount', label: 'm_pay_old_buyer_amount', kind: 'amount' },
  { key: 'sitePromotionCost', label: 'm_site_promotion_cost', kind: 'amount' },
  { key: 'keywordPromotionCost', label: 'm_keyword_promotion_cost', kind: 'amount' },
  { key: 'precisionCrowdCost', label: 'm_precision_crowd_cost', kind: 'amount' },
  { key: 'smartSceneCost', label: 'm_smart_scene_cost', kind: 'amount' },
  { key: 'taobaoCommission', label: 'm_taobao_commission', kind: 'amount' },
  { key: 'refundAmount', label: 'm_refund_amount', kind: 'amount' },
  { key: 'reviewCount', label: 'm_review_count', kind: 'int' },
  { key: 'imageReviewCount', label: 'm_image_review_count', kind: 'int' },
  { key: 'positiveReviewCount', label: 'm_positive_review_count', kind: 'int' },
  { key: 'negativeReviewCount', label: 'm_negative_review_count', kind: 'int' },
  {
    key: 'oldBuyerPositiveReviewCount',
    label: 'm_old_buyer_positive_review_count',
    kind: 'int'
  },
  {
    key: 'oldBuyerNegativeReviewCount',
    label: 'm_old_buyer_negative_review_count',
    kind: 'int'
  },
  { key: 'payParentOrders', label: 'm_pay_parent_orders', kind: 'int' },
  { key: 'collectedPackages', label: 'm_collected_packages', kind: 'int' },
  { key: 'shippedPackages', label: 'm_shipped_packages', kind: 'int' },
  { key: 'deliveringPackages', label: 'm_delivering_packages', kind: 'int' },
  { key: 'signedPackages', label: 'm_signed_packages', kind: 'int' },
  { key: 'avgPaySignDuration', label: 'm_avg_pay_sign_duration', kind: 'amount' },
  { key: 'descriptionScore', label: 'm_description_score', kind: 'score' },
  { key: 'logisticsScore', label: 'm_logistics_score', kind: 'score' },
  { key: 'serviceScore', label: 'm_service_score', kind: 'score' },
  { key: 'orderPayConversionRate', label: 'm_order_pay_conversion_rate', kind: 'percent' },
  {
    key: 'wirelessOrderPayConversionRate',
    label: 'm_wireless_order_pay_conversion_rate',
    kind: 'percent'
  },
  { key: 'pcOrderPayConversionRate', label: 'm_pc_order_pay_conversion_rate', kind: 'percent' },
  { key: 'payProductCount', label: 'm_pay_product_count', kind: 'int' },
  { key: 'wirelessPayProductCount', label: 'm_wireless_pay_product_count', kind: 'int' },
  { key: 'pcPayProductCount', label: 'm_pc_pay_product_count', kind: 'int' },
  { key: 'shopFollowers', label: 'm_shop_followers', kind: 'int' },
  { key: 'wirelessShopFollowers', label: 'm_wireless_shop_followers', kind: 'int' },
  { key: 'pcShopFollowers', label: 'm_pc_shop_followers', kind: 'int' },
  { key: 'memberTotal', label: 'm_member_total', kind: 'int' },
  { key: 'newMemberCount', label: 'm_new_member_count', kind: 'int' },
  { key: 'activeMemberCount', label: 'm_active_member_count', kind: 'int' },
  { key: 'memberPayAmount', label: 'm_member_pay_amount', kind: 'amount' },
  { key: 'memberPayBuyers', label: 'm_member_pay_buyers', kind: 'int' }
]

export const TMALL_METRICS_GROUPS: MetricGroup[] = [
  {
    key: 'gTraffic',
    label: 'g_traffic',
    metrics: [
      { key: 'visitors', label: 'm_visitors', kind: 'int' },
      { key: 'liveVisitors', label: 'm_live_visitors', kind: 'int' },
      { key: 'shortVideoVisitors', label: 'm_short_video_visitors', kind: 'int' },
      { key: 'imageTextVisitors', label: 'm_image_text_visitors', kind: 'int' },
      { key: 'shopPageVisitors', label: 'm_shop_page_visitors', kind: 'int' },
      { key: 'app3dVisitors', label: 'm_app3d_visitors', kind: 'int' },
      { key: 'wirelessVisitors', label: 'm_wireless_visitors', kind: 'int' },
      { key: 'pcVisitors', label: 'm_pc_visitors', kind: 'int' }
    ]
  },
  {
    key: 'gViews',
    label: 'g_views',
    metrics: [
      { key: 'pageViews', label: 'm_page_views', kind: 'int' },
      { key: 'wirelessPageViews', label: 'm_wireless_page_views', kind: 'int' },
      { key: 'pcPageViews', label: 'm_pc_page_views', kind: 'int' },
      { key: 'productVisitors', label: 'm_product_visitors', kind: 'int' },
      { key: 'wirelessProductVisitors', label: 'm_wireless_product_visitors', kind: 'int' },
      { key: 'pcProductVisitors', label: 'm_pc_product_visitors', kind: 'int' },
      { key: 'productPageViews', label: 'm_product_page_views', kind: 'int' },
      { key: 'wirelessProductPageViews', label: 'm_wireless_product_page_views', kind: 'int' },
      { key: 'pcProductPageViews', label: 'm_pc_product_page_views', kind: 'int' }
    ]
  },
  {
    key: 'gStay',
    label: 'g_stay',
    metrics: [
      { key: 'avgStayDuration', label: 'm_avg_stay_duration', kind: 'decimal' },
      { key: 'wirelessAvgStayDuration', label: 'm_wireless_avg_stay_duration', kind: 'decimal' },
      { key: 'pcAvgStayDuration', label: 'm_pc_avg_stay_duration', kind: 'decimal' },
      { key: 'bounceRate', label: 'm_bounce_rate', kind: 'percent' },
      { key: 'wirelessBounceRate', label: 'm_wireless_bounce_rate', kind: 'percent' },
      { key: 'pcBounceRate', label: 'm_pc_bounce_rate', kind: 'percent' }
    ]
  },
  {
    key: 'gFavorite',
    label: 'g_favorite',
    metrics: [
      { key: 'productFavoriteBuyers', label: 'm_product_favorite_buyers', kind: 'int' },
      {
        key: 'wirelessProductFavoriteBuyers',
        label: 'm_wireless_product_favorite_buyers',
        kind: 'int'
      },
      { key: 'pcProductFavoriteBuyers', label: 'm_pc_product_favorite_buyers', kind: 'int' },
      { key: 'productFavoriteCount', label: 'm_product_favorite_count', kind: 'int' },
      {
        key: 'wirelessProductFavoriteCount',
        label: 'm_wireless_product_favorite_count',
        kind: 'int'
      },
      { key: 'pcProductFavoriteCount', label: 'm_pc_product_favorite_count', kind: 'int' },
      { key: 'addCartBuyers', label: 'm_add_cart_buyers', kind: 'int' },
      { key: 'wirelessAddCartBuyers', label: 'm_wireless_add_cart_buyers', kind: 'int' },
      { key: 'pcAddCartBuyers', label: 'm_pc_add_cart_buyers', kind: 'int' }
    ]
  },
  {
    key: 'gOrder',
    label: 'g_order',
    metrics: [
      { key: 'payAmount', label: 'm_pay_amount', kind: 'amount' },
      { key: 'wirelessPayAmount', label: 'm_wireless_pay_amount', kind: 'amount' },
      { key: 'pcPayAmount', label: 'm_pc_pay_amount', kind: 'amount' },
      { key: 'payBuyers', label: 'm_pay_buyers', kind: 'int' },
      { key: 'wirelessPayBuyers', label: 'm_wireless_pay_buyers', kind: 'int' },
      { key: 'pcPayBuyers', label: 'm_pc_pay_buyers', kind: 'int' },
      { key: 'paySubOrders', label: 'm_pay_sub_orders', kind: 'int' },
      { key: 'wirelessPaySubOrders', label: 'm_wireless_pay_sub_orders', kind: 'int' },
      { key: 'pcPaySubOrders', label: 'm_pc_pay_sub_orders', kind: 'int' },
      { key: 'payItems', label: 'm_pay_items', kind: 'int' },
      { key: 'wirelessPayItems', label: 'm_wireless_pay_items', kind: 'int' },
      { key: 'pcPayItems', label: 'm_pc_pay_items', kind: 'int' },
      { key: 'orderAmount', label: 'm_order_amount', kind: 'amount' },
      { key: 'wirelessOrderAmount', label: 'm_wireless_order_amount', kind: 'amount' },
      { key: 'pcOrderAmount', label: 'm_pc_order_amount', kind: 'amount' },
      { key: 'orderBuyers', label: 'm_order_buyers', kind: 'int' },
      { key: 'wirelessOrderBuyers', label: 'm_wireless_order_buyers', kind: 'int' },
      { key: 'pcOrderBuyers', label: 'm_pc_order_buyers', kind: 'int' },
      { key: 'orderItems', label: 'm_order_items', kind: 'int' },
      { key: 'wirelessOrderItems', label: 'm_wireless_order_items', kind: 'int' },
      { key: 'pcOrderItems', label: 'm_pc_order_items', kind: 'int' }
    ]
  },
  {
    key: 'gConversion',
    label: 'g_conversion',
    metrics: [
      { key: 'viewsPerVisitor', label: 'm_views_per_visitor', kind: 'decimal' },
      { key: 'wirelessViewsPerVisitor', label: 'm_wireless_views_per_visitor', kind: 'decimal' },
      { key: 'pcViewsPerVisitor', label: 'm_pc_views_per_visitor', kind: 'decimal' },
      { key: 'orderConversionRate', label: 'm_order_conversion_rate', kind: 'percent' },
      {
        key: 'wirelessOrderConversionRate',
        label: 'm_wireless_order_conversion_rate',
        kind: 'percent'
      },
      { key: 'pcOrderConversionRate', label: 'm_pc_order_conversion_rate', kind: 'percent' },
      { key: 'payConversionRate', label: 'm_pay_conversion_rate', kind: 'percent' },
      {
        key: 'wirelessPayConversionRate',
        label: 'm_wireless_pay_conversion_rate',
        kind: 'percent'
      },
      { key: 'pcPayConversionRate', label: 'm_pc_pay_conversion_rate', kind: 'percent' },
      { key: 'avgOrderValue', label: 'm_avg_order_value', kind: 'decimal' },
      { key: 'wirelessAvgOrderValue', label: 'm_wireless_avg_order_value', kind: 'decimal' },
      { key: 'pcAvgOrderValue', label: 'm_pc_avg_order_value', kind: 'decimal' },
      { key: 'uvValue', label: 'm_uv_value', kind: 'decimal' },
      { key: 'wirelessUvValue', label: 'm_wireless_uv_value', kind: 'decimal' },
      { key: 'pcUvValue', label: 'm_pc_uv_value', kind: 'decimal' }
    ]
  },
  {
    key: 'gVisitor',
    label: 'g_visitor',
    metrics: [
      { key: 'oldVisitors', label: 'm_old_visitors', kind: 'int' },
      { key: 'wirelessOldVisitors', label: 'm_wireless_old_visitors', kind: 'int' },
      { key: 'pcOldVisitors', label: 'm_pc_old_visitors', kind: 'int' },
      { key: 'newVisitors', label: 'm_new_visitors', kind: 'int' },
      { key: 'wirelessNewVisitors', label: 'm_wireless_new_visitors', kind: 'int' },
      { key: 'pcNewVisitors', label: 'm_pc_new_visitors', kind: 'int' },
      { key: 'addCartItems', label: 'm_add_cart_items', kind: 'int' },
      { key: 'wirelessAddCartItems', label: 'm_wireless_add_cart_items', kind: 'int' },
      { key: 'pcAddCartItems', label: 'm_pc_add_cart_items', kind: 'int' }
    ]
  },
  {
    key: 'gBuyer',
    label: 'g_buyer',
    metrics: [
      { key: 'payNewBuyers', label: 'm_pay_new_buyers', kind: 'int' },
      { key: 'payOldBuyers', label: 'm_pay_old_buyers', kind: 'int' },
      { key: 'wirelessPayOldBuyers', label: 'm_wireless_pay_old_buyers', kind: 'int' },
      { key: 'pcPayOldBuyers', label: 'm_pc_pay_old_buyers', kind: 'int' },
      { key: 'payOldBuyerAmount', label: 'm_pay_old_buyer_amount', kind: 'amount' }
    ]
  },
  {
    key: 'gPromotion',
    label: 'g_promotion',
    metrics: [
      { key: 'sitePromotionCost', label: 'm_site_promotion_cost', kind: 'amount' },
      { key: 'keywordPromotionCost', label: 'm_keyword_promotion_cost', kind: 'amount' },
      { key: 'precisionCrowdCost', label: 'm_precision_crowd_cost', kind: 'amount' },
      { key: 'smartSceneCost', label: 'm_smart_scene_cost', kind: 'amount' },
      { key: 'taobaoCommission', label: 'm_taobao_commission', kind: 'amount' },
      { key: 'refundAmount', label: 'm_refund_amount', kind: 'amount' }
    ]
  },
  {
    key: 'gReview',
    label: 'g_review',
    metrics: [
      { key: 'reviewCount', label: 'm_review_count', kind: 'int' },
      { key: 'imageReviewCount', label: 'm_image_review_count', kind: 'int' },
      { key: 'positiveReviewCount', label: 'm_positive_review_count', kind: 'int' },
      { key: 'negativeReviewCount', label: 'm_negative_review_count', kind: 'int' },
      {
        key: 'oldBuyerPositiveReviewCount',
        label: 'm_old_buyer_positive_review_count',
        kind: 'int'
      },
      {
        key: 'oldBuyerNegativeReviewCount',
        label: 'm_old_buyer_negative_review_count',
        kind: 'int'
      }
    ]
  },
  {
    key: 'gLogistics',
    label: 'g_logistics',
    metrics: [
      { key: 'payParentOrders', label: 'm_pay_parent_orders', kind: 'int' },
      { key: 'collectedPackages', label: 'm_collected_packages', kind: 'int' },
      { key: 'shippedPackages', label: 'm_shipped_packages', kind: 'int' },
      { key: 'deliveringPackages', label: 'm_delivering_packages', kind: 'int' },
      { key: 'signedPackages', label: 'm_signed_packages', kind: 'int' },
      { key: 'avgPaySignDuration', label: 'm_avg_pay_sign_duration', kind: 'amount' }
    ]
  },
  {
    key: 'gScore',
    label: 'g_score',
    metrics: [
      { key: 'descriptionScore', label: 'm_description_score', kind: 'score' },
      { key: 'logisticsScore', label: 'm_logistics_score', kind: 'score' },
      { key: 'serviceScore', label: 'm_service_score', kind: 'score' },
      { key: 'orderPayConversionRate', label: 'm_order_pay_conversion_rate', kind: 'percent' },
      {
        key: 'wirelessOrderPayConversionRate',
        label: 'm_wireless_order_pay_conversion_rate',
        kind: 'percent'
      },
      {
        key: 'pcOrderPayConversionRate',
        label: 'm_pc_order_pay_conversion_rate',
        kind: 'percent'
      },
      { key: 'payProductCount', label: 'm_pay_product_count', kind: 'int' },
      { key: 'wirelessPayProductCount', label: 'm_wireless_pay_product_count', kind: 'int' },
      { key: 'pcPayProductCount', label: 'm_pc_pay_product_count', kind: 'int' }
    ]
  },
  {
    key: 'gMember',
    label: 'g_member',
    metrics: [
      { key: 'shopFollowers', label: 'm_shop_followers', kind: 'int' },
      { key: 'wirelessShopFollowers', label: 'm_wireless_shop_followers', kind: 'int' },
      { key: 'pcShopFollowers', label: 'm_pc_shop_followers', kind: 'int' },
      { key: 'memberTotal', label: 'm_member_total', kind: 'int' },
      { key: 'newMemberCount', label: 'm_new_member_count', kind: 'int' },
      { key: 'activeMemberCount', label: 'm_active_member_count', kind: 'int' },
      { key: 'memberPayAmount', label: 'm_member_pay_amount', kind: 'amount' },
      { key: 'memberPayBuyers', label: 'm_member_pay_buyers', kind: 'int' }
    ]
  }
]
