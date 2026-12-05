import { defineStore } from 'pinia'
import { ref } from 'vue'

/** 缓存页面数据过期标记：只刷新离开期间发生过变化的页面，避免切页签时无差别刷新。 */
export const PAGE_STALE_KEYS = {
  productList: 'product-list',
  compassMonitorList: 'compass-monitor-list',
  compassAnalysis: 'compass-analysis'
} as const

export const usePageStaleStore = defineStore('pageStaleStore', () => {
  const keys = ref<string[]>([])

  const mark = (key: string) => {
    if (!keys.value.includes(key)) keys.value.push(key)
  }

  const consume = (key: string) => {
    const index = keys.value.indexOf(key)
    if (index === -1) return false
    keys.value.splice(index, 1)
    return true
  }

  const clear = (key: string) => {
    keys.value = keys.value.filter((item) => item !== key)
  }

  return { keys, mark, consume, clear }
})
