import request from '@/utils/http'
import { awaitImportResult } from '@/utils/import-task'
import { uploadFileToStorage } from '@/utils/chunkUpload'

/**
 * 商品管理 API（商品 + 图片 + SKU + 导入）
 *
 * 与后端 /api/product 对齐。
 */

// ====================== 类型定义 ======================

/** 商品实体 */
export interface ProductEntity {
  id?: number
  productCode: string
  /** SPU-ID（P_SPU，款级） */
  spuId?: string | null
  name: string
  osn: string
  msn?: string | null
  category: string
  brandSn: string
  brandName: string
  /** 供应商 */
  supplier?: string
  /** 供应商编码 */
  supplierCode?: string
  marketPrice: number
  salePrice: number
  /** 1-上架 0-下架 */
  status: number
  seasons: string
  tags: string[]
  /** 是否可补货（款维度） */
  replenishable: boolean
  /** 货期天数（款维度） */
  leadTimeDays: number
  /** 补货起订量（款维度） */
  replenishMoq: number
  createTime?: string
  updateTime?: string
  creator?: string
}

/** 单平台 / 单店铺销量 */
export interface PlatformSalesVO {
  platform: string
  /** 聚水潭店铺名称；唯品会、爱库存不区分店铺，为空 */
  shopName?: string
  quantity7d: number
  quantity30d: number
}

/** 商品近 7/30 天销量 */
export interface ProductSalesVO {
  quantity7d: number
  quantity30d: number
  /** 仅包含有销量的平台 */
  platforms: PlatformSalesVO[]
}

/** 销售分层：一个款可同时命中多个分层 */
export interface ProductSalesTierVO {
  /** 销量分层：1-爆款 2-畅销款 3-平销款 4-动销款 5-滞销款 6-新品 0-未计算 */
  tier: number
  tierName: string
  /** 附加分层：过季下架款 / 非应季爆款 / 应季款 */
  tags: string[]
  /** 日销售（近 7 天销量 / 7） */
  dailySales: number
  salesQty7d: number
  salesQty30d: number
  calcAt?: string | null
}

/** 销售分层状态：上次计算时间与已计算款数 */
export interface SalesTierStatusVO {
  /** 上次计算时间，从未计算过为 null */
  lastCalcAt?: string | null
  /** 已计算分层结果的款数 */
  total: number
}

/** 销售分层计算结果 */
export interface SalesTierCalcVO {
  total: number
  /** 各销量分层命中款数，key 为分层名称 */
  tierCounts: Record<string, number>
  /** 各附加分层命中款数 */
  tagCounts: Record<string, number>
  /** 同时命中销量分层与附加分层的款数 */
  multiTierCount: number
  elapsedMs: number
  calcAt?: string | null
}

/** 款内货号及对应 SKU 上架状态 */
export interface MsnStatusVO {
  msn: string
  /** 0-全部下架，1-全部上架，2-部分上架 */
  status: number
  /** 该货号的商品ID（MID） */
  productCode?: string | null
}

/** 款内单个货号的含税成本与唯品会底价 */
export interface MsnPriceVO {
  /** 货号（款号 + 色号） */
  msn: string
  /** 色号 / 颜色 */
  color: string
  /** 含税成本 */
  costPrice?: number | null
  /** 唯品会底价，可为空 */
  floorPrice?: number | null
}

/** SKU 维度价格明细 */
export interface SkuPriceVO {
  id?: number | null
  msn?: string | null
  color: string
  size: string
  barcode: string
  marketPrice: number
  salePrice: number
  /** 含税成本，无权限时为 null */
  costPrice?: number | null
  /** 唯品会底价，无权限时为 null */
  floorPrice?: number | null
  /** 可用库存：云仓 + 箱及仓位（主仓、进货仓、天猫仓） */
  stock?: number
  /** 云仓可售库存 */
  cloudStock?: number
  /** 箱及仓位-主仓净库存 */
  boxMainStock?: number
  /** 箱及仓位-进货仓净库存 */
  boxPurchaseStock?: number
  /** 箱及仓位-天猫仓净库存 */
  boxTmallStock?: number
}

