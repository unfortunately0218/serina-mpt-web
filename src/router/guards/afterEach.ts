import { nextTick } from 'vue'
import { useSettingStore } from '@/store/modules/setting'
import { useUserStore } from '@/store/modules/user'
import { Router, RouteLocationNormalized } from 'vue-router'
import NProgress from 'nprogress'
import { useCommon } from '@/hooks/core/useCommon'
import { loadingService } from '@/utils/ui'
import { formatMenuTitle } from '@/utils/router'
import { getPendingLoading, resetPendingLoading } from './beforeEach'

/** 页面访问埋点：合并快速连续跳转，仅登录后上报，失败静默 */
let pageViewTimer: ReturnType<typeof setTimeout> | null = null
let lastReportedPath = ''
let lastReportedAt = 0

function schedulePageViewReport(to: RouteLocationNormalized) {
  const userStore = useUserStore()
  if (!userStore.isLogin || !userStore.accessToken) return
  if (!to.matched.length || to.meta.isFullPage) return
  const path = to.path
  if (!path || path === '/') return
  if (path === lastReportedPath && Date.now() - lastReportedAt < 3000) return

  if (pageViewTimer) clearTimeout(pageViewTimer)
  pageViewTimer = setTimeout(() => {
    pageViewTimer = null
    if (!userStore.isLogin || !userStore.accessToken) return
    lastReportedPath = path
    lastReportedAt = Date.now()
    const title = formatMenuTitle(String(to.meta.title || ''))
    import('@/api/operation-log')
      .then(({ reportPageView }) => reportPageView({ path, title }))
      .catch(() => {})
  }, 500)
}

/** 路由全局后置守卫 */
export function setupAfterEachGuard(router: Router) {
  const { scrollToTop } = useCommon()

  router.afterEach((to) => {
    scrollToTop()
    schedulePageViewReport(to)

    // 关闭进度条
    const settingStore = useSettingStore()
    if (settingStore.showNprogress) {
      NProgress.done()
      // 确保进度条完全移除，避免残影
      setTimeout(() => {
        NProgress.remove()
      }, 600)
    }

    // 关闭 loading 效果
    if (getPendingLoading()) {
      nextTick(() => {
        loadingService.hideLoading()
        resetPendingLoading()
      })
    }
  })
}
