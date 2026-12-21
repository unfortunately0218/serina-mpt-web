/**
 * 站点信息状态管理
 *
 * 标题、Logo、备案号、底部作者均可在系统配置中修改，登录页/侧边栏/顶栏/页面底部统一从这里读取。
 */
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { fetchSiteInfo } from '@/api/auth'
import { siteTitle } from '@/utils/site-info'
import type { FastEnterConfig } from '@/types/config'

export const useSiteStore = defineStore('siteStore', () => {
  const title = siteTitle
  const logoUrl = ref('')
  const icp = ref('')
  const policeRecord = ref('')
  const author = ref('')
  const backendVersion = ref('')
  const copyrightZh = ref('')
  const copyrightEn = ref('')
  /** 后台配置的快速入口，未配置时为 null（使用内置默认值） */
  const fastEnter = ref<FastEnterConfig | null>(null)
  const loaded = ref(false)

  let pending: Promise<void> | null = null

  const apply = (info: Api.Auth.SiteInfo) => {
    if (info.title?.trim()) title.value = info.title.trim()
    logoUrl.value = info.logoUrl?.trim() ?? ''
    icp.value = info.icp?.trim() ?? ''
    policeRecord.value = info.policeRecord?.trim() ?? ''
    author.value = info.author?.trim() ?? ''
    backendVersion.value = info.backendVersion?.trim() ?? ''
    copyrightZh.value = info.copyrightZh?.trim() ?? ''
    copyrightEn.value = info.copyrightEn?.trim() ?? ''
    fastEnter.value = info.fastEnter ?? null
  }

  /** 加载站点信息（并发调用复用同一个请求） */
  const load = async (force = false) => {
    if (loaded.value && !force) return
    if (pending) return pending
    pending = (async () => {
      try {
        const info = await fetchSiteInfo()
        if (info) {
          apply(info)
          loaded.value = true
        }
      } catch {
        // 获取失败时保留内置默认值，不影响页面使用
      } finally {
        pending = null
      }
    })()
    return pending
  }

  const policeRecordUrl = computed(() => {
    const code = policeRecord.value.match(/\d{10,}/)?.[0]
    return code
      ? `https://beian.mps.gov.cn/#/query/webSearch?code=${code}`
      : 'https://beian.mps.gov.cn/'
  })

  return {
    title,
    logoUrl,
    icp,
    policeRecord,
    policeRecordUrl,
    author,
    backendVersion,
    copyrightZh,
    copyrightEn,
    fastEnter,
    loaded,
    load
  }
})
