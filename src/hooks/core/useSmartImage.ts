/**
 * 图片智能取址：服务端缩略图优先，canvas 压缩兜底
 *
 * 1. 按容器实测尺寸 × 设备像素比向 /uploads/thumb/urls 换取处理后的地址
 *    （本地存储走后端压缩、OSS/COS 走各自图片处理），大图不再由浏览器硬缩放；
 * 2. 服务端取不到（外链不支持、data:/blob:、接口异常）或处理地址加载失败时，
 *    回落离屏 canvas 重采样，保证任何来源的图片都不出现锯齿。
 */

import { onBeforeUnmount, onMounted, onUpdated, ref, watch, type Ref } from 'vue'
import { resolveAssetUrl } from '@/utils/asset'
import { compressImage } from '@/utils/image-compress'
import { canUseServerThumb, isServerThumbUrl, requestThumbUrl } from '@/utils/image-url'

interface SmartImageOptions {
  /** 原始地址（未拼接资源域名） */
  src: () => string
  /** 容器不可测量时的兜底显示尺寸（CSS px） */
  width: number
  height: number
  quality?: number
  /**
   * 容器不可测量时是否直接用原图。
   * 原生 img 若按原始比例自适应高度，量不到高度就按兜底尺寸裁切会变形，这种场景必须开启。
   */
  requireMeasure?: boolean
  /** 强制走前端 canvas 重采样，不请求服务端缩略图 */
  canvasOnly?: boolean
}

interface SmartImageResult {
  rootRef: Ref<HTMLElement | null>
  displayUrl: Ref<string>
  /** 处理后的地址加载失败时调用，改为 canvas 兜底 */
  handleLoadError: () => void
}

function pixelRatio(): number {
  const ratio = window.devicePixelRatio || 1
  return Number.isFinite(ratio) ? Math.min(Math.max(ratio, 1), 3) : 1
}

export function useSmartImage(options: SmartImageOptions): SmartImageResult {
  const rootRef = ref<HTMLElement | null>(null)
  const displayUrl = ref('')
  const box = ref({ width: options.width, height: options.height })

  let observer: ResizeObserver | null = null
  let observed: HTMLElement | null = null
  let mounted = false
  let measured = false
  let token = 0
  let loadedSrc = ''
  let forceCanvas = false

  const measure = () => {
    const el = rootRef.value
    if (!el) return
    // getBoundingClientRect 反映真实视觉尺寸（含 zoom / transform）
    const rect = el.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return
    measured = true
    const width = Math.round(rect.width)
    const height = Math.round(rect.height)
    if (Math.abs(width - box.value.width) > 1 || Math.abs(height - box.value.height) > 1) {
      box.value = { width, height }
    }
  }

  const attach = () => {
    const el = rootRef.value
    if (el === observed) {
      measure()
      return
    }
    observer?.disconnect()
    observed = el
    if (el && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(measure)
      observer.observe(el)
    }
    measure()
  }

  const load = async () => {
    const current = ++token
    const raw = (options.src() || '').trim()
    if (raw !== loadedSrc) {
      loadedSrc = raw
      forceCanvas = false
      displayUrl.value = ''
    }
    if (!raw) return
    if (!options.canvasOnly && isServerThumbUrl(raw) && !forceCanvas) {
      displayUrl.value = resolveAssetUrl(raw)
      return
    }
    if (options.requireMeasure && !measured) {
      displayUrl.value = resolveAssetUrl(raw)
      return
    }

    const { width, height } = box.value
    let url: string | null = null
    if (!options.canvasOnly && !forceCanvas && canUseServerThumb(raw)) {
      const ratio = pixelRatio()
      url = await requestThumbUrl(raw, width * ratio, height * ratio)
      if (current !== token) return
    }
    if (!url) {
      url = await compressImage(resolveAssetUrl(raw), width, height, options.quality ?? 0.92)
      if (current !== token) return
    }
    displayUrl.value = url ? resolveAssetUrl(url) : ''
  }

  const handleLoadError = () => {
    if (!displayUrl.value || !loadedSrc) return
    // 服务端缩略图失败后先清空失效地址，以加载中占位等待 canvas 兜底完成，
    // 避免失败地址继续停留在画面上显示“加载失败”
    if (forceCanvas) return
    forceCanvas = true
    displayUrl.value = ''
    void load()
  }

  onMounted(() => {
    mounted = true
    attach()
    void load()
  })
  onUpdated(attach)
  onBeforeUnmount(() => {
    observer?.disconnect()
    observer = null
    observed = null
  })

  watch([options.src, box], () => {
    if (mounted) void load()
  })

  return { rootRef, displayUrl, handleLoadError }
}
