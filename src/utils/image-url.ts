/**
 * 服务端缩略图地址换取
 *
 * 大图交给后端 / 对象存储图片处理（本地存储走后端 ImageIO，OSS 走图片处理参数，COS 走数据万象），
 * 前端只按「显示尺寸 × 设备像素比」请求处理后的地址，避免浏览器硬缩放原图产生锯齿。
 * 接口在 /uploads 下公开访问，无需签名；同一 src+尺寸 的结果做内存缓存。
 */

import { resolveAssetUrl } from './asset'

const THUMB_URLS_API = '/uploads/thumb/urls'
const MAX_BATCH = 200
const MIN_SIZE = 16
const MAX_SIZE = 2048
const MAX_CACHE_ENTRIES = 2000

interface PendingItem {
  src: string
  width: number
  height: number
  resolve: (url: string | null) => void
}

const cache = new Map<string, Promise<string | null>>()
const pending: PendingItem[] = []
let scheduled = false

/** 缩略图尺寸限制与后端一致，超出范围后端直接拒绝 */
export function clampThumbSize(value: number): number {
  if (!Number.isFinite(value)) return MIN_SIZE
  return Math.min(MAX_SIZE, Math.max(MIN_SIZE, Math.round(value)))
}

/** data:/blob: 是浏览器内存里的临时图（本地预览、上传前），服务端拿不到，只能走 canvas */
export function canUseServerThumb(src: string): boolean {
  const value = src.trim()
  if (!value) return false
  return !/^(data|blob):/i.test(value)
}

/**
 * 后端列表接口已返回处理后的缩略图地址（如 listThumb 指向 /uploads/thumb），
 * 直接使用即可；再次换取只会以非存储 key 查询失败，并触发无意义的重采样。
 */
export function isServerThumbUrl(src: string): boolean {
  const path = src.trim().replace(/^https?:\/\/[^/]+/i, '')
  return path.startsWith('/uploads/thumb?')
}

function flush(): void {
  scheduled = false
  const batch = pending.splice(0, pending.length)
  for (let i = 0; i < batch.length; i += MAX_BATCH) {
    const chunk = batch.slice(i, i + MAX_BATCH)
    void (async () => {
      try {
        const response = await fetch(resolveAssetUrl(THUMB_URLS_API), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(
            chunk.map((item) => ({
              src: item.src,
              width: item.width,
              height: item.height
            }))
          )
        })
        if (!response.ok) throw new Error(String(response.status))
        const data = (await response.json()) as { url?: string | null }[]
        chunk.forEach((item, index) => {
          const url = data?.[index]?.url
          item.resolve(url && url.trim() ? url : null)
        })
      } catch {
        // 接口不可用时由调用方回落到 canvas 压缩
        chunk.forEach((item) => item.resolve(null))
      }
    })()
  }
}

/**
 * 换取服务端缩略图地址；取不到（外链不支持、配置缺失、接口异常）时返回 null。
 *
 * @param src    原始地址（存储 key 或完整 URL，未拼接资源域名）
 * @param width  目标宽度（物理像素）
 * @param height 目标高度（物理像素）
 */
export function requestThumbUrl(src: string, width: number, height: number): Promise<string | null> {
  const value = (src || '').trim()
  if (!canUseServerThumb(value)) return Promise.resolve(null)

  const w = clampThumbSize(width)
  const h = clampThumbSize(height)
  const key = `${value}|${w}x${h}`
  const hit = cache.get(key)
  if (hit) return hit

  const task = new Promise<string | null>((resolve) => {
    pending.push({ src: value, width: w, height: h, resolve })
    if (!scheduled) {
      scheduled = true
      setTimeout(flush, 0)
    }
  })
  cache.set(key, task)
  if (cache.size > MAX_CACHE_ENTRIES) {
    const oldest = cache.keys().next().value
    if (oldest) cache.delete(oldest)
  }
  return task
}
