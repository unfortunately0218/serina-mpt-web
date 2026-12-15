import { computed, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import {
  fetchAikucunCatalog,
  fetchAikucunConfig,
  fetchAikucunUploadPlan,
  publishAikucun,
  publishAikucunBatch,
  type AikucunForbiddenCheckResult,
  type AikucunImageResult,
  type AikucunOverrides,
  type AikucunPublishResult
} from '@/api/aikucun'
import { fetchProductDetail } from '@/api/product'
import { uploadByChunks } from '@/utils/chunkUpload'
import { resolveAssetUrl } from '@/utils/asset'

type DialogProps = { visible: boolean; productIds: number[] }
type DialogEmit = {
  (e: 'update:visible', v: boolean): void
  (e: 'published'): void
}

export const useAikucunPublish = (props: DialogProps, emit: DialogEmit) => {
  const router = useRouter()
  const { t } = useI18n()

  interface CatalogNode {
    value: string
    label: string
    children: CatalogNode[]
  }

  interface PlanEntry {
    productId: number
    osn: string
    productName: string
    images: AikucunImageResult[]
    check: AikucunForbiddenCheckResult | null
    loading: boolean
    error: string
    result: AikucunPublishResult | null
  }

  /** 平台下拉数据形状未知（数组/树、字段名不固定），防御性归一化 */
  const normalizeNodes = (raw: unknown): CatalogNode[] => {
    if (!Array.isArray(raw)) return []
    return raw.map((item) => {
      const n = (item || {}) as Record<string, any>
      const value = String(
        n.productTypeCode ?? n.code ?? n.categoryCode ?? n.brandId ?? n.value ?? n.id ?? ''
      )
      const label = String(
        n.productTypeName ?? n.brandName ?? n.categoryName ?? n.name ?? n.label ?? n.title ?? value
      )
      const childrenRaw = n.children ?? n.childList ?? n.childrenList
      return {
        value,
        label,
        children: Array.isArray(childrenRaw) ? normalizeNodes(childrenRaw) : []
      }
    })
  }

  // ---------- 状态 ----------
  const visible = computed({
    get: () => props.visible,
    set: (v) => emit('update:visible', v)
  })

  const plans = ref<PlanEntry[]>([])
  const planLoading = ref(false)
  const planError = ref('')
  const publishing = ref(false)
  const publishSuccessCount = ref(0)
  const publishFinished = computed(() => publishSuccessCount.value > 0)
  const totalPlanImages = computed(() =>
    plans.value.reduce((sum, entry) => sum + entry.images.length, 0)
  )

  const configMissing = ref(false)
  const configMessage = ref('')

  const brandOptions = ref<CatalogNode[]>([])
  const categoryRoots = ref<CatalogNode[]>([])
  const productTypeOptions = ref<CatalogNode[]>([])
  const catalogFailed = ref(false)
  const catalogLoading = ref(false)

  const catL1 = ref('')
  const catL2 = ref('')
  const catL3 = ref('')
  /** 三级叶子类目：由 descendant 接口按二级 categoryCode 拉取 */
  const catL3Options = ref<CatalogNode[]>([])
  const descendantLoading = ref(false)

  /** 平台必填基本属性（propertyType=0 且 required）及其输入值 */
  interface PlatformProp {
    code: string
    name: string
    inputType: number
    options: Array<{ label: string; value: string }>
  }
  const basicProps = ref<PlatformProp[]>([])
  /** 输入框为 string、多选为 string[]，统一 any 以兼容两类控件 */
  const basicValues = ref<Record<string, any>>({})

  /** 性别/单位/原产国默认值（来自系统配置）；季节默认取商品 seasons */
  const defaultGender = ref('')
  const defaultUnit = ref('')
  const defaultOriginCountry = ref('')
  const seasonsDefault = ref('')

  /** 尺码图：单选已有详情图 id 或手动上传 key（二选一，可空） */
  const sizeImageImageId = ref<number | undefined>(undefined)
  const sizeImageKey = ref('')
  const sizeUploading = ref(false)
  const sizeProgress = ref(0)
  const sizeFileInput = ref<HTMLInputElement>()

  const publishParams = ref({
    brandId: '',
    categoryCode: '',
    productTypeCode: '',
    /** 成分/面料：固定必填 */
    material: '',
    sevenDayReturn: 3,
    exchangeGoods: false
  })

  const colorOptions = ref<string[]>([])
  /** 颜色 -> 代表图（该颜色第一个货号的第 1 张图），用于卡片式多选 */
  const colorImages = ref<Record<string, string>>({})
  /** 本次上传的颜色（空 = 全部颜色） */
  const uploadColors = ref<string[]>([])
  const colorMsn = ref<Record<string, string>>({})

  watch(colorOptions, (cols) => {
    const m = { ...colorMsn.value }
    cols.forEach((c) => {
      if (!(c in m)) m[c] = ''
    })
    colorMsn.value = m
  })

  /** categories 一次返回一二级，二级为一级 children */
  const catL2Options = computed(
    () => categoryRoots.value.find((n) => n.value === catL1.value)?.children || []
  )

  const sceneLabel = (scene?: string | null) => {
    if (scene === 'mainpic') return t('page.productAikucunPublish.mainImage')
    if (scene === 'detailpic') return t('page.productAikucunPublish.detailImage')
    return scene || t('page.productAikucunPublish.image')
  }

  const findImageHit = (entry: PlanEntry, im: AikucunImageResult) =>
    entry.check?.imageHits?.find((hit) => hit.localUrl === im.localUrl)

  const imageCheckClass = (entry: PlanEntry, im: AikucunImageResult) => {
    if (!entry.check) return 'is-pending'
    const hit = findImageHit(entry, im)
    return hit && hit.hits.length ? 'is-hit' : 'is-pass'
  }

  const imageCheckText = (entry: PlanEntry, im: AikucunImageResult) => {
    if (!entry.check) return t('page.productAikucunPublish.pendingCheck')
    const hit = findImageHit(entry, im)
    if (hit?.hits.length)
      return t('page.productAikucunPublish.hitsFound', { hits: hit.hits.join('、') })
    return t('page.productAikucunPublish.imageCheckPassed')
  }

  /** 即时检查未通过时禁止发布，避免生成一次必然失败的发布记录 */
  const planBlocked = computed(() =>
    plans.value.some((entry) => entry.check && !entry.check.passed)
  )

  /** 尺码图候选：将上传的详情图（sceneName=detailpic 且带 id），按 id 去重 */
  const sizeImageCandidates = computed(() => {
    const styleLevel: Array<{ id: number; localUrl: string }> = []
    const byColor = new Map<string, Array<{ id: number; localUrl: string }>>()
    const seenIds = new Set<number>()

    plans.value.forEach((entry) => {
      entry.images.forEach((im) => {
        if (im.sceneName === 'detailpic' && im.id != null && !seenIds.has(im.id)) {
          seenIds.add(im.id)
          const item = { id: im.id, localUrl: im.localUrl }
          if (!im.msn) {
            styleLevel.push(item)
          } else {
            const arr = byColor.get(im.msn) || []
            arr.push(item)
            byColor.set(im.msn, arr)
          }
        }
      })
    })
    if (styleLevel.length) return styleLevel
    const firstColor = byColor.values().next().value
    return firstColor || []
  })

  /**
   * 可发布类目（merchant.category.list）返回扁平行：
   * [{brandId, brandName, categoryOneCode, categoryOneName, categoryTwoCode, categoryTwoName}, ...]
   * 聚合为 一级→二级 树，跳过一级编码为空的行，二级按编码去重。
   */
  const normalizeCategoryRows = (raw: unknown): CatalogNode[] => {
    if (!Array.isArray(raw)) return []
    const l1Map = new Map<string, CatalogNode>()
    raw.forEach((item) => {
      const n = (item || {}) as Record<string, any>
      const l1Code = String(n.categoryOneCode ?? n.categoryOne ?? '')
      if (!l1Code) return
      const l1Name = String(n.categoryOneName ?? n.categoryOneName ?? '')
      let l1 = l1Map.get(l1Code)
      if (!l1) {
        l1 = { value: l1Code, label: l1Name || l1Code, children: [] }
        l1Map.set(l1Code, l1)
      }
      const l2Code = String(n.categoryTwoCode ?? n.categoryTwo ?? '')
      if (l2Code && !l1.children.some((c) => c.value === l2Code)) {
        const l2Name = String(n.categoryTwoName ?? n.categoryTwoName ?? '')
        l1.children.push({ value: l2Code, label: l2Name || l2Code, children: [] })
      }
    })
    return Array.from(l1Map.values())
  }

  /**
   * descendant 返回的根节点是「二级类目自己」、children 才是三级叶子；
   * 提取所有叶子（兼容接口直接返回三级数组的情况），下拉只展示真实三级类目。
   */
  const normalizeDescendantRows = (raw: unknown): CatalogNode[] => {
    const roots = normalizeNodes(raw)
    const out: CatalogNode[] = []
    const walk = (nodes: CatalogNode[]) => {
      nodes.forEach((n) => {
        if (n.children.length) walk(n.children)
        else if (n.value) out.push(n)
      })
    }
    roots.forEach((r) => {
      if (r.children.length) walk(r.children)
      else if (r.value) out.push(r)
    })
    return out
  }

  /** properties 返回形状防御性归一化：只保留 propertyType=0 且 required 的基本属性 */
  const normalizeProps = (raw: unknown): PlatformProp[] => {
    if (!Array.isArray(raw)) return []
    const out: PlatformProp[] = []
    raw.forEach((item) => {
      const n = (item || {}) as Record<string, any>
      const pt = n.propertyType ?? n.propType
      const isBasic = pt === 0 || pt === '0' || pt === undefined
      const req = n.required ?? n.isRequired
      const isRequired = req === true || req === 1 || req === '1'
      if (!isBasic || !isRequired) return
      const code = String(n.propertyCode ?? n.code ?? n.propCode ?? '')
      const pName = String(n.propertyName ?? n.name ?? n.propName ?? '')
      const optsRaw = n.propertyValues ?? n.options ?? n.values ?? n.itemList ?? n.propValues ?? []
      out.push({
        code,
        name: pName,
        inputType: Number(n.inputType ?? n.input_type ?? 1) || 1,
        options: Array.isArray(optsRaw)
          ? optsRaw.map((o: any) => ({
              label: String(o.propertyValue ?? o.label ?? o.name ?? o.value ?? ''),
              value: String(o.propertyValue ?? o.label ?? o.name ?? o.value ?? '')
            }))
          : []
      })
    })
    return out
  }

  /** 属性默认值预填：季节取商品 seasons；性别/单位/原产国取系统配置 */
  const applyPropDefaults = (list: PlatformProp[]) => {
    list.forEach((p) => {
      if (basicValues.value[p.code] !== undefined) return
      const name = p.name || ''
      if (name.includes('季节') || p.code === 'P1004')
        basicValues.value[p.code] = seasonsDefault.value
      else if (name.includes('性别') && defaultGender.value)
        basicValues.value[p.code] = defaultGender.value
      else if (name.includes('单位') && defaultUnit.value)
        basicValues.value[p.code] = defaultUnit.value
      else if (name.includes('原产国') && defaultOriginCountry.value) {
        basicValues.value[p.code] = defaultOriginCountry.value
      }
    })
  }

  const onCatL1Change = () => {
    catL2.value = ''
    catL3.value = ''
    catL3Options.value = []
    productTypeOptions.value = []
    basicProps.value = []
    publishParams.value.categoryCode = ''
  }

  /** 选二级：拉三级叶子类目（descendant） */
  const onCatL2Change = async (code: string) => {
    catL3.value = ''
    catL3Options.value = []
    productTypeOptions.value = []
    basicProps.value = []
    publishParams.value.categoryCode = ''
    if (!code) return
    descendantLoading.value = true
    try {
      const res = await fetchAikucunCatalog('descendant', { categoryCode: code })
      catL3Options.value = normalizeDescendantRows(res)
    } catch {
      catL3Options.value = []
    } finally {
      descendantLoading.value = false
    }
  }

  /** 选三级叶子：并发拉商品类型（带三级 categoryCode）与类目必填属性 */
  const onCatL3Change = async (code: string) => {
    productTypeOptions.value = []
    basicProps.value = []
    basicValues.value = {}
    publishParams.value.categoryCode = code || ''
    if (!code) return
    try {
      const [pt, propsRes] = await Promise.all([
        fetchAikucunCatalog('productTypes', { categoryCode: code }),
        fetchAikucunCatalog('properties', { categoryCode: code })
      ])
      productTypeOptions.value = normalizeNodes(pt)
      basicProps.value = normalizeProps(propsRes)
      applyPropDefaults(basicProps.value)
    } catch {
      // 拦截器已提示
    }
  }

  /** 点选卡片：切回 imageId 模式并清掉手动上传 key（二选一互斥） */
  const onPickSizeImageId = (id: number) => {
    sizeImageImageId.value = id
    sizeImageKey.value = ''
  }

  /** 清除尺码图选择（可空） */
  const onClearSizeImage = () => {
    sizeImageImageId.value = undefined
    sizeImageKey.value = ''
  }

  /** 手动上传尺码图：分片上传拿 key */
  const onPickSizeImage = async (e: Event) => {
    const input = e.target as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    sizeUploading.value = true
    sizeProgress.value = 0
    try {
      const res = await uploadByChunks(file, {
        bizType: 'product-image',
        onProgress: (p) => {
          sizeProgress.value = p
        }
      })
      sizeImageKey.value = res.key
      sizeImageImageId.value = undefined
      ElMessage.success(t('page.productAikucunPublish.sizeUploaded'))
    } catch {
      ElMessage.error(t('page.productAikucunPublish.sizeUploadFailed'))
    } finally {
      sizeUploading.value = false
    }
  }

  // ---------- 数据加载 ----------
  const loadDefaults = async () => {
    try {
      const cfg = await fetchAikucunConfig()
      publishParams.value.brandId = cfg['aikucun.default_brand_id'] || ''
      publishParams.value.categoryCode = cfg['aikucun.default_category_code'] || ''
      publishParams.value.productTypeCode = cfg['aikucun.default_product_type_code'] || ''
      const sd = Number(cfg['aikucun.seven_day_return'])
      if (!Number.isNaN(sd) && cfg['aikucun.seven_day_return'] !== undefined) {
        publishParams.value.sevenDayReturn = sd
      }
      publishParams.value.exchangeGoods = cfg['aikucun.exchange_goods'] === 'true'
      defaultGender.value = cfg['aikucun.default_gender'] || ''
      defaultUnit.value = cfg['aikucun.default_unit'] || ''
      defaultOriginCountry.value = cfg['aikucun.default_origin_country'] || ''
    } catch {
      // 拦截器已提示
    }
  }

  /** 只先拉品牌 + 一二级类目；商品类型/属性待选完三级类目后按需拉取 */
  const loadCatalog = async () => {
    catalogLoading.value = true
    try {
      const [brands, cats] = await Promise.all([
        fetchAikucunCatalog('brands'),
        fetchAikucunCatalog('categories')
      ])
      brandOptions.value = normalizeNodes(brands)
      // 可发布类目为扁平行，专用聚合；品牌仍走通用树归一化
      categoryRoots.value = normalizeCategoryRows(cats)
      catalogFailed.value = false
    } catch {
      catalogFailed.value = true
    } finally {
      catalogLoading.value = false
    }
  }

  /** 商品详情：补名称/货号、颜色映射和季节默认值 */
  const loadProductDetails = async () => {
    const details = await Promise.all(
      props.productIds.map((id) => fetchProductDetail(id).catch(() => null))
    )
    const colors: string[] = []
    const imagesByColor: Record<string, string> = {}
    details.forEach((d, i) => {
      const entry = plans.value.find((p) => p.productId === props.productIds[i])
      if (d && entry) {
        entry.osn = d.product?.osn || ''
        entry.productName = d.product?.name || ''
        const list = d.colors?.length ? d.colors : (d.skus || []).map((s) => s.color)
        list.forEach((c) => {
          if (c && !colors.includes(c)) colors.push(c)
        })
        // 颜色代表图：该颜色第一个货号（msn）的第一张图
        const firstByMsn = new Map<string, string>()
        ;(d.images || []).forEach((img) => {
          if (img.msn && img.url && !firstByMsn.has(img.msn)) firstByMsn.set(img.msn, img.url)
        })
        ;(d.skus || []).forEach((sku) => {
          const msn = sku.msn || ''
          if (sku.color && msn && !imagesByColor[sku.color] && firstByMsn.has(msn)) {
            imagesByColor[sku.color] = firstByMsn.get(msn) as string
          }
        })
      }
    })
    colorImages.value = imagesByColor
    if (details[0]?.product) seasonsDefault.value = details[0].product.seasons || ''
    colorOptions.value = colors
    // 颜色默认全选（不再提供「全部」选项，避免空选与全选语义混淆）
    uploadColors.value = [...colors]
  }

  /** 刷新将上传的图片清单，同时拿到随图返回的即时违禁词检查结果 */
  const refreshPlans = async () => {
    if (!plans.value.length) return
    planLoading.value = true
    planError.value = ''
    // 覆盖项变化后旧的检查结果已不对应当前图片清单
    plans.value.forEach((entry) => {
      entry.check = null
      if (!entry.result?.success) entry.result = null
    })
    const overrides = buildOverrides()
    let firstError = ''
    await Promise.all(
      plans.value.map(async (entry) => {
        entry.loading = true
        entry.error = ''
        try {
          const plan = await fetchAikucunUploadPlan({
            productId: entry.productId,
            overrides
          })
          entry.images = plan.images
          entry.check = plan.forbiddenCheck
        } catch (e: any) {
          entry.images = []
          entry.error = e?.message || t('page.productAikucunPublish.planEntryFailed')
          if (!firstError) firstError = entry.error
          if (entry.error.includes('系统配置') || entry.error.includes('AppID')) {
            configMissing.value = true
            configMessage.value = entry.error
          }
        } finally {
          entry.loading = false
        }
      })
    )
    planError.value = firstError
    planLoading.value = false
  }

  const initPlans = async () => {
    plans.value = props.productIds.map((id) => ({
      productId: id,
      osn: '',
      productName: '',
      images: [],
      check: null,
      loading: true,
      error: '',
      result: null
    }))
    initializing = true
    try {
      await Promise.all([loadProductDetails(), refreshPlans()])
    } finally {
      initializing = false
    }
  }

  /** 色号/尺码图变化后防抖刷新将上传的图片清单 */
  let planRefreshTimer: ReturnType<typeof setTimeout> | null = null
  /** 打开弹窗时的初始化赋值（默认颜色全选等）不算用户改动，不触发重复刷新 */
  let initializing = false
  const schedulePlanRefresh = () => {
    if (initializing || !props.visible) return
    if (planLoading.value || publishing.value || publishFinished.value) return
    if (planRefreshTimer) clearTimeout(planRefreshTimer)
    planRefreshTimer = setTimeout(() => {
      planRefreshTimer = null
      void refreshPlans()
    }, 400)
  }

  watch(colorMsn, schedulePlanRefresh, { deep: true })
  watch(uploadColors, schedulePlanRefresh, { deep: true })
  watch([sizeImageImageId, sizeImageKey], schedulePlanRefresh)
  // 成分/基本属性参与文本检查，变化后重新检查
  watch([() => publishParams.value.material, basicValues], schedulePlanRefresh, { deep: true })

  // ---------- 发布 ----------
  const buildOverrides = (): AikucunOverrides => {
    const p = publishParams.value
    const o: AikucunOverrides = {
      sevenDayReturn: p.sevenDayReturn,
      exchangeGoods: p.exchangeGoods
    }
    if (p.brandId) o.brandId = p.brandId
    if (p.categoryCode) o.categoryCode = p.categoryCode
    if (p.productTypeCode) o.productTypeCode = p.productTypeCode
    const msn: Record<string, string> = {}
    Object.entries(colorMsn.value).forEach(([k, v]) => {
      if (k && (v || '').trim()) msn[k] = v.trim()
    })
    if (Object.keys(msn).length) o.colorMsn = msn
    // 全选时不下发 colors（等价于全部颜色，保留颜色为空的规格）
    if (uploadColors.value.length && uploadColors.value.length < colorOptions.value.length) {
      o.colors = [...uploadColors.value]
    }

    // 必填基本属性：先收动态属性（已过滤 P1003），再补固定的成分/面料 P1003，去重
    const materialValue = p.material.trim()
    o.material = materialValue
    const basicProperties: Array<{ code: string; value: string }> = []
    basicProps.value.forEach((bp) => {
      const v = basicValues.value[bp.code]
      const s = Array.isArray(v) ? v.filter(Boolean).join(',') : (v || '').trim()
      if (!s || bp.code === 'P1003') return
      basicProperties.push({ code: bp.code, value: s })
    })
    if (materialValue) basicProperties.push({ code: 'P1003', value: materialValue })
    if (basicProperties.length) o.basicProperties = basicProperties

    // 尺码图：已上传 key 优先，其次平台详情图 imageId
    if (sizeImageKey.value) o.sizeImage = { key: sizeImageKey.value }
    else if (sizeImageImageId.value !== undefined) o.sizeImage = { imageId: sizeImageImageId.value }

    return o
  }

  const applyPublishResult = (r: AikucunPublishResult) => {
    const entry = plans.value.find((p) => p.productId === r.productId)
    if (!entry) return
    entry.result = r
    if (r.forbiddenCheck) entry.check = r.forbiddenCheck
    if (r.imageResults?.length) entry.images = r.imageResults
  }

  const onPublish = async () => {
    if (!publishParams.value.brandId) {
      ElMessage.warning(t('page.productAikucunPublish.selectBrandRequired'))
      return
    }
    if (!catL3.value) {
      ElMessage.warning(t('page.productAikucunPublish.selectCategoryRequired'))
      return
    }
    if (!publishParams.value.productTypeCode) {
      ElMessage.warning(t('page.productAikucunPublish.selectProductTypeRequired'))
      return
    }
    const seasonProp = basicProps.value.find((p) => p.code === 'P1004' || p.name.includes('季节'))
    if (seasonProp && !basicValues.value[seasonProp.code]) {
      ElMessage.warning(t('page.productAikucunPublish.selectSeasonRequired'))
      return
    }
    if (!publishParams.value.material.trim()) {
      ElMessage.warning(t('page.productAikucunPublish.materialRequired'))
      return
    }
    if (sizeImageImageId.value === undefined && !sizeImageKey.value) {
      ElMessage.warning(t('page.productAikucunPublish.sizeImageRequired'))
      return
    }
    publishing.value = true
    try {
      const overrides = buildOverrides()
      if (props.productIds.length === 1) {
        const r = await publishAikucun({ productId: props.productIds[0], overrides })
        applyPublishResult(r)
        if (r.success) {
          publishSuccessCount.value += 1
          ElMessage.success(t('page.productAikucunPublish.publishSuccessMsg'))
          emit('published')
        } else {
          ElMessage.error(t('page.productAikucunPublish.publishFailedMsg'))
        }
      } else {
        const arr = await publishAikucunBatch({
          productIds: [...props.productIds],
          overrides
        })
        arr.forEach(applyPublishResult)
        const successCount = arr.filter((r) => r.success).length
        const failedCount = arr.length - successCount
        if (successCount > 0) {
          publishSuccessCount.value += successCount
          emit('published')
        }
        if (successCount === 0) ElMessage.error(t('page.productAikucunPublish.publishFailedMsg'))
        else if (failedCount > 0)
          ElMessage.warning(
            t('page.productAikucunPublish.partialPublishFailed', { count: failedCount })
          )
        else ElMessage.success(t('page.productAikucunPublish.publishSuccessMsg'))
      }
    } catch (e: any) {
      ElMessageBox.alert(
        e?.message || t('page.productAikucunPublish.publishFailed'),
        t('page.productAikucunPublish.publishFailed'),
        {
          confirmButtonText: t('page.common.confirm'),
          type: 'error'
        }
      )
    } finally {
      publishing.value = false
    }
  }

  const goConfig = () => {
    visible.value = false
    router.push('/system/config')
  }

  // ---------- 打开时重置并加载 ----------
  const resetAll = () => {
    if (planRefreshTimer) {
      clearTimeout(planRefreshTimer)
      planRefreshTimer = null
    }
    plans.value = []
    planLoading.value = false
    planError.value = ''
    publishSuccessCount.value = 0
    configMissing.value = false
    configMessage.value = ''
    catalogFailed.value = false
    catL1.value = ''
    catL2.value = ''
    catL3.value = ''
    catL3Options.value = []
    productTypeOptions.value = []
    basicProps.value = []
    basicValues.value = {}
    seasonsDefault.value = ''
    publishParams.value.material = ''
    sizeImageImageId.value = undefined
    sizeImageKey.value = ''
    colorOptions.value = []
    colorImages.value = {}
    uploadColors.value = []
    colorMsn.value = {}
  }

  watch(
    () => props.visible,
    (v) => {
      if (!v) return
      resetAll()
      void loadDefaults()
      void loadCatalog()
      void initPlans()
    }
  )

  const onClosed = () => {
    resetAll()
  }

  return {
    resolveAssetUrl,
    visible,
    plans,
    planLoading,
    planError,
    publishing,
    publishFinished,
    totalPlanImages,
    configMissing,
    configMessage,
    brandOptions,
    categoryRoots,
    productTypeOptions,
    catalogFailed,
    catalogLoading,
    catL1,
    catL2,
    catL3,
    catL3Options,
    descendantLoading,
    basicProps,
    basicValues,
    sizeImageImageId,
    sizeImageKey,
    sizeUploading,
    sizeProgress,
    sizeFileInput,
    publishParams,
    colorOptions,
    colorImages,
    uploadColors,
    colorMsn,
    catL2Options,
    sceneLabel,
    imageCheckClass,
    imageCheckText,
    planBlocked,
    sizeImageCandidates,
    onCatL1Change,
    onCatL2Change,
    onCatL3Change,
    onPickSizeImageId,
    onClearSizeImage,
    onPickSizeImage,
    loadCatalog,
    refreshPlans,
    onPublish,
    goConfig,
    onClosed
  }
}