/** 商品列表项：商品 + 列表图 + 款内货号状态 + 销量 */
export interface ProductListVO {
  product: ProductEntity
  /** 当前行颜色：货号（msn） */
  msn?: string | null
  /** 当前行颜色名称 */
  color?: string
  listImage?: string | null
  /** 列表图缩略图地址（云端为官方图片处理，本地为后端压缩） */
  listThumb?: string | null
  /** 列表图ID，用于缩略图缓存失效 */
  listImageId?: number | null
  /** 款内全部货号及 SKU 上架状态 */
  msnStatuses?: MsnStatusVO[]
  /** 上架货号的商品ID（MID），用于跳转唯品会详情 */
  shelfProductCode?: string | null
  /** 整个款的唯品会 SKU 聚合状态：0-全部下架，1-全部上架，2-部分上架；无 SKU 时回退商品状态 */
  skuStatus: number
  /** 是否可补：款级可补且全部 SKU 颜色可补才算可补（与筛选口径一致） */
  replenishable: boolean
  /** 前端商城上架状态：0-全部下架，1-全部上架，2-部分上架 */
  shopStatus: number
  /** 是否已上传到爱库存（实时比对，不落库） */
  aikucunUploaded: boolean
  /** 爱库存是否在线（平台上下架状态 shelf_status=1 表示上架/在线） */
  aikucunOnline: boolean
  sales?: ProductSalesVO
  /** 销售分层（未计算时为 null） */
  salesTier?: ProductSalesTierVO | null
  /** 款内各货号的含税成本 / 唯品会底价（货号维度） */
  msnPrices?: MsnPriceVO[]
  /** 款内全部 SKU 的四项价格（市场价/销售价/含税成本/唯品会底价，SKU 维度） */
  skuPrices?: SkuPriceVO[]
  /** 整款可用库存：云仓 + 箱及仓位（主仓、进货仓） */
  availableStock?: number
  /** 独占标签（一个款至多一个） */
  exclusive?: ProductLockTagVO | null
  /** 保留标签（一个款可多个，不同用户各一个） */
  reserved?: ProductLockTagVO[]
  /** 清仓计划名称（已推进计划中审批允许清仓的款才有） */
  clearancePlanName?: string | null
  /** 天猫出售状态（出售 / 仓库；未匹配到天猫商品时为 null） */
  tmallStatus?: string | null
  /** 天猫商品链接（未匹配到天猫商品时为 null） */
  tmallItemUrl?: string | null
  /** 京东商品状态（上架 / 部分上架 / 下架；未匹配到京东商品时为 null） */
  jdStatus?: string | null
  /** 京东商品第一个 SKUID（用于拼接京东商品链接；未匹配时为 null） */
  jdFirstSkuId?: string | null
  /** 拼多多商品状态（上架 / 部分上架 / 下架；配置不完整或未匹配到拼多多商品时为 null） */
  pddStatus?: string | null
  /** 拼多多商品 ID（用于拼接拼多多商品链接；未匹配时为 null） */
  pddGoodsId?: string | null
}

/** 独占 / 保留标签 */
export interface ProductLockTagVO {
  /** exclusive-独占，reserved-保留 */
  kind: 'exclusive' | 'reserved'
  /** 平台名称（唯品会 / 天猫 / 拼多多 / 爱库存） */
  platform: string
  /** 设置人 */
  creator: string
  createTime?: string | null
}

/** 款的独占 / 保留状态 */
export interface ProductLockVO {
  exclusive?: ProductLockTagVO | null
  reserved: ProductLockTagVO[]
}

/** 当前用户可用的独占 / 保留平台（由管理员在用户管理中授权） */
export interface ProductLockPlatformVO {
  platforms: string[]
  /** 被授权的平台，未授权为 null */
  lockedPlatform?: string | null
  /** 是否允许设置独占 / 保留（超管或被授权用户为 true） */
  canSet?: boolean
  /** 是否超级管理员 */
  superAdmin?: boolean
}

/** 平台授权记录 */
export interface ProductLockGrantVO {
  username: string
  platform: string
  grantor?: string | null
  updateTime?: string | null
}

