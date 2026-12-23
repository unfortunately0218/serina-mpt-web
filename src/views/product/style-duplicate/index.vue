<!-- 平台款式重复度：商品列表已有平台两两对比，统计总重复度与在线款式重复度 -->
<template>
  <div class="style-dup-page">
    <ElCard shadow="never">
      <ElForm inline class="platform-form" @submit.prevent>
        <ElFormItem :label="$t('page.productStyleDuplicate.platformA')">
          <ElSelect v-model="platformA" style="width: 150px" @change="onPlatformAChange">
            <ElOption
              v-for="item in platformOptions"
              :key="item.code"
              :label="item.label"
              :value="item.code"
              :disabled="item.code === platformB"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem>
          <ElButton
            circle
            :title="$t('page.productStyleDuplicate.swapPlatforms')"
            :aria-label="$t('page.productStyleDuplicate.swapPlatforms')"
            @click="swapPlatforms"
          >
            <ArtSvgIcon icon="ri:arrow-left-right-line" />
          </ElButton>
        </ElFormItem>
        <ElFormItem :label="$t('page.productStyleDuplicate.platformB')">
          <ElSelect v-model="platformB" style="width: 150px" @change="onPlatformBChange">
            <ElOption
              v-for="item in platformOptions"
              :key="item.code"
              :label="item.label"
              :value="item.code"
              :disabled="item.code === platformA"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" :loading="loading" @click="onSearch">
            {{ $t('page.common.search') }}
          </ElButton>
          <ElButton @click="onReset">{{ $t('page.common.reset') }}</ElButton>
        </ElFormItem>
      </ElForm>
      <div class="rule-tip">
        <div>{{ $t('page.productStyleDuplicate.tip') }}</div>
        <div>{{ $t('page.productStyleDuplicate.onlineRuleTip') }}</div>
      </div>
    </ElCard>

    <div v-loading="loading" class="metric-grid">
      <div class="metric-card metric-card--accent">
        <div class="metric-head">
          <span class="metric-title">{{ $t('page.productStyleDuplicate.totalDuplicate') }}</span>
          <ArtSvgIcon icon="ri:git-merge-line" class="metric-icon" />
        </div>
        <div class="metric-value">{{ formatRate(summary.totalDuplicateRate) }}</div>
        <div class="metric-desc">
          {{
            $t('page.productStyleDuplicate.totalFormula', {
              intersection: summary.totalIntersection,
              union: summary.totalUnion
            })
          }}
        </div>
        <div class="metric-split">
          <span>
            {{
              $t('page.productStyleDuplicate.onlyA', {
                platform: platformLabel(platformA)
              })
            }}：{{ summary.onlyACount }}
          </span>
          <span>
            {{
              $t('page.productStyleDuplicate.onlyB', {
                platform: platformLabel(platformB)
              })
            }}：{{ summary.onlyBCount }}
          </span>
        </div>
      </div>

      <div class="metric-card metric-card--online">
        <div class="metric-head">
          <span class="metric-title">{{ $t('page.productStyleDuplicate.onlineDuplicate') }}</span>
          <ArtSvgIcon icon="ri:signal-wifi-line" class="metric-icon" />
        </div>
        <div class="metric-value">{{ formatRate(summary.onlineDuplicateRate) }}</div>
        <div class="metric-desc">
          {{
            $t('page.productStyleDuplicate.onlineFormula', {
              intersection: summary.onlineIntersection,
              union: summary.onlineUnion
            })
          }}
        </div>
        <div class="metric-split">
          <span>
            {{
              $t('page.productStyleDuplicate.onlineOnlyA', {
                platform: platformLabel(platformA)
              })
            }}：{{ summary.onlineOnlyACount }}
          </span>
          <span>
            {{
              $t('page.productStyleDuplicate.onlineOnlyB', {
                platform: platformLabel(platformB)
              })
            }}：{{ summary.onlineOnlyBCount }}
          </span>
        </div>
      </div>

      <div class="metric-card">
        <div class="metric-head">
          <span class="metric-title">
            {{ platformLabel(platformA) }}
            <span class="metric-role">A</span>
          </span>
        </div>
        <div class="platform-counts">
          <div class="count-item">
            <span class="count-num">{{ summary.platformA.styleCount }}</span>
            <span class="count-label">{{ $t('page.productStyleDuplicate.styleCount') }}</span>
          </div>
          <div class="count-divider" />
          <div class="count-item">
            <span class="count-num">{{ summary.platformA.onlineCount }}</span>
            <span class="count-label">{{ $t('page.productStyleDuplicate.onlineCount') }}</span>
          </div>
        </div>
      </div>

      <div class="metric-card">
        <div class="metric-head">
          <span class="metric-title">
            {{ platformLabel(platformB) }}
            <span class="metric-role">B</span>
          </span>
        </div>
        <div class="platform-counts">
          <div class="count-item">
            <span class="count-num">{{ summary.platformB.styleCount }}</span>
            <span class="count-label">{{ $t('page.productStyleDuplicate.styleCount') }}</span>
          </div>
          <div class="count-divider" />
          <div class="count-item">
            <span class="count-num">{{ summary.platformB.onlineCount }}</span>
            <span class="count-label">{{ $t('page.productStyleDuplicate.onlineCount') }}</span>
          </div>
        </div>
      </div>
    </div>

    <ElCard shadow="never" class="table-card">
      <ArtTableHeader :loading="loading" layout="refresh,size,fullscreen" @refresh="loadList">
        <template #left>
          <div class="toolbar">
            <ElRadioGroup v-model="scope" @change="onFilterChange">
              <ElRadioButton value="all">
                {{ $t('page.productStyleDuplicate.scopeAll') }}（{{ summary.totalUnion }}）
              </ElRadioButton>
              <ElRadioButton value="duplicate">
                {{ $t('page.productStyleDuplicate.scopeDuplicate') }}（{{
                  summary.totalIntersection
                }}）
              </ElRadioButton>
              <ElRadioButton value="onlineDuplicate">
                {{ $t('page.productStyleDuplicate.scopeOnlineDuplicate') }}（{{
                  summary.onlineIntersection
                }}）
              </ElRadioButton>
            </ElRadioGroup>
            <ElInput
              v-model="keyword"
              clearable
              class="keyword-input"
              :placeholder="$t('page.productStyleDuplicate.keywordPlaceholder')"
              @keyup.enter="onSearch"
              @clear="onFilterChange"
            />
            <ElButton type="primary" plain :loading="loading" @click="onSearch">
              {{ $t('page.common.search') }}
            </ElButton>
            <ElButton
              v-if="canExport"
              type="primary"
              :loading="exporting"
              :disabled="total === 0"
              :title="$t('page.productStyleDuplicate.exportTip')"
              @click="onExport"
            >
              <ArtSvgIcon icon="ri:file-excel-2-line" class="btn-icon" />
              {{ $t('page.productStyleDuplicate.exportDetail') }}
            </ElButton>
          </div>
        </template>
      </ArtTableHeader>

      <div ref="tableWrapRef">
        <ElTable
          v-loading="loading"
          :data="rows"
          border
          stripe
          table-layout="auto"
          :max-height="maxHeight"
        >
          <ElTableColumn prop="osn" :label="$t('page.productStyleDuplicate.productInfo')">
            <template #default="{ row }">
              <span class="osn">{{ row.osn }}</span>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="name"
            :label="$t('page.productStyleDuplicate.productName')"
            min-width="360"
          >
            <template #default="{ row }">
              <div class="name-cell">
                <span class="name">{{ row.name || '-' }}</span>
                <span v-if="row.brandName" class="name-meta">{{ row.brandName }}</span>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn prop="category" :label="$t('page.productStyleDuplicate.category')">
            <template #default="{ row }">
              {{ row.category || '-' }}
            </template>
          </ElTableColumn>
          <ElTableColumn :label="platformColumnLabel(platformA)">
            <template #default="{ row }">
              <div v-if="row.inA" class="status-cell">
                <ElTag
                  v-if="statusTag(platformA, row.statusA)"
                  :type="statusTag(platformA, row.statusA)!.type"
                  size="small"
                  effect="light"
                >
                  {{ statusTag(platformA, row.statusA)!.label }}
                </ElTag>
                <ElTag :type="row.onlineA ? 'success' : 'info'" size="small" effect="plain">
                  {{
                    row.onlineA
                      ? $t('page.productStyleDuplicate.online')
                      : $t('page.productStyleDuplicate.offline')
                  }}
                </ElTag>
              </div>
              <span v-else class="empty-dash">-</span>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="platformColumnLabel(platformB)">
            <template #default="{ row }">
              <div v-if="row.inB" class="status-cell">
                <ElTag
                  v-if="statusTag(platformB, row.statusB)"
                  :type="statusTag(platformB, row.statusB)!.type"
                  size="small"
                  effect="light"
                >
                  {{ statusTag(platformB, row.statusB)!.label }}
                </ElTag>
                <ElTag :type="row.onlineB ? 'success' : 'info'" size="small" effect="plain">
                  {{
                    row.onlineB
                      ? $t('page.productStyleDuplicate.online')
                      : $t('page.productStyleDuplicate.offline')
                  }}
                </ElTag>
              </div>
              <span v-else class="empty-dash">-</span>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.productStyleDuplicate.duplicate')" align="center">
            <template #default="{ row }">
              <ElTag :type="row.duplicate ? 'success' : 'info'" size="small" effect="light">
                {{
                  row.duplicate
                    ? $t('page.productStyleDuplicate.yes')
                    : $t('page.productStyleDuplicate.no')
                }}
              </ElTag>
            </template>
          </ElTableColumn>
          <ElTableColumn
            :label="$t('page.productStyleDuplicate.onlineDuplicateCol')"
            align="center"
          >
            <template #default="{ row }">
              <ElTag :type="row.onlineDuplicate ? 'success' : 'info'" size="small" effect="light">
                {{
                  row.onlineDuplicate
                    ? $t('page.productStyleDuplicate.yes')
                    : $t('page.productStyleDuplicate.no')
                }}
              </ElTag>
            </template>
          </ElTableColumn>
          <template #empty>
            <ElEmpty :description="$t('page.productStyleDuplicate.empty')" :image-size="72" />
          </template>
        </ElTable>
      </div>

      <div class="pager">
        <ElPagination
          v-model:current-page="pageNum"
          v-model:page-size="pageSize"
          :total="total"
          :page-sizes="[20, 50, 100, 200]"
          layout="total, sizes, prev, pager, next, jumper"
          background
          @size-change="onPageSizeChange"
          @current-change="loadList"
        />
      </div>
    </ElCard>
  </div>
