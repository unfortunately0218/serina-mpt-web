/**
 * 全局 Loading 加载管理模块
 *
 * 使用环形 spinner（.spinner-ring），背景跟随明暗主题：
 * 亮色为半透白，暗色为半透黑。
 */

const MASK_CLASS = 'app-spinkit-mask'

let maskEl: HTMLElement | null = null
let previousBodyOverflow = ''

const createMask = (): HTMLElement => {
  const mask = document.createElement('div')
  mask.className = MASK_CLASS
  mask.setAttribute('role', 'status')
  mask.setAttribute('aria-live', 'polite')
  mask.innerHTML = `
    <div class="spinner-ring" aria-hidden="true"></div>
  `
  return mask
}

export const loadingService = {
  /**
   * 显示 loading
   * @returns 关闭 loading 的函数
   */
  showLoading(): () => void {
    if (!maskEl) {
      previousBodyOverflow = document.body.style.overflow
      maskEl = createMask()
      document.body.appendChild(maskEl)
      document.body.style.overflow = 'hidden'
    }
    return () => this.hideLoading()
  },

  /**
   * 隐藏 loading
   */
  hideLoading(): void {
    if (maskEl) {
      maskEl.remove()
      maskEl = null
      document.body.style.overflow = previousBodyOverflow
    }
  }
}
