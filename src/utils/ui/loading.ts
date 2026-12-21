/**
 * 全局 Loading 加载管理模块
 *
 * 使用品牌 Logo 路径动画 + 小圆环 spinner，背景跟随明暗主题：
 * 亮色为半透白，暗色为半透黑。
 */
import serinaLoadingLogoSvg from '@/assets/svg/serina-loading-logo.svg?raw'

const MASK_CLASS = 'app-spinkit-mask'
const MIN_VISIBLE_MS = 1600
const INTRO_FALLBACK_MS = 2200

let maskEl: HTMLElement | null = null
let hideTimer: ReturnType<typeof setTimeout> | null = null
let shownAt = 0
let previousBodyOverflow = ''
let introPromise: Promise<void> = Promise.resolve()

const createMask = (): HTMLElement => {
  const mask = document.createElement('div')
  mask.className = MASK_CLASS
  mask.setAttribute('role', 'status')
  mask.setAttribute('aria-live', 'polite')
  mask.innerHTML = `
    <div class="app-loading">
      ${serinaLoadingLogoSvg}
      <div class="app-loading__spinner" aria-hidden="true"></div>
    </div>
  `
  return mask
}

const createIntroPromise = (mask: HTMLElement): Promise<void> => {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return Promise.resolve()
  }
  const paths = Array.from(mask.querySelectorAll<SVGPathElement>('.app-loading__path'))
  if (paths.length === 0) return Promise.resolve()
  return new Promise((resolve) => {
    let pending = paths.length
    let settled = false
    const done = () => {
      if (settled) return
      settled = true
      clearTimeout(fallbackTimer)
      resolve()
    }
    const fallbackTimer = setTimeout(done, INTRO_FALLBACK_MS)
    paths.forEach((path) => {
      path.addEventListener('animationend', (event) => {
        if (event.animationName !== 'app-loading-path-fill') return
        pending -= 1
        if (pending <= 0) done()
      })
    })
  })
}

const removeMask = (): void => {
  if (hideTimer) {
    clearTimeout(hideTimer)
    hideTimer = null
  }
  if (maskEl) {
    maskEl.remove()
    maskEl = null
    document.body.style.overflow = previousBodyOverflow
  }
}

export const loadingService = {
  /**
   * 显示 loading
   * @returns 关闭 loading 的函数
   */
  showLoading(): () => void {
    if (hideTimer) {
      clearTimeout(hideTimer)
      hideTimer = null
    }
    if (!maskEl) {
      shownAt = Date.now()
      previousBodyOverflow = document.body.style.overflow
      maskEl = createMask()
      document.body.appendChild(maskEl)
      document.body.style.overflow = 'hidden'
      introPromise = createIntroPromise(maskEl)
    }
    return () => this.hideLoading()
  },

  /**
   * 等待 Logo 路径动画播放完成
   */
  waitForIntro(): Promise<void> {
    return introPromise
  },

  /**
   * 隐藏 loading
   *
   * 保证 Logo 路径动画完整播放并展示小圆环后再移除遮罩。
   */
  hideLoading(): void {
    if (!maskEl) return
    const remaining = MIN_VISIBLE_MS - (Date.now() - shownAt)
    if (remaining > 0) {
      if (!hideTimer) {
        hideTimer = setTimeout(removeMask, remaining)
      }
      return
    }
    removeMask()
  }
}