</template>

<script setup lang="ts">
  import {
    ElButton,
    ElCard,
    ElEmpty,
    ElForm,
    ElFormItem,
    ElInput,
    ElMessage,
    ElOption,
    ElPagination,
    ElRadioButton,
    ElRadioGroup,
    ElSelect,
    ElTable,
    ElTableColumn,
    ElTag
  } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import { useTableAutoHeight } from '@/hooks/core/useTableAutoHeight'
  import { useUserStore } from '@/store/modules/user'
  import { downloadStorageFile } from '@/utils/download'
  import ArtTableHeader from '@/components/core/tables/art-table-header/index.vue'
  import ArtSvgIcon from '@/components/core/base/art-svg-icon/index.vue'
  import {
    exportStyleDuplicateDetails,
    fetchStyleDuplicateDetails,
    type StyleDuplicateDetail,
    type StyleDuplicatePlatform,
    type StyleDuplicateScope,
    type StyleDuplicateSummary
  } from '@/api/style-duplicate'

  defineOptions({ name: 'ProductStyleDuplicate' })

  const { t } = useI18n()

  const userStore = useUserStore()
  const can = (code: string) => userStore.info.permissions?.includes(code) === true
  const canExport = computed(() => can('product:style-duplicate:export'))

  const platformOptions = computed<{ code: StyleDuplicatePlatform; label: string }[]>(() => [
    { code: 'vip', label: t('page.productStyleDuplicate.platformVip') },
    { code: 'tmall', label: t('page.productStyleDuplicate.platformTmall') },
    { code: 'jd', label: t('page.productStyleDuplicate.platformJd') },
    { code: 'pdd', label: t('page.productStyleDuplicate.platformPdd') },
    {
      code: 'pdd_non_regular',
      label: t('page.productStyleDuplicate.platformPddNonRegular')
    },
    { code: 'aikucun', label: t('page.productStyleDuplicate.platformAikucun') }
  ])

  const platformLabel = (code: string) =>
    platformOptions.value.find((item) => item.code === code)?.label || code

  const platformColumnLabel = (code: StyleDuplicatePlatform) =>
    code === platformA.value
      ? t('page.productStyleDuplicate.platformAStatus', { platform: platformLabel(code) })
      : t('page.productStyleDuplicate.platformBStatus', { platform: platformLabel(code) })

  const emptySummary = (): StyleDuplicateSummary => ({
    platformA: { code: platformA.value, name: '', styleCount: 0, onlineCount: 0 },
    platformB: { code: platformB.value, name: '', styleCount: 0, onlineCount: 0 },
    totalUnion: 0,
    totalIntersection: 0,
    totalDuplicateRate: 0,
    onlineUnion: 0,
    onlineIntersection: 0,
    onlineDuplicateRate: 0,
    onlyACount: 0,
    onlyBCount: 0,
    onlineOnlyACount: 0,
    onlineOnlyBCount: 0
  })

  const platformA = ref<StyleDuplicatePlatform>('vip')
  const platformB = ref<StyleDuplicatePlatform>('tmall')
  const scope = ref<StyleDuplicateScope>('all')
  const keyword = ref('')
  const pageNum = ref(1)
  const pageSize = ref(20)

  const loading = ref(false)
  const exporting = ref(false)
  const rows = ref<StyleDuplicateDetail[]>([])
  const total = ref(0)
  const summary = ref<StyleDuplicateSummary>(emptySummary())

  const tableWrapRef = ref<HTMLElement>()
  const { maxHeight } = useTableAutoHeight(tableWrapRef, { bottomOffset: 146 })

  let prevA: StyleDuplicatePlatform = platformA.value
  let prevB: StyleDuplicatePlatform = platformB.value

  const formatRate = (rate: number) => `${Number(rate || 0).toFixed(2)}%`

  const statusTag = (
    platform: StyleDuplicatePlatform,
    status: string | null | undefined
  ): { label: string; type: 'success' | 'warning' | 'info' } | null => {
    if (!status) return null
    if (platform === 'vip') {
      if (status === '1')
        return { label: t('page.productStyleDuplicate.statusOn'), type: 'success' }
      if (status === '2')
        return { label: t('page.productStyleDuplicate.statusPartial'), type: 'warning' }
      return { label: t('page.productStyleDuplicate.statusOff'), type: 'info' }
    }
    if (platform === 'tmall') {
      if (status === '出售')
        return { label: t('page.productStyleDuplicate.statusTmallOnSale'), type: 'success' }
      return { label: t('page.productStyleDuplicate.statusTmallWarehouse'), type: 'info' }
    }
    if (platform === 'jd' || platform === 'pdd' || platform === 'pdd_non_regular') {
      if (status === '上架')
        return { label: t('page.productStyleDuplicate.statusOn'), type: 'success' }
      if (status === '部分上架')
        return { label: t('page.productStyleDuplicate.statusPartial'), type: 'warning' }
      return { label: t('page.productStyleDuplicate.statusOff'), type: 'info' }
    }
    if (platform === 'aikucun') {
      if (status === 'ONLINE')
        return { label: t('page.productStyleDuplicate.statusOnline'), type: 'success' }
      return { label: t('page.productStyleDuplicate.statusOffline'), type: 'warning' }
    }
    return { label: status, type: 'info' }
  }

  const loadList = async () => {
    if (platformA.value === platformB.value) {
      ElMessage.warning(t('page.productStyleDuplicate.selectDifferentPlatform'))
      return
    }
    loading.value = true
    try {
      const res = await fetchStyleDuplicateDetails({
        platformA: platformA.value,
        platformB: platformB.value,
        scope: scope.value,
        keyword: keyword.value.trim() || undefined,
        pageNum: pageNum.value,
        pageSize: pageSize.value
      })
      summary.value = res?.summary || emptySummary()
      rows.value = res?.records || []
      total.value = res?.total || 0
    } catch {
      summary.value = emptySummary()
      rows.value = []
      total.value = 0
    } finally {
      loading.value = false
    }
  }

  const onSearch = () => {
    pageNum.value = 1
    loadList()
  }

  const onFilterChange = () => {
    pageNum.value = 1
    loadList()
  }

  const onPageSizeChange = () => {
    pageNum.value = 1
    loadList()
  }

  const onReset = () => {
    platformA.value = 'vip'
    platformB.value = 'tmall'
    prevA = platformA.value
    prevB = platformB.value
    scope.value = 'all'
    keyword.value = ''
    pageNum.value = 1
    loadList()
  }

  const onPlatformAChange = () => {
    if (platformA.value === platformB.value) {
      platformB.value = prevA
    }
    prevA = platformA.value
    prevB = platformB.value
    onSearch()
  }

  const onPlatformBChange = () => {
    if (platformA.value === platformB.value) {
      platformA.value = prevB
    }
    prevA = platformA.value
    prevB = platformB.value
    onSearch()
  }

  const swapPlatforms = () => {
    const nextA = platformB.value
    platformB.value = platformA.value
    platformA.value = nextA
    prevA = platformA.value
    prevB = platformB.value
    onSearch()
  }

  const onExport = async () => {
    if (!canExport.value || exporting.value) return
    exporting.value = true
    try {
      const res = await exportStyleDuplicateDetails({
        platformA: platformA.value,
        platformB: platformB.value,
        scope: scope.value,
        keyword: keyword.value.trim() || undefined
      })
      if (res?.url && downloadStorageFile(res)) {
        ElMessage.success(t('page.productStyleDuplicate.exportStarted'))
      } else {
        ElMessage.error(t('page.productStyleDuplicate.exportFailed'))
      }
    } catch {
      // 拦截器已提示
    } finally {
      exporting.value = false
    }
  }

  loadList()
