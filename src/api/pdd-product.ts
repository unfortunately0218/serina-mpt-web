import request from '@/utils/http'
import type { MybatisPage } from '@/api/product'

/**
 * 拼多多商品列表 API
 *
 * 与后端 /api/product/pdd-products 对齐：
 * - GET  /        分页查询拼多多商品（按款号聚合，权限 product:pdd-product:view）
 * - POST /regular-price 批量标记/取消正价款（权限 product:pdd-product:regular-mark）
 */

export interface PddProductVO {
  id: number | null
  styleKey: string
  goodsId: string
  skuKey: string
  skuId: string
  goodsName: string | null
  spec: string | null
  outerGoodsId: string | null
  outerId: string | null
  osn: string | null
  msn: string | null
  name: string | null
  category: string | null
  brandName: string | null
  supplier: string | null
  supplierCode: string | null
  skuCount: number
  goodsCount: number
  skuQuantity: number | null
  status: string
  itemUrl: string | null
  goodsImage: string | null
  imageUrl: string | null
  thumbUrl: string | null
  salePrice: number | string | null
  marketPrice: number | string | null
  costPrice: number | string | null
  floorPrice: number | string | null
  regularPrice: boolean
  syncTime: string | null
  updateTime: string | null
}

export interface PddProductQuery {
  pageNum?: number
  pageSize?: number
  osn?: string[]
  msn?: string[]
  goodsName?: string
  status?: string
  regularPrice?: boolean
}

export interface PddRegularMarkPayload {
  osns: string[]
  regularPrice: boolean
}

/** 分页查询拼多多商品 */
export function fetchPddProducts(params: PddProductQuery) {
  return request.get<MybatisPage<PddProductVO>>({
    url: '/api/product/pdd-products',
    params,
    paramsSerializer: { indexes: null }
  })
}

/** 批量标记或取消正价款，返回实际新增/删除的标记数 */
export function markPddProductRegular(data: PddRegularMarkPayload) {
  return request.post<number>({
    url: '/api/product/pdd-products/regular-price',
    data
  })
}
