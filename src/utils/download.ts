import { resolveAssetUrl } from '@/utils/asset'

/** 导出文件存储结果：前端直接通过存储地址下载，不再经后端转发文件流 */
export interface StorageDownloadFile {
  fileName: string
  url: string
  size?: number
}

/** 使用浏览器直接下载存储地址上的文件 */
export function downloadFromUrl(url: string | null | undefined, fileName?: string): boolean {
  const href = resolveAssetUrl(url)
  if (!href) return false
  const link = document.createElement('a')
  link.href = href
  if (fileName) link.download = fileName
  link.rel = 'noopener'
  document.body.appendChild(link)
  link.click()
  link.remove()
  return true
}

/** 下载导出接口返回的默认存储文件 */
export function downloadStorageFile(file: StorageDownloadFile | null | undefined): boolean {
  if (!file?.url) return false
  return downloadFromUrl(file.url, file.fileName)
}