</script>

<style lang="scss" scoped>
  .style-dup-page {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .platform-form {
    :deep(.el-form-item) {
      margin-bottom: 0;
    }
  }

  .rule-tip {
    margin-top: 10px;
    padding: 8px 12px;
    font-size: 12px;
    line-height: 1.7;
    color: var(--el-text-color-secondary);
    background: var(--el-fill-color-lighter);
    border-radius: var(--art-radius-sm);
  }

  .metric-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 12px;
  }

  .metric-card {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
    padding: 16px 18px;
    background: var(--el-bg-color);
    border: 1px solid var(--art-card-border);
    border-radius: 10px;
  }

  .metric-card--accent {
    border-left: 3px solid var(--el-color-primary);
  }

  .metric-card--online {
    border-left: 3px solid var(--el-color-success);
  }

  .metric-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .metric-title {
    font-size: 13px;
    font-weight: 600;
    color: var(--el-text-color-regular);
  }

  .metric-role {
    margin-left: 4px;
    padding: 0 5px;
    font-size: 11px;
    font-weight: 500;
    color: var(--el-text-color-secondary);
    border: 1px solid var(--el-border-color);
    border-radius: 4px;
  }

  .metric-icon {
    font-size: 16px;
    color: var(--el-text-color-secondary);
  }

  .metric-value {
    font-size: 30px;
    font-weight: 600;
    line-height: 1.15;
    color: var(--el-text-color-primary);
    font-variant-numeric: tabular-nums;
  }

  .metric-desc {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .metric-split {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 14px;
    margin-top: auto;
    padding-top: 6px;
    font-size: 12px;
    color: var(--el-text-color-regular);
    border-top: 1px dashed var(--el-border-color-lighter);
  }

  .platform-counts {
    display: flex;
    align-items: center;
    gap: 14px;
    margin-top: 4px;
  }

  .count-item {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .count-num {
    font-size: 24px;
    font-weight: 600;
    line-height: 1.2;
    color: var(--el-text-color-primary);
    font-variant-numeric: tabular-nums;
  }

  .count-label {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .count-divider {
    width: 1px;
    height: 30px;
    background: var(--el-border-color-lighter);
  }

  .table-card {
    min-height: 0;
  }

  .toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;

    :deep(.el-button + .el-button) {
      margin-left: 0;
    }
  }

  .keyword-input {
    width: 220px;
  }

  .btn-icon {
    margin-right: 4px;
  }

  .osn {
    font-weight: 600;
    color: var(--el-text-color-primary);
  }

  .name-cell {
    display: flex;
    flex-direction: column;
    gap: 2px;
    line-height: 1.45;
  }

  .name {
    color: var(--el-text-color-primary);
    word-break: break-all;
  }

  .name-meta {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .status-cell {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    align-items: center;
  }

  .empty-dash {
    color: var(--el-text-color-placeholder);
  }

  .pager {
    display: flex;
    justify-content: flex-end;
    margin-top: 12px;
  }

  @media (max-width: 1200px) {
    .metric-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (max-width: 640px) {
    .metric-grid {
      grid-template-columns: minmax(0, 1fr);
    }

    .keyword-input {
      width: 100%;
    }
  }
</style>