/** 批量设置独占 / 保留的结果 */
export interface ProductLockBatchResultVO {
  successCount: number
  failures: { osn: string; reason: string }[]
}

/** mybatis-plus 分页结构 */
export interface MybatisPage<T> {
  records: T[]
  total: number
  current: number
  size: number
  pages: number
}

/** 商品图片 */
export interface ProductImageEntity {
  id?: number
  osn: string
  msn?: string | null
  /** list / transparent / main / detail / hangtag / fabric_lining */
  imageType: string
  url: string
  position: number
  createTime?: string
  creator?: string
}

/** 商品 SKU */
export interface ProductSkuEntity {
  id?: number
  osn: string
  msn?: string | null
  /** 商品ID（MID，货号级） */
  productCode?: string | null
  /** SKU-ID（尺码ID） */
  skuId?: string | null
  barcode: string
  color: string
  size: string
  marketPrice: number
  salePrice: number
  /** 含税成本（SKU 维度） */
  costPrice?: number | null
  /** 唯品会底价（SKU 维度） */
  floorPrice?: number | null
  stock: number
  /** 是否可补货（按颜色同步） */
  replenishable?: boolean
  /** 1-启用 0-停用 */
  status: number
  createTime?: string
  updateTime?: string
  creator?: string
}

/** 商品详情 */
export interface ProductDetailVO {
  product: ProductEntity
  images: ProductImageEntity[]
  imagesByType: Record<string, ProductImageEntity[]>
  skus: ProductSkuEntity[]
  colors: string[]
  sizes: string[]
}

/** 商品列表搜索参数：款号/货号/品类/品牌支持多值 */
export interface ProductListParams {
  pageNum?: number
  pageSize?: number
  name?: string
  osn?: string[]
  msn?: string[]
  category?: string[]
  brandSn?: string[]
  /** 供应商名称（多值，精确） */
  supplier?: string[]
  /** 供应商编码（多值，精确批量筛选） */
  supplierCode?: string[]
  status?: number
  /** 唯品会状态多选（0-全部下架，1-全部上架，2-部分上架） */
  statuses?: number[]
  /** 是否已上传到爱库存 */
  aikucunUploaded?: boolean
  /** 爱库存是否在线（上下架） */
  aikucunOnline?: boolean
  /** 爱库存状态多选（ONLINE / OFFLINE / NOT_UPLOADED） */
  aikucunStates?: string[]
  /** 天猫出售状态（出售 / 仓库） */
  tmallStatus?: string
  /** 天猫出售状态多选（出售 / 仓库） */
  tmallStatuses?: string[]
  /** 京东商品状态（上架 / 部分上架 / 下架） */
  jdStatus?: string
  /** 京东商品状态多选（上架 / 部分上架 / 下架） */
  jdStatuses?: string[]
  /** 拼多多商品状态（上架 / 部分上架 / 下架） */
  pddStatus?: string
  /** 拼多多商品状态多选（上架 / 部分上架 / 下架） */
  pddStatuses?: string[]
  /** 商品标签（多值，同时包含全部所选标签） */
  tags?: string[]
  /**
   * 销售分层（多值取并集）：
   * '1'-'6' 销量分层，'0' 未计算，其余为附加分层标签（过季下架款 / 非应季爆款 / 应季款）
   */
  salesTier?: string[]
  /** 平台独占（多值取并集）：平台名称，或 'NONE' 表示未设置 */
  exclusivePlatform?: string[]
  /** 平台保留（多值取并集）：平台名称，或 'NONE' 表示未设置 */
  reservedPlatform?: string[]
  /** 季节（多值，如 2026冬，按款号推导） */
  seasons?: string[]
  /** 是否线下款（按唯品会款号前缀分仓判定） */
  offlineStyle?: boolean
  /** 清仓款（已推进计划中审批允许清仓的款） */
  clearance?: boolean
  /** 是否可补 */
  replenishable?: boolean
  /** 货期范围（天）最小值 */
  leadTimeMin?: number
  /** 货期范围（天）最大值 */
  leadTimeMax?: number
  /** 起订量范围最小值 */
  moqMin?: number
  /** 起订量范围最大值 */
  moqMax?: number
  /** 库存范围（库存合计）最小值 */
  stockMin?: number
  /** 库存范围（库存合计）最大值 */
  stockMax?: number
  /** 服务端排序字段：marketPrice / salePrice / costPrice / floorPrice / stock / sales7d / sales30d / updateTime */
  sortField?: string
  /** 服务端排序方向：asc / desc */
  sortOrder?: 'asc' | 'desc'
}

