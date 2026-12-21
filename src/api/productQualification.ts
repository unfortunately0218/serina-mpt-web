import request from '@/utils/http'
import type { StorageDownloadFile } from '@/utils/download'
import type { MybatisPage, ProductEntity } from './product'

/**
 * 商品资质 API：质检报告（颜色 + 部位）、标签图、面料成分证明材料与导出
 *
 * 与后端 /api/product/qualification 对齐。
 */

/** 质检报告归属：数组为空表示全部 */
export interface QualificationScope {
  colors: string[]
  parts: string[]
}

/** 资质列表项 */
export interface QualificationListItemVO {
  product: ProductEntity
  productThumb: string
  productImage: string
  reportCount: number
  labelCount: number
  reportScopes: QualificationScope[]
  reports: QualificationReportVO[]
  labels: QualificationFileVO[]
  labelAuto: boolean
  fabricProofRequired: boolean
  fabricFileCount: number
  fabricFiles: QualificationFileVO[]
}

/** 质检报告 */
export interface QualificationReportVO {
  id: number
  osn: string
  /** 适用颜色，空数组 = 全部 */
  colors: string[]
  /** 适用部位，空数组 = 全部 */
  parts: string[]
  /** 颜色展示文本（colors 拼接，兼容展示） */
  color: string
  /** 部位展示文本（parts 拼接，兼容展示） */
  part: string
  /** 部位材质 */
  material: string
  /** 质检报告编号 */
  reportNo: string
  storageKey: string
  fileName: string
  fileSize: number
  contentType: string
  url: string
  thumbUrl: string
  createTime?: string
  creator?: string
}

/** 标签图 / 面料证明文件 */
export interface QualificationFileVO {
  id: number | null
  osn: string
  storageKey: string
  fileName: string
  fileSize: number
  contentType: string
  url: string
  thumbUrl: string
  position: number
  /** true = 自动取自商品列表吊牌图 */
  auto?: boolean
  createTime?: string
  creator?: string
}

/** 款级资质详情 */
export interface QualificationDetailVO {
  product: ProductEntity
  osn: string
  colors: string[]
  partOptions: string[]
  materialOptions: string[]
  fabricProofRequired: boolean
  reports: QualificationReportVO[]
  labels: QualificationFileVO[]
  fabricFiles: QualificationFileVO[]
}

/** 已上传报告库条目 */
export interface QualificationReportLibraryVO {
  storageKey: string
  fileName: string
  material?: string
  reportNo?: string
  fileSize: number
  contentType: string
  url: string
  usageCount: number
  lastUsedTime?: string
}

/** 已上传文件（分片上传完成后回传） */
export interface QualificationFileDTO {
  storageKey: string
  fileName: string
  fileSize: number
  contentType?: string
}

export interface QualificationListParams {
  pageNum?: number
  pageSize?: number
  name?: string
  osn?: string[]
  category?: string[]
  brandSn?: string[]
  fabricRequired?: boolean
  fabricUploaded?: boolean
}

/** 资质列表 */
export function fetchQualificationList(params: QualificationListParams) {
  return request.get<MybatisPage<QualificationListItemVO>>({
    url: '/api/product/qualification/list',
    params,
    paramsSerializer: { indexes: null }
  })
}

/** 款级资质详情 */
export function fetchQualificationDetail(osn: string) {
  return request.get<QualificationDetailVO>({
    url: `/api/product/qualification/detail/${encodeURIComponent(osn)}`
  })
}

/** 已上传报告库 */
export function fetchQualificationReportLibrary(keyword?: string) {
  return request.get<QualificationReportLibraryVO[]>({
    url: '/api/product/qualification/report/library',
    params: { keyword }
  })
}

/** 从商品列表选取款号加入资质流程 */
export function joinQualificationProducts(osns: string[]) {
  return request.post<number>({
    url: '/api/product/qualification/join',
    data: { osns }
  })
}

/** 自动检测报告编号（PDF 首页文本 / 文件名），识别不到返回空串 */
export function detectQualificationReportNo(data: { storageKey: string; fileName?: string }) {
  return request.post<string>({
    url: '/api/product/qualification/report/detect-no',
    data,
    showSuccessMessage: false
  })
}

