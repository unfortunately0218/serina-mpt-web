/**
 * 静态资源 URL 解析
 *
 * 后端本地存储返回相对路径（/uploads/...），开发环境经 Vite 代理转发到后端；
 * 生产环境若 API 与页面不同源，经 VITE_API_URL 拼接为绝对地址。
 */

const { VITE_API_URL } = import.meta.env

/** 判断是否为无需拼接的完整资源地址 */
function isAbsoluteUrl(url: string): boolean {
  return /^(https?:)?\/\//i.test(url) || /^(data|blob):/i.test(url)
}

/**
 * 把后端返回的资源地址解析为浏览器可请求地址
 * - http(s)/protocol-relative/data/blob 原样返回
 * - 其余（/uploads/... 或 storage key）拼接到 API 源
 */
export function resolveAssetUrl(url: string | null | undefined): string {
  if (!url) return ''
  const value = url.trim()
  if (!value || isAbsoluteUrl(value)) return value
  const base = (VITE_API_URL as string | undefined) ?? '/'
  return `${base.replace(/\/+$/, '')}/${value.replace(/^\/+/, '')}`
}