/** 商品创建 DTO（品牌名称由 brandSn 在品牌档案中带出） */
export interface ProductCreateDTO {
  /** 商品编码不再由基础信息维护，缺省时后端按 SPUID / 款号兜底 */
  productCode?: string
  /** SPU-ID（款级） */
  spuId?: string | null
  name: string
  osn: string
  category: string
  brandSn: string
  /** 供应商 */
  supplier?: string
  /** 供应商编码 */
  supplierCode?: string
  marketPrice: number
  salePrice: number
  status: number
  /** 季节由款号自动推导，前端无需提交 */
  seasons?: string
  tags: string[]
  /** 是否可补货，默认 true */
  replenishable?: boolean
  /** 货期天数，默认 10 */
  leadTimeDays?: number
  /** 补货起订量，默认 1 */
  replenishMoq?: number
}

/** 品牌档案 */
export interface ProductBrand {
  id?: number
  brandSn: string
  brandName: string
  remark?: string
  createTime?: string
  updateTime?: string
}

export interface ProductBrandCreateDTO {
  brandSn: string
  brandName: string
  remark?: string
}

export interface ProductBrandUpdateDTO {
  brandName?: string
  remark?: string
}

/** 品牌列表（商品编辑下拉与品牌管理共用） */
export function fetchProductBrands(params?: { keyword?: string }) {
  return request.get<ProductBrand[]>({
    url: '/api/product/brands',
    params
  })
}

/** 新增品牌（SN 唯一，名称与 SN 绑定） */
export function createProductBrand(data: ProductBrandCreateDTO) {
  return request.post<number>({
    url: '/api/product/brands',
    data
  })
}

/** 更新品牌（SN 不可修改） */
export function updateProductBrand(id: number, data: ProductBrandUpdateDTO) {
  return request.put<boolean>({
    url: `/api/product/brands/${id}`,
    data
  })
}

/** 删除品牌（已被商品引用时后端拒绝） */
export function deleteProductBrand(id: number) {
  return request.del<boolean>({
    url: `/api/product/brands/${id}`
  })
}

/** 商品更新 DTO（undefined 字段不修改） */
export type ProductUpdateDTO = Partial<ProductCreateDTO>

/** 图片新增 DTO */
export interface ImageAddDTO {
  osn: string
  msn?: string | null
  imageType: string
  url: string
  position: number
}

/** 图片更新 DTO */
export interface ImageUpdateDTO {
  imageType?: string
  url?: string
  position?: number
  /** 归属货号：仅在 msnChanged=true 时生效，空串/null 表示置为款级公共图 */
  msn?: string | null
  /** 是否显式变更归属货号（区分「不修改」与「置空」） */
  msnChanged?: boolean
}

/** SKU 新增 DTO */
export interface SkuAddDTO {
  osn: string
  msn?: string | null
  /** 商品编码（MID，同一颜色共用） */
  productCode?: string | null
  /** SKU-ID（尺码ID） */
  skuId?: string | null
  barcode: string
  color: string
  size: string
  marketPrice: number
  salePrice: number
  costPrice?: number | null
  floorPrice?: number | null
  /** 是否可补货（按颜色同步） */
  replenishable?: boolean
  stock: number
}

/** SKU 更新 DTO */
export interface SkuUpdateDTO {
  msn?: string | null
  /** 商品编码（MID，同一颜色共用） */
  productCode?: string | null
  /** SKU-ID（尺码ID） */
  skuId?: string | null
  barcode?: string
  color?: string
  size?: string
  marketPrice?: number
  salePrice?: number
  costPrice?: number | null
  floorPrice?: number | null
  stock?: number
  /** 是否可补货（按颜色同步） */
  replenishable?: boolean
  status?: number
}

