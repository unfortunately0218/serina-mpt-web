<template>
  <div class="product-detail-page">
    <div class="product-detail-page__head">
      <div class="product-detail-page__titles">
        <div class="product-detail-page__title">{{ title }}</div>
        <div v-if="detail" class="product-detail-page__sub">
          款号 {{ detail.product.osn }} · 货号 {{ detail.product.msn || '-' }}
        </div>
      </div>
      <ElButton v-if="detail" @click="openEdit">编辑商品</ElButton>
    </div>

    <div v-loading="loading" class="detail-stack">
      <template v-if="detail">
        <!-- 商品基本信息 -->
        <section class="detail-section">
          <div class="detail-section__head">
            <span class="detail-section__title">{{ $t('page.productDetail.productInfo') }}</span>
          </div>
          <ElDescriptions :column="3" border class="info-grid">
            <ElDescriptionsItem :label="$t('page.productDetail.productName')">{{
              detail.product.name
            }}</ElDescriptionsItem>
            <ElDescriptionsItem :label="$t('page.productDetail.osnLabel')">{{
              detail.product.osn
            }}</ElDescriptionsItem>
            <ElDescriptionsItem :label="$t('page.productDetail.msnLabel')">{{
              detail.product.msn || '-'
            }}</ElDescriptionsItem>
            <ElDescriptionsItem :label="$t('page.productDetail.category')">{{
              detail.product.category || '-'
            }}</ElDescriptionsItem>
            <ElDescriptionsItem :label="$t('page.productDetail.brand')"
              >{{ detail.product.brandName }}（{{ detail.product.brandSn }}）</ElDescriptionsItem
            >
            <ElDescriptionsItem :label="$t('page.productDetail.season')">{{
              detail.product.seasons || '-'
            }}</ElDescriptionsItem>
            <ElDescriptionsItem :label="$t('page.productDetail.marketPrice')"
              >{{ skuPriceRange('marketPrice') }}</ElDescriptionsItem
            >
            <ElDescriptionsItem :label="$t('page.productDetail.salePrice')">
              <span class="price-accent">{{ skuPriceRange('salePrice') }}</span>
            </ElDescriptionsItem>
            <ElDescriptionsItem :label="$t('page.common.status')">
              <ElTag size="small" :type="detail.product.status === 1 ? 'success' : 'info'" effect="light">
                {{
                  detail.product.status === 1
                    ? $t('page.productDetail.published')
                    : $t('page.productDetail.unpublished')
                }}
              </ElTag>
            </ElDescriptionsItem>
            <ElDescriptionsItem :label="$t('page.productDetail.tags')" :span="3">
              <span class="tag-row">
                <ElTag size="small" v-for="t in detail.product.tags" :key="t" effect="plain">{{
                  t
                }}</ElTag>
                <span v-if="!detail.product.tags?.length" class="text-muted">-</span>
              </span>
            </ElDescriptionsItem>
          </ElDescriptions>
        </section>

        <!-- 颜色 / 尺码维度（与编辑页销售属性同款呈现） -->
        <section class="detail-section">
          <div class="dim-list">
            <div class="dim-row">
              <div class="dim-row__head">
                <h4>{{ $t('page.productDetail.color') }}</h4>
                <p>{{ $t('page.productDetail.colorHint') }}</p>
              </div>
              <div class="chip-list">
                <span v-for="c in dimColors" :key="c.color" class="axis-chip">
                  <CompressedImage
                    v-if="c.thumb"
                    :src="c.thumb"
                    :width="18"
                    :height="18"
                    fit="cover"
                    class="axis-chip__thumb"
                    lazy
                  />
                  <span class="axis-chip__text">{{ c.color || $t('page.productDetail.default') }}</span>
                  <span v-if="c.msn" class="axis-chip__meta">{{ c.msn }}</span>
                </span>
                <span v-if="!dimColors.length" class="text-muted">-</span>
              </div>
            </div>

            <div class="dim-row">
              <div class="dim-row__head">
                <h4>{{ $t('page.productDetail.size') }}</h4>
                <p>{{ $t('page.productDetail.sizeHint') }}</p>
              </div>
              <div class="chip-list">
                <span v-for="s in dimSizes" :key="s" class="axis-chip">
                  <span class="axis-chip__text">{{ s || $t('page.productDetail.default') }}</span>
                </span>
                <span v-if="!dimSizes.length" class="text-muted">-</span>
              </div>
            </div>

            <div v-if="aikucunEnabled" class="dim-row dim-row--inline">
              <div class="dim-row__head">
                <h4>{{ $t('page.productDetail.aikucunPublish') }}</h4>
                <p v-if="aikucunStatus" class="aikucun-meta">
                  {{
                    $t('page.productDetail.aikucunMeta', {
                      code: aikucunStatus.itemCode || '-',
                      env: aikucunStatus.env || '-',
                      time: aikucunStatus.createTime || '-'
                    })
                  }}
                </p>
              </div>
              <ElTag size="small" :type="aikucunTag.type" effect="light">{{ aikucunTag.text }}</ElTag>
            </div>
          </div>
        </section>

        <!-- 图片区：款号图 / 货号图 两大 Tab，组内再按类型子切换（只读） -->
        <section class="detail-section">
          <div class="detail-section__head">
            <span class="detail-section__title">{{ $t('page.productDetail.images') }}</span>
            <span class="detail-section__hint">{{ $t('page.productDetail.imagesHint') }}</span>
          </div>
          <ElTabs v-model="imgTab" class="img-tabs">
            <ElTabPane name="kuan" :label="$t('page.productDetail.styleImages')" lazy>
              <div class="img-block">
                <ElTabs v-model="kuanTypeTab" class="type-tabs">
                  <ElTabPane
                    v-for="t in IMAGE_TYPES"
                    :key="t.value"
                    :label="t.label"
                    :name="t.value"
                    lazy
                  >
                    <div class="type-grid">
                      <div
                        v-if="isSingleType(t.value) || (kuanByType[t.value] || []).length"
                        class="type-grid__head"
                      >
                        <span v-if="isSingleType(t.value)" class="type-grid__limit">{{
                          $t('page.productDetail.limitOne')
                        }}</span>
                        <span v-if="(kuanByType[t.value] || []).length" class="type-grid__count">{{
                          $t('page.productDetail.imageCount', {
                            count: (kuanByType[t.value] || []).length
                          })
                        }}</span>
                      </div>
                      <div class="thumb-grid">
                        <CompressedImage
                          v-for="(img, idx) in kuanByType[t.value]"
                          :key="img.id"
                          :src="img.url"
                          :width="160"
                          :height="214"
                          :preview-src-list="previewList(kuanByType[t.value])"
                          :initial-index="idx"
                          fit="cover"
                          class="thumb"
                          lazy
                        />
                        <span v-if="!kuanByType[t.value]?.length" class="type-grid__empty">{{
                          $t('page.productDetail.noImages')
                        }}</span>
                      </div>
                    </div>
                  </ElTabPane>
                </ElTabs>
              </div>
            </ElTabPane>

            <ElTabPane name="huo" :label="$t('page.productDetail.osnImages')" lazy>
              <div class="img-block">
                <div v-if="!huoGroups.length" class="img-block__empty">{{
                  $t('page.productDetail.noOsnImages')
                }}</div>
                <div v-for="g in huoGroups" :key="g.msn" class="msn-group">
                  <div class="msn-group__head">
                    <span class="msn-group__name">{{ g.msn }}</span>
                  </div>
                  <ElTabs v-model="huoTypeTabMap[g.msn]" class="type-tabs">
                    <ElTabPane
                      v-for="t in IMAGE_TYPES"
                      :key="t.value"
                      :label="t.label"
                      :name="t.value"
                      lazy
                    >
                      <div class="type-grid">
                        <div
                          v-if="isSingleType(t.value) || (g.byType[t.value] || []).length"
                          class="type-grid__head"
                        >
                          <span v-if="isSingleType(t.value)" class="type-grid__limit">{{
                            $t('page.productDetail.limitOne')
                          }}</span>
                          <span v-if="(g.byType[t.value] || []).length" class="type-grid__count">{{
                            $t('page.productDetail.imageCount', {
                              count: (g.byType[t.value] || []).length
                            })
                          }}</span>
                        </div>
                        <div class="thumb-grid">
                          <CompressedImage
                            v-for="(img, idx) in g.byType[t.value]"
                            :key="img.id"
                            :src="img.url"
                            :width="160"
                            :height="214"
                            :preview-src-list="previewList(g.byType[t.value])"
                            :initial-index="idx"
                            fit="cover"
                            class="thumb"
                            lazy
                          />
                          <span v-if="!g.byType[t.value]?.length" class="type-grid__empty">{{
                            $t('page.productDetail.noImages')
                          }}</span>
                        </div>
                      </div>
                    </ElTabPane>
                  </ElTabs>
                </div>
              </div>
            </ElTabPane>
          </ElTabs>
        </section>

        <!-- SKU 表格 -->
        <section class="detail-section">
          <div class="detail-section__head">
            <span class="detail-section__title">{{
              $t('page.productDetail.skuList', { count: detail.skus.length })
            }}</span>
          </div>
          <ElTable :data="detail.skus" border size="small" max-height="420" class="sku-table">
            <ElTableColumn type="index" label="#" min-width="44" />
            <ElTableColumn prop="color" :label="$t('page.productDetail.color')" min-width="72" />
            <ElTableColumn prop="size" :label="$t('page.productDetail.size')" min-width="60" />
            <ElTableColumn prop="msn" :label="$t('page.productDetail.msnLabel')" min-width="104" show-overflow-tooltip>
              <template #default="{ row }">{{ row.msn || '-' }}</template>
            </ElTableColumn>
            <ElTableColumn
              prop="productCode"
              :label="$t('page.productDetail.vipMid')"
              min-width="120"
              show-overflow-tooltip
            >
              <template #default="{ row }">{{ row.productCode || '-' }}</template>
            </ElTableColumn>
            <ElTableColumn
              prop="barcode"
              :label="$t('page.productDetail.barcode')"
              min-width="112"
              show-overflow-tooltip
            />
            <ElTableColumn
              prop="skuId"
              :label="$t('page.productDetail.vipSizeId')"
              min-width="116"
              show-overflow-tooltip
            >
              <template #default="{ row }">{{ row.skuId || '-' }}</template>
            </ElTableColumn>
            <ElTableColumn
              prop="marketPrice"
              :label="$t('page.productDetail.marketPrice')"
              min-width="78"
              align="right"
            >
              <template #default="{ row }">{{ skuMoney(row.marketPrice) }}</template>
            </ElTableColumn>
            <ElTableColumn
              prop="salePrice"
              :label="$t('page.productDetail.salePrice')"
              min-width="78"
              align="right"
            >
              <template #default="{ row }">
                <span class="price-accent">{{ skuMoney(row.salePrice) }}</span>
              </template>
            </ElTableColumn>
            <ElTableColumn
              prop="costPrice"
              :label="$t('page.productList.costPrice')"
              min-width="78"
              align="right"
            >
              <template #default="{ row }">{{ skuMoney(row.costPrice) }}</template>
            </ElTableColumn>
            <ElTableColumn
              prop="floorPrice"
              :label="$t('page.productList.floorPrice')"
              min-width="88"
              align="right"
            >
              <template #default="{ row }">{{ skuMoney(row.floorPrice) }}</template>
            </ElTableColumn>
            <ElTableColumn prop="stock" :label="$t('page.productDetail.stock')" min-width="58" align="right" />
            <ElTableColumn prop="status" :label="$t('page.common.status')" min-width="66" align="center">
              <template #default="{ row }">
                <ElTag size="small" :type="row.status === 1 ? 'success' : 'info'" effect="light">
                  {{
                    row.status === 1
                      ? $t('page.common.enabled')
                      : $t('page.productDetail.deactivated')
                  }}
                </ElTag>
              </template>
            </ElTableColumn>
          </ElTable>
        </section>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
  import {
    ElButton,
    ElDescriptions,
    ElDescriptionsItem,
    ElTag,
    ElTabs,
    ElTabPane,
    ElTable,
    ElTableColumn
  } from 'element-plus'
  import CompressedImage from '@/components/business/compressed-image.vue'
  import { useRoute, useRouter } from 'vue-router'
  import { fetchProductDetail, type ProductDetailVO, type ProductImageEntity } from '@/api/product'
  import {
    fetchAikucunStatus,
    fetchAikucunPublishStatus,
    type AikucunStatusView
  } from '@/api/aikucun'
  import { resolveAssetUrl } from '@/utils/asset'
  import { useI18n } from 'vue-i18n'
  import { useWorktabStore } from '@/store/modules/worktab'

  /**
   * 商品详情页：五类图片分组预览 + SKU 表格 + 颜色/尺码维度
   */
  const { t } = useI18n()
  const route = useRoute()
  const router = useRouter()
  const worktabStore = useWorktabStore()

  const productId = computed(() => Number(route.params.id))
  const title = computed(() =>
    detail.value
      ? t('page.productDetail.titleWithName', { name: detail.value.product.name })
      : t('page.productDetail.title')
  )

  const loading = ref(false)
  const detail = ref<ProductDetailVO | null>(null)
  const aikucunEnabled = ref(false)
  const aikucunStatus = ref<AikucunStatusView | null>(null)

  const openEdit = () => {
    if (productId.value) router.push(`/product/edit/${productId.value}`)
  }

  /** SKU 单价：空值显示 - */
  const skuMoney = (v?: number | null) =>
    v === null || v === undefined ? '-' : `¥${Number(v).toFixed(2)}`

  /** SKU 维度价格区间：全部一致显示单值，否则显示区间 */
  const skuPriceRange = (field: 'marketPrice' | 'salePrice' | 'costPrice' | 'floorPrice') => {
    const values = (detail.value?.skus ?? [])
      .map((sku) => sku[field])
      .filter((v): v is number => v !== null && v !== undefined)
    if (!values.length) return '-'
    const min = Math.min(...values)
    const max = Math.max(...values)
    const fmt = (v: number) => `¥${Number(v).toFixed(2)}`
    return min === max ? fmt(min) : `${fmt(min)} ~ ${fmt(max)}`
  }

  const aikucunTag = computed(() => {
    const s = aikucunStatus.value
    if (!s) return { type: 'info' as const, text: t('page.productDetail.notPublished') }
    const u = (s.status || '').toUpperCase()
    if (u.includes('SUCC'))
      return { type: 'success' as const, text: t('page.productDetail.publishSuccess') }
    if (u.includes('FAIL') || u.includes('ERROR'))
      return { type: 'danger' as const, text: t('page.productDetail.publishFailed') }
    if (u.includes('PROC') || u.includes('PEND') || u.includes('WAIT')) {
      return { type: 'warning' as const, text: t('page.productDetail.processing') }
    }
    return { type: 'info' as const, text: s.status || t('page.productDetail.unknown') }
  })

  const loadAikucunStatus = async (id: number) => {
    try {
      const global = await fetchAikucunStatus()
      aikucunEnabled.value = !!global?.enabled
      aikucunStatus.value = aikucunEnabled.value ? await fetchAikucunPublishStatus(id) : null
    } catch {
      aikucunEnabled.value = false
      aikucunStatus.value = null
    }
  }

  // ---- 图片只读分组：款号图（msn 空）/ 货号图（按 msn 分组），组内按图片类型 ----
  const IMAGE_TYPES = [
    { value: 'main', label: t('page.productDetail.mainImage') },
    { value: 'list', label: t('page.productDetail.listImage') },
    { value: 'transparent', label: t('page.productDetail.transparentImage') },
    { value: 'detail', label: t('page.productDetail.detailImage') },
    { value: 'hangtag', label: t('page.productDetail.hangtagImage') },
    { value: 'fabric_lining', label: t('page.productDetail.fabricLiningImage') }
  ]
  const SINGLE_TYPES = new Set(['list', 'transparent'])
  const isSingleType = (t: string) => SINGLE_TYPES.has(t)
  const imgTab = ref<'kuan' | 'huo'>('kuan')
  const kuanTypeTab = ref('main')
  const huoTypeTabMap = reactive<Record<string, string>>({})

  const normType = (t?: string) => (t || '').toLowerCase()
  const emptyByType = (): Record<string, ProductImageEntity[]> =>
    Object.fromEntries(IMAGE_TYPES.map((t) => [t.value, []]))

  /**
   * 与编辑页一致的货号归属判定：msn 非空优先，否则解析 url 中 osn 之后的子目录。
   */
  const effectiveMsn = (img: ProductImageEntity): string | null => {
    if (img.msn && img.msn.trim()) return img.msn.trim()
    const raw = (img.url || '').trim()
    if (!raw) return null
    let path = raw
    const proto = path.match(/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\/[^/\\]*(.*)$/)
    if (proto) path = proto[1]
    const segs = path.split(/[/\\]+/).filter(Boolean)
    const cleaned = segs[0] === 'uploads' ? segs.slice(1) : segs
    const osn = detail.value?.product.osn || ''
    const osnIdx = osn ? cleaned.indexOf(osn) : -1
    if (osnIdx < 0) return null
    const after = cleaned.slice(osnIdx + 1)
    return after.length >= 2 ? after[0] : null
  }

  const detailImages = computed(() =>
    (detail.value?.images || []).slice().sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
  )

  /** 颜色维度：名称 + 货号（取自 SKU）+ 色图缩略，与编辑页颜色卡片信息一致 */
  const dimColors = computed(() => {
    const colors = detail.value?.colors ?? []
    const list = colors.length ? colors : ['']
    return list.map((color) => {
      const sku = (detail.value?.skus ?? []).find((s) => (s.color || '') === color)
      const msn = sku?.msn?.trim() || ''
      const pool = detailImages.value.filter(
        (img) => (msn ? effectiveMsn(img) === msn : effectiveMsn(img) === null)
      )
      const main = pool.find((img) => normType(img.imageType) === 'main') || pool[0]
      return { color, msn, thumb: main ? resolveAssetUrl(main.url) : '' }
    })
  })

  const dimSizes = computed(() => detail.value?.sizes ?? [])

  const kuanByType = computed(() => {
    const bt = emptyByType()
    detailImages.value.forEach((img) => {
      if (effectiveMsn(img) === null) {
        const t = normType(img.imageType)
        if (bt[t]) bt[t].push(img)
      }
    })
    return bt
  })

  const huoGroups = computed(() => {
    const map = new Map<string, Record<string, ProductImageEntity[]>>()
    detailImages.value.forEach((img) => {
      const m = effectiveMsn(img)
      if (!m) return
      if (!map.has(m)) map.set(m, emptyByType())
      const bt = map.get(m)!
      const t = normType(img.imageType)
      if (bt[t]) bt[t].push(img)
    })
    return Array.from(map.entries())
      .map(([msn, byType]) => ({ msn, byType }))
      .sort((a, b) => a.msn.localeCompare(b.msn))
  })

  watch(
    huoGroups,
    (gs) =>
      gs.forEach((g) => {
        if (!huoTypeTabMap[g.msn]) huoTypeTabMap[g.msn] = 'main'
      }),
    { immediate: true }
  )

  const previewList = (images: ProductImageEntity[]) => images.map((i) => i.url)

  const load = async (id: number) => {
    loading.value = true
    try {
      detail.value = await fetchProductDetail(id)
    } finally {
      loading.value = false
    }
    // 页面标签上带出款号，方便多开时区分
    const code = detail.value?.product?.osn || detail.value?.product?.productCode
    if (code) {
      worktabStore.updateTabTitle(route.path, t('page.productDetail.tabTitle', { name: code }))
    }
    loadAikucunStatus(id)
  }

  watch(
    productId,
    (id) => {
      if (Number.isFinite(id) && id > 0) load(id)
      else {
        detail.value = null
        aikucunStatus.value = null
      }
    },
    { immediate: true }
  )
</script>

<style scoped lang="scss" src="./product-detail.scss"></style>
