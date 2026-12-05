/**
 * Remix Icon 图标名与图标数据加载
 *
 * 图标名来自 Iconify 的集合元数据，图标数据按批拉取后注册到 @iconify/vue，
 * 避免图标网格逐个图标请求接口。
 */
import { addCollection } from '@iconify/vue'

const API_BASE = 'https://api.iconify.design'
const BATCH_SIZE = 100

/** 网络不可用时的常用图标，保证选择器仍可操作 */
const FALLBACK_NAMES = [
  'home-4-line',
  'dashboard-3-line',
  'shopping-bag-line',
  'shopping-bag-2-line',
  'file-list-3-line',
  'bar-chart-2-line',
  'line-chart-line',
  'pie-chart-line',
  'stack-line',
  'rss-line',
  'bill-line',
  'user-3-line',
  'user-line',
  'settings-3-line',
  'refresh-line',
  'search-line',
  'menu-2-fill',
  'function-line',
  'calendar-line',
  'time-line',
  'arrow-left-line',
  'arrow-right-line',
  'download-line',
  'upload-line',
  'file-excel-line',
  'file-pdf-line',
  'image-line',
  'database-2-line',
  'cloud-line',
  'server-line',
  'computer-line',
  'money-cny-circle-line',
  'wallet-3-line',
  'truck-line',
  'store-3-line',
  'price-tag-3-line',
  'box-3-line',
  'archive-line',
  'alert-line',
  'information-line',
  'question-line',
  'lock-line',
  'shield-check-line',
  'mail-line',
  'message-2-line',
  'notification-3-line',
  'star-line',
  'heart-line',
  'bookmark-line',
  'links-line',
  'external-link-line',
  'add-line',
  'subtract-line',
  'close-line',
  'check-line',
  'edit-line',
  'delete-bin-line',
  'eye-line',
  'filter-3-line',
  'list-check',
  'apps-2-line',
  'grid-line',
  'layout-grid-line',
  'window-line',
  'rocket-line',
  'lightbulb-line',
  'flashlight-line',
  'fire-line',
  'award-line',
  'trophy-line',
  'map-pin-line',
  'compass-3-line',
  'global-line',
  'link',
  'code-line',
  'terminal-line',
  'bug-line',
  'tools-line',
  'equalizer-line',
  'history-line',
  'loop-left-line',
  'play-circle-line',
  'pause-circle-line',
  'stop-circle-line',
  'more-2-line',
  'drag-move-line',
  'arrow-up-line',
  'arrow-down-line'
]

export interface RemixIconCollection {
  categories: Record<string, string[]>
  all: string[]
}

const loadedIconNames = new Set<string>()
let collectionPromise: Promise<RemixIconCollection> | null = null

const fallbackCollection = (): RemixIconCollection => ({
  categories: { 常用: FALLBACK_NAMES },
  all: [...FALLBACK_NAMES]
})

async function fetchCollection(): Promise<RemixIconCollection> {
  try {
    const response = await fetch(`${API_BASE}/collection?prefix=ri`)
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const data = (await response.json()) as {
      categories?: Record<string, string[]>
      uncategorized?: string[]
    }
    const categories = data.categories ?? {}
    const all = Object.values(categories).flat().concat(data.uncategorized ?? [])
    if (!all.length) throw new Error('empty collection')
    return { categories, all: Array.from(new Set(all)) }
  } catch {
    return fallbackCollection()
  }
}

/** 加载图标分类与名称（同一页面只请求一次） */
export function loadRemixIconCollection(): Promise<RemixIconCollection> {
  if (!collectionPromise) collectionPromise = fetchCollection()
  return collectionPromise
}

async function fetchIconBatch(names: string[]): Promise<void> {
  const response = await fetch(`${API_BASE}/ri.json?icons=${names.join(',')}`)
  if (!response.ok) return
  const data = await response.json()
  if (data?.icons && Object.keys(data.icons).length) {
    addCollection(data)
    names.forEach((name) => loadedIconNames.add(name))
  }
}

/** 按批拉取图标数据并注册，已加载的图标不会重复请求 */
export async function ensureRemixIcons(names: string[]): Promise<void> {
  const pending = names.filter((name) => !loadedIconNames.has(name))
  if (!pending.length) return

  const batches: string[][] = []
  for (let i = 0; i < pending.length; i += BATCH_SIZE) {
    batches.push(pending.slice(i, i + BATCH_SIZE))
  }
  await Promise.allSettled(batches.map((batch) => fetchIconBatch(batch)))
}