/** 批量 SKU 新增 DTO */
export interface SkuBatchAddDTO {
  osn: string
  msn?: string | null
  skus: Array<{
    barcode: string
    productCode?: string | null
    skuId?: string | null
    color: string
    size: string
    marketPrice: number
    salePrice: number
    costPrice?: number | null
    floorPrice?: number | null
    stock: number
  }>
}

/** 导入结果 */
export interface ImportResult {
  success: boolean
  message: string
  createdProducts: number
  updatedProducts: number
  createdSkus: number
  updatedSkus: number
  createdImages: number
  errors: string[]
}

// ====================== 商品查询 ======================

/** 商品分页列表（数组参数序列化为重复键，与后端 List 绑定一致） */
export function fetchProductList(params: ProductListParams) {
  return request.get<MybatisPage<ProductListVO>>({
    url: '/api/product/list',
    params,
    paramsSerializer: { indexes: null }
  })
}

/** 全量计算商品销售分层（用户确认标准后触发） */
export function calcProductSalesTier() {
  return request.post<SalesTierCalcVO>({
    url: '/api/product/sales-tier/calc'
  })
}

/** 销售分层状态：上次计算时间与已计算款数 */
export function fetchProductSalesTierStatus() {
  return request.get<SalesTierStatusVO>({
    url: '/api/product/sales-tier/status'
  })
}

/** 商品三级品类选项 */
export function fetchProductCategories() {
  return request.get<string[]>({
    url: '/api/product/categories'
  })
}

/** 商品季节选项（按款号推导，如 2026冬） */
export function fetchProductSeasons() {
  return request.get<string[]>({
    url: '/api/product/seasons'
  })
}

/** 供应商筛选项（按拼音首字母索引） */
export interface ProductSupplierOption {
  name: string
  codes: string[]
  /** A-Z，无法识别时为 # */
  initial: string
}

/** 供应商筛选的「未设置」哨兵值，后端按 supplier = '' 处理 */
export const SUPPLIER_UNSET = 'NONE'

/** 供应商选项 */
export function fetchProductSuppliers() {
  return request.get<ProductSupplierOption[]>({
    url: '/api/product/suppliers'
  })
}

/** 设置整款商品在前端商城的上下架状态 */
export function setProductShopShelf(osn: string, enabled: boolean) {
  // PUT 时 http 层会把 params 转成 data，这里直接拼到 query 上
  return request.put<number>({
    url: `/api/product/shop-shelf/${encodeURIComponent(osn)}?enabled=${enabled}`
  })
}

/** 商品详情 */
export function fetchProductDetail(id: number) {
  return request.get<ProductDetailVO>({
    url: `/api/product/${id}`
  })
}

/** 商品导出参数：ids 非空时优先导出勾选商品，否则按筛选条件导出（筛选口径与商品列表一致） */
export interface ProductExportParams
  extends Omit<ProductListParams, 'pageNum' | 'pageSize' | 'sortField' | 'sortOrder'> {
  ids?: number[]
  /** 导出维度 key（EXCEL / OFFERING 使用，为空导出全部维度） */
  fields?: string[]
}

/** 导出类型：EXCEL-商品资料 / IMAGES-图片包 */
export type ProductExportType = 'EXCEL' | 'IMAGES' | 'OFFERING'

/** 商品导出任务提交参数 */
export interface ProductExportTaskParams extends ProductExportParams {
  exportType: ProductExportType
}

/** 商品导出任务 */
export interface ProductExportTask {
  id: number
  taskType: ProductExportType
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'CANCELLED'
  fileName: string
  storageKey: string | null
  /** 已完成任务的默认存储下载地址 */
  downloadUrl?: string | null
  fileSize: number
  itemCount: number
  imageCount: number
  paramsJson: string | null
  errorMessage: string | null
  createdBy: string
  createTime: string
  updateTime: string
  /** 运行中进度（百分比），仅 PROCESSING 时有值 */
  progress?: number | null
  progressMessage?: string | null
}

