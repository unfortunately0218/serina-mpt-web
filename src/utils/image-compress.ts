/**
 * 前端 canvas 缩略图压缩
 *
 * 列表里几十像素的商品图如果直接让浏览器缩放 400+ 像素的原图，边缘会出现明显锯齿；
 * 这里先用离屏 canvas 按屏幕像素比重采样到目标显示尺寸（cover 裁剪，不变形），
 * 再以 dataURL 交给 <img> 显示，避免浏览器二次粗暴缩放。
 *
 * 跨域图片若未开放 CORS，canvas 导出会抛 SecurityError，此时回退原图，不影响展示。
 */

const cache = new Map<string, Promise<string>>()
const MAX_CACHE_ENTRIES = 600

function clampPixelRatio(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 1
  return Math.min(Math.max(value, 1), 3)
}

function renderThumb(src: string, width: number, height: number, quality: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.decoding = 'async'
    img.onload = () => {
      try {
        const sourceWidth = img.naturalWidth || img.width
        const sourceHeight = img.naturalHeight || img.height
        if (!sourceWidth || !sourceHeight) {
          resolve(src)
          return
        }

        // 1) 先按目标比例从原图居中裁剪，保持商品主体不变形
        const scale = Math.max(width / sourceWidth, height / sourceHeight)
        const cropWidth = Math.max(1, Math.round(width / scale))
        const cropHeight = Math.max(1, Math.round(height / scale))
        const sx = Math.round((sourceWidth - cropWidth) / 2)
        const sy = Math.round((sourceHeight - cropHeight) / 2)

        const cropCanvas = document.createElement('canvas')
        cropCanvas.width = cropWidth
        cropCanvas.height = cropHeight
        const cropCtx = cropCanvas.getContext('2d')
        if (!cropCtx) {
          resolve(src)
          return
        }
        cropCtx.imageSmoothingEnabled = true
        cropCtx.imageSmoothingQuality = 'high'
        cropCtx.drawImage(img, sx, sy, cropWidth, cropHeight, 0, 0, cropWidth, cropHeight)

        // 2) 逐级减半，避免一次缩到 1/10 尺寸时的锯齿（浏览器单次缩放的经典做法）
        let source: HTMLCanvasElement = cropCanvas
        let currentWidth = cropWidth
        let currentHeight = cropHeight
        while (currentWidth >= width * 2 && currentHeight >= height * 2) {
          const nextWidth = Math.max(width, Math.round(currentWidth / 2))
          const nextHeight = Math.max(height, Math.round(currentHeight / 2))
          const step = document.createElement('canvas')
          step.width = nextWidth
          step.height = nextHeight
          const stepCtx = step.getContext('2d')
          if (!stepCtx) break
          stepCtx.imageSmoothingEnabled = true
          stepCtx.imageSmoothingQuality = 'high'
          stepCtx.drawImage(source, 0, 0, currentWidth, currentHeight, 0, 0, nextWidth, nextHeight)
          source = step
          currentWidth = nextWidth
          currentHeight = nextHeight
        }

        // 3) 输出目标尺寸
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(width))
        canvas.height = Math.max(1, Math.round(height))
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(src)
          return
        }
        // 商品图多为白底，JPEG 需要先铺白，避免透明区域变黑
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(source, 0, 0, currentWidth, currentHeight, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', quality))
      } catch {
        // 跨域未授权等情况：直接用原图
        resolve(src)
      }
    }
    img.onerror = () => reject(new Error('image load failed'))
    img.src = src
  })
}

/**
 * 取压缩后的缩略图 dataURL。
 *
 * @param src    图片地址（需已解析成可请求地址）
 * @param width  显示宽度（CSS px）
 * @param height 显示高度（CSS px），决定裁剪比例
 * @param quality JPEG 质量，默认 0.92
 */
export function compressImage(src: string, width: number, height: number, quality = 0.92): Promise<string> {
  if (!src) return Promise.resolve('')
  const ratio = clampPixelRatio(window.devicePixelRatio || 1)
  const targetWidth = Math.max(1, Math.round(width * ratio))
  const targetHeight = Math.max(1, Math.round(height * ratio))
  const key = `${src}|${targetWidth}x${targetHeight}|${quality}`

  const hit = cache.get(key)
  if (hit) return hit

  const task = renderThumb(src, targetWidth, targetHeight, quality).catch(() => src)
  cache.set(key, task)
  if (cache.size > MAX_CACHE_ENTRIES) {
    const oldest = cache.keys().next().value
    if (oldest) cache.delete(oldest)
  }
  return task
}
