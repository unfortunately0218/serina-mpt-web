/** 店铺平台代码与展示名；自定义店铺平台从固定列表选择 */
export const SHOP_PLATFORM_CODES = [
  'vip',
  'tmall',
  'pdd',
  'aikucun',
  'douyin',
  'kuaishou',
  'xiaohongshu',
  'other'
] as const

const LABEL_KEYS: Record<string, string> = {
  vip: 'page.ecommerceShop.platformVip',
  tmall: 'page.ecommerceShop.platformTmall',
  pdd: 'page.ecommerceShop.platformPdd',
  aikucun: 'page.ecommerceShop.platformAikucun',
  douyin: 'page.ecommerceShop.platformDouyin',
  kuaishou: 'page.ecommerceShop.platformKuaishou',
  xiaohongshu: 'page.ecommerceShop.platformXiaohongshu',
  other: 'page.ecommerceShop.platformOther'
}

export function platformLabel(t: (key: string) => string, platform: string): string {
  const key = LABEL_KEYS[platform]
  return key ? t(key) : platform.toUpperCase()
}