/** 提交商品导出任务（异步生成，完成后可随时下载） */
export function submitProductExportTask(data: ProductExportTaskParams) {
  return request.post<number>({
    url: '/api/product/export/task',
    data
  })
}

/** 当前用户最近的导出任务 */
export function listProductExportTasks(limit = 20) {
  return request.get<ProductExportTask[]>({
    url: '/api/product/export/tasks',
    params: { limit }
  })
}

/** 中断等待中或执行中的导出任务 */
export function cancelProductExportTask(id: number) {
  return request.post<boolean>({
    url: `/api/product/export/task/${id}/cancel`
  })
}

// ====================== 货盘表导出维度与方案 ======================

/** 货盘表可选导出维度 */
export interface OfferingField {
  key: string
  title: string
  /** 分组：basic/platform/price/stock/sales */
  group: string
}

/** 导出方案（服务器保存的维度组合） */
export interface ProductExportScheme {
  id: number
  name: string
  exportType: ProductExportType
  fields: string[]
  isDefault: boolean
  createTime: string | null
  updateTime: string | null
}

/** 导出方案保存请求 */
export interface ProductExportSchemeSaveParams {
  name: string
  exportType?: ProductExportType
  fields: string[]
  isDefault?: boolean
}

/** 货盘表可选维度 */
export function fetchOfferingFields() {
  return request.get<OfferingField[]>({
    url: '/api/product/export/offering/fields'
  })
}

/** 导出商品（Excel）可选维度 */
export function fetchExcelFields() {
  return request.get<OfferingField[]>({
    url: '/api/product/export/excel/fields'
  })
}

/** 当前用户的导出方案列表 */
export function fetchExportSchemes(exportType: ProductExportType = 'OFFERING') {
  return request.get<ProductExportScheme[]>({
    url: '/api/product/export/schemes',
    params: { exportType }
  })
}

/** 新建导出方案 */
export function createExportScheme(data: ProductExportSchemeSaveParams) {
  return request.post<number>({
    url: '/api/product/export/schemes',
    data
  })
}

/** 更新导出方案 */
export function updateExportScheme(id: number, data: ProductExportSchemeSaveParams) {
  return request.put<boolean>({
    url: `/api/product/export/schemes/${id}`,
    data
  })
}

/** 删除导出方案 */
export function deleteExportScheme(id: number) {
  return request.del<boolean>({
    url: `/api/product/export/schemes/${id}`
  })
}

// ====================== 商品写操作 ======================

/** 创建商品 */
export function createProduct(data: ProductCreateDTO) {
  return request.post<number>({
    url: '/api/product',
    data
  })
}

/** 更新商品 */
export function updateProduct(id: number, data: ProductUpdateDTO) {
  return request.put<boolean>({
    url: `/api/product/${id}`,
    data
  })
}

/** 删除商品（级联图片与 SKU） */
export function deleteProduct(id: number) {
  return request.del<boolean>({
    url: `/api/product/${id}`
  })
}

/** 批量删除商品（级联图片与 SKU），返回实际删除数量 */
export function batchDeleteProducts(ids: number[]) {
  return request.del<number>({
    url: '/api/product/batch',
    data: ids
  })
}

/** 批量修改补货属性（款维度），仅更新传入字段 */
export function batchPatchProducts(data: {
  ids: number[]
  replenishable?: boolean
  leadTimeDays?: number
  replenishMoq?: number
}) {
  return request.put<number>({
    url: '/api/product/batch',
    data
  })
}

// ====================== 独占 / 保留 ======================

/** 当前用户可用的独占/保留平台（首次设置后固定） */
export function fetchProductLockPlatforms() {
  return request.get<ProductLockPlatformVO>({
    url: '/api/product/lock/platforms'
  })
}

/** 设置独占款（一个款全局只能有一个独占标签） */
export function setProductExclusive(data: { osn: string; platform: string }) {
  return request.post<boolean>({
    url: '/api/product/lock/exclusive',
    data
  })
}