/** 上传质检报告并归属到颜色/部位（可多选，空数组=全部） */
export function addQualificationReports(data: {
  osn: string
  colors: string[]
  parts: string[]
  material?: string
  reportNo?: string
  files: QualificationFileDTO[]
}) {
  return request.post<number>({
    url: '/api/product/qualification/report',
    data
  })
}

/** 绑定已上传报告到当前款/颜色/部位（颜色×部位可多选，按存储 key） */
export function bindQualificationReports(data: {
  osn: string
  colors: string[]
  parts: string[]
  storageKeys: string[]
}) {
  return request.post<number>({
    url: '/api/product/qualification/report/bind',
    data
  })
}

/** 编辑报告库条目（名称/部位材质/报告编号，同一文件的所有绑定记录同步更新） */
export function updateQualificationReportLibrary(data: {
  storageKey: string
  fileName: string
  material: string
  reportNo: string
}) {
  return request.put<boolean>({
    url: '/api/product/qualification/report/library',
    data
  })
}

/** 编辑一条报告绑定：颜色 × 部位可多选，材质/编号/文件应用到所有所选组合 */
export function updateQualificationReportMeta(
  id: number,
  data: {
    colors: string[]
    parts: string[]
    material: string
    reportNo: string
    file?: QualificationFileDTO
  }
) {
  return request.put<boolean>({
    url: `/api/product/qualification/report/${id}/meta`,
    data
  })
}

/** 删除质检报告 */
export function deleteQualificationReport(id: number) {
  return request.del<boolean>({
    url: `/api/product/qualification/report/${id}`
  })
}

/** 下载单条质检报告文件（服务端按「款号-报告编号」命名） */
export function downloadQualificationReport(id: number) {
  return request.getBlob({
    url: `/api/product/qualification/report/${id}/download`,
    timeout: 120000
  })
}

/** 上传标签图 */
export function addQualificationLabels(data: { osn: string; files: QualificationFileDTO[] }) {
  return request.post<number>({
    url: '/api/product/qualification/label',
    data
  })
}

/** 删除标签图 */
export function deleteQualificationLabel(id: number) {
  return request.del<boolean>({
    url: `/api/product/qualification/label/${id}`
  })
}

/** 上传面料成分证明材料 */
export function addQualificationFabricFiles(data: { osn: string; files: QualificationFileDTO[] }) {
  return request.post<number>({
    url: '/api/product/qualification/fabric',
    data
  })
}

/** 删除面料成分证明材料 */
export function deleteQualificationFabricFile(id: number) {
  return request.del<boolean>({
    url: `/api/product/qualification/fabric/${id}`
  })
}

/** 批量修改面料成分证明文件（overwrite 时先清空所选商品已有证明） */
export function batchQualificationFabricFiles(data: {
  osns: string[]
  overwrite: boolean
  files: QualificationFileDTO[]
}) {
  return request.post<number>({
    url: '/api/product/qualification/fabric/batch',
    data
  })
}

/** 删除整款资质（报告 / 标签图 / 面料证明 / 证明需求） */
export function deleteQualifications(osns: string[]) {
  return request.post<number>({
    url: '/api/product/qualification/delete',
    data: { osns },
    showSuccessMessage: false
  })
}

/** 单个/批量设置面料成分证明需求 */
export function setQualificationFabricRequired(osns: string[], required: boolean) {
  return request.put<number>({
    url: '/api/product/qualification/fabric-required',
    data: { osns, required }
  })
}

/** 导出面料成分证明盖章模板（Word，返回默认存储下载地址） */
export function exportQualificationWord(data: {
  osns: string[]
  companyName: string
  brandName: string
}) {
  return request.post<StorageDownloadFile>({
    url: '/api/product/qualification/export/word',
    data,
    timeout: 120000
  })
}

/** 导出质检报告包（ZIP，返回默认存储下载地址） */
export function exportQualificationReportPackage(osns: string[]) {
  return request.post<StorageDownloadFile>({
    url: '/api/product/qualification/export/report-package',
    data: { osns },
    timeout: 600000
  })
}
