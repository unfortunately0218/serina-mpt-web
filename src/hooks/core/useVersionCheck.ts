import { ElButton, ElNotification } from 'element-plus'
import { h, onBeforeUnmount, onMounted } from 'vue'
import { $t } from '@/locales'

const CHECK_INTERVAL = 5 * 60 * 1000

let timer: number | null = null
let started = false
let notified = false

function getVersionUrl(): string {
  const base = import.meta.env.BASE_URL || '/'
  return `${base.endsWith('/') ? base : `${base}/`}version.json`
}

async function fetchDeployedBuildId(): Promise<string | null> {
  try {
    const response = await fetch(`${getVersionUrl()}?t=${Date.now()}`, { cache: 'no-store' })
    if (!response.ok) return null
    const data = (await response.json()) as { buildId?: unknown }
    return typeof data.buildId === 'string' ? data.buildId : null
  } catch {
    return null
  }
}

function notifyUpdate(): void {
  ElNotification({
    title: $t('page.shared.newVersionTitle'),
    message: h('div', { style: 'display:flex;align-items:center;gap:12px;flex-wrap:wrap' }, [
      h(
        'span',
        { style: 'font-size:13px;line-height:1.6' },
        $t('page.shared.newVersionMessage')
      ),
      h(
        ElButton,
        {
          type: 'primary',
          size: 'small',
          onClick: () => window.location.reload()
        },
        () => $t('page.shared.refreshNow')
      )
    ]),
    type: 'info',
    duration: 0,
    position: 'bottom-right'
  })
}

/** 生产环境轮询 version.json，检测到新构建后提示刷新 */
export function useVersionCheck(): void {
  if (started || import.meta.env.DEV) return
  started = true

  const check = async () => {
    if (notified) return
    const deployedBuildId = await fetchDeployedBuildId()
    if (!deployedBuildId || deployedBuildId === __APP_BUILD_ID__) return

    notified = true
    if (timer !== null) {
      window.clearInterval(timer)
      timer = null
    }
    notifyUpdate()
  }

  const onVisibilityChange = () => {
    if (document.visibilityState === 'visible') check()
  }

  onMounted(() => {
    check()
    timer = window.setInterval(check, CHECK_INTERVAL)
    document.addEventListener('visibilitychange', onVisibilityChange)
  })

  onBeforeUnmount(() => {
    if (timer !== null) window.clearInterval(timer)
    document.removeEventListener('visibilitychange', onVisibilityChange)
  })
}