/** 取消独占款（只能取消自己的） */
export function cancelProductExclusive(osn: string) {
  return request.del<boolean>({
    url: '/api/product/lock/exclusive',
    params: { osn }
  })
}

/** 设置保留款（同一用户对同一款只保留一个标签） */
export function setProductReserved(data: { osn: string; platform: string }) {
  return request.post<boolean>({
    url: '/api/product/lock/reserved',
    data
  })
}

/** 取消保留款（只能取消自己的） */
export function cancelProductReserved(osn: string) {
  return request.del<boolean>({
    url: '/api/product/lock/reserved',
    params: { osn }
  })
}

/** 批量设置 / 移除独占、保留（逐条独立执行，返回失败明细） */
export function batchSetProductLock(data: {
  osns: string[]
  kind: 'exclusive' | 'reserved'
  action: 'set' | 'remove'
  platform?: string
}) {
  return request.post<ProductLockBatchResultVO>({
    url: '/api/product/lock/batch',
    data
  })
}

/** 全部平台授权记录（用户管理页） */
export function fetchProductLockGrants() {
  return request.get<ProductLockGrantVO[]>({
    url: '/api/product/lock/grants'
  })
}

/** 可授权的平台列表（系统预设平台） */
export function fetchProductLockGrantOptions() {
  return request.get<string[]>({
    url: '/api/product/lock/grant-options'
  })
}

/** 管理员给用户指定独占 / 保留平台（platform 为空表示取消授权） */
export function saveProductLockGrant(data: { username: string; platform?: string | null }) {
  return request.put<boolean>({
    url: '/api/product/lock/grant',
    data
  })
}

// ====================== 图片写操作 ======================

/** 添加图片 */
export function addProductImage(data: ImageAddDTO) {
  return request.post<number>({
    url: '/api/product/image',
    data
  })
}

/** 更新图片 */
export function updateProductImage(id: number, data: ImageUpdateDTO) {
  return request.put<boolean>({
    url: `/api/product/image/${id}`,
    data
  })
}

/** 删除图片 */
export function deleteProductImage(id: number) {
  return request.del<boolean>({
    url: `/api/product/image/${id}`
  })
}

// ====================== SKU 写操作 ======================

/** 添加单个 SKU */
export function addSku(data: SkuAddDTO) {
  return request.post<number>({
    url: '/api/product/sku',
    data
  })
}

/** 批量添加 SKU */
export function batchAddSku(data: SkuBatchAddDTO) {
  return request.post<number>({
    url: '/api/product/sku/batch',
    data
  })
}

/** 更新 SKU */
export function updateSku(id: number, data: SkuUpdateDTO) {
  return request.put<boolean>({
    url: `/api/product/sku/${id}`,
    data
  })
}

/** 更新 SKU 库存 */
export function updateSkuStock(id: number, stock: number) {
  return request.put<boolean>({
    url: `/api/product/sku/${id}/stock?stock=${stock}`
  })
}

/** 删除 SKU */
export function deleteSku(id: number) {
  return request.del<boolean>({
    url: `/api/product/sku/${id}`
  })
}

// ====================== 导入（按已上传 key 触发） ======================

/** 按分片上传得到的 key 导入 Excel 商品资料：提交异步任务，返回 taskId */
export function importExcelByKey(key: string) {
  return request.post<number>({
    url: `/api/product/import/excel/key?key=${encodeURIComponent(key)}`,
    timeout: 120000,
    showErrorMessage: false
  })
}

/** 按分片上传得到的 key 导入图片 Zip：提交异步任务，返回 taskId */
export function importImagesByKey(key: string) {
  return request.post<number>({
    url: `/api/product/import/images/key?key=${encodeURIComponent(key)}`,
    timeout: 120000,
    showErrorMessage: false
  })
}

// ====================== 导入任务 ======================

/** 导入任务 */
export interface ImportTask {
  id: number
  taskType: 'EXCEL' | 'SIZE' | 'SUPPLIER' | 'IMAGES' | 'TMALL' | 'JD' | 'PDD'
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED'
  storageKey: string
  fileName: string
  resultJson: string | null
  errorMessage: string | null
  createdBy: string
  createTime: string
  updateTime: string
}

/** 提交 Excel 导入任务 */
export function submitExcelTask(key: string, fileName: string) {
  return request.post<number>({
    url: `/api/product/import/excel/task?key=${encodeURIComponent(key)}&fileName=${encodeURIComponent(fileName)}`
  })
}

/** 提交常态商品尺码信息导入任务 */
export function submitSizeTask(key: string, fileName: string) {
  return request.post<number>({
    url: `/api/product/import/size/task?key=${encodeURIComponent(key)}&fileName=${encodeURIComponent(fileName)}`
  })
}

/** 提交商品供应商信息导入任务 */
export function submitSupplierTask(key: string, fileName: string) {
  return request.post<number>({
    url: `/api/product/import/supplier/task?key=${encodeURIComponent(key)}&fileName=${encodeURIComponent(fileName)}`
  })
}

/** 提交天猫商品状态导入任务 */
export function submitTmallTask(key: string, fileName: string) {
  return request.post<number>({
    url: `/api/product/import/tmall/task?key=${encodeURIComponent(key)}&fileName=${encodeURIComponent(fileName)}`
  })
}

/** 提交京东SKU信息导入任务 */
export function submitJdTask(key: string, fileName: string) {
  return request.post<number>({
    url: `/api/product/import/jd/task?key=${encodeURIComponent(key)}&fileName=${encodeURIComponent(fileName)}`
  })
}

/** 提交拼多多商品信息导入任务 */
export function submitPddTask(key: string, fileName: string) {
  return request.post<number>({
    url: `/api/product/import/pdd/task?key=${encodeURIComponent(key)}&fileName=${encodeURIComponent(fileName)}`
  })
}

/** 下载商品 Excel 导入模板；传 includeFiltered 时连带当前筛选商品预填数据行（批量款号/货号走 POST body） */
export function downloadProductExcelTemplate(
  params?: ProductListParams & { includeFiltered?: boolean }
) {
  return request.postBlob({
    url: '/api/product/import/excel/template',
    data: params ?? {}
  })
}

/** 下载商品供应商信息导入模板 */
export function downloadSupplierTemplate() {
  return request.getBlob({ url: '/api/product/import/supplier/template' })
}

/** 提交图片 Zip 导入任务 */
export function submitImagesTask(key: string, fileName: string) {
  return request.post<number>({
    url: `/api/product/import/images/task?key=${encodeURIComponent(key)}&fileName=${encodeURIComponent(fileName)}`
  })
}

/** 查询单个导入任务 */
export function getImportTask(id: number) {
  return request.get<ImportTask>({
    url: `/api/product/import/task/${id}`
  })
}

/** 查询当前用户最近的导入任务 */
export function listImportTasks(limit = 20) {
  return request.get<ImportTask[]>({
    url: '/api/product/import/tasks',
    params: { limit }
  })
}

// ====================== 含税成本 / 唯品会底价（货号维度） ======================

/** 成本底价导入结果 */
export interface ProductPriceImportResult {
  success: boolean
  message: string
  totalRows: number
  inserted: number
  updated: number
  errors: string[]
}

/** 商品标签选项（列表筛选下拉） */
export function fetchProductTags() {
  return request.get<string[]>({
    url: '/api/product/tags'
  })
}

/** 下载含税成本 / 唯品会底价导入模板 */
export function downloadMsnPriceTemplate() {
  return request.getBlob({ url: '/api/product/msn-price/template' })
}

/** 提交成本底价导入任务（先直传对象存储，再按 key 入队） */
export async function submitMsnPriceImport(file: File) {
  const key = await uploadFileToStorage(file, { bizType: 'import/msn-price' })
  return request.post<number>({
    url: `/api/product/msn-price/import/key?key=${encodeURIComponent(key)}&fileName=${encodeURIComponent(file.name)}`,
    timeout: 120000
  })
}

/** 导入含税成本 / 唯品会底价：提交异步任务并轮询结果 */
export async function importMsnPrice(file: File) {
  const taskId = await submitMsnPriceImport(file)
  return awaitImportResult<ProductPriceImportResult>(taskId)
}
