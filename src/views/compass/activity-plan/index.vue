<template>
  <div class="compass-activity-plan">
    <!-- 搜索栏 -->
    <ElCard class="search-card" shadow="never">
      <ElForm inline @submit.prevent>
        <ElFormItem :label="$t('page.compassActivityPlan.keyword')">
          <ElInput
            v-model="keyword"
            :placeholder="$t('page.compassActivityPlan.keywordPlaceholder')"
            clearable
            style="width: 240px"
            @keyup.enter="onSearch"
            @clear="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.compassActivityPlan.mainPlanId')">
          <BatchSearchInput
            v-model="mainPlanIds"
            :title="$t('page.compassActivityPlan.mainPlanId')"
            :placeholder="$t('page.compassActivityPlan.batchPlaceholder')"
            @search="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.compassActivityPlan.subPlanId')">
          <BatchSearchInput
            v-model="subPlanIds"
            :title="$t('page.compassActivityPlan.subPlanId')"
            :placeholder="$t('page.compassActivityPlan.batchPlaceholder')"
            @search="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.compassActivityPlan.activityType')">
          <ElSelect
            v-model="activityType"
            clearable
            :placeholder="$t('page.compassActivityPlan.allTypes')"
            style="width: 150px"
            @change="onSearch"
          >
            <ElOption v-for="item in options.activityTypes" :key="item" :label="item" :value="item" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.compassActivityPlan.priceLevel')">
          <ElSelect
            v-model="priceLevel"
            clearable
            :placeholder="$t('page.compassActivityPlan.allLevels')"
            style="width: 150px"
            @change="onSearch"
          >
            <ElOption
              v-for="item in options.priceLevels"
              :key="item"
              :label="levelLabel(item)"
              :value="item"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.compassActivityPlan.status')">
          <ElSelect
            v-model="status"
            clearable
            :placeholder="$t('page.compassActivityPlan.allStatuses')"
            style="width: 130px"
            @change="onSearch"
          >
            <ElOption :label="$t('page.compassActivityPlan.statusUpcoming')" value="UPCOMING" />
            <ElOption :label="$t('page.compassActivityPlan.statusOngoing')" value="ONGOING" />
            <ElOption :label="$t('page.compassActivityPlan.statusEnded')" value="ENDED" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.compassActivityPlan.dateRange')">
          <ElDatePicker
            v-model="dateRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            :start-placeholder="$t('page.compassActivityPlan.startDate')"
            :end-placeholder="$t('page.compassActivityPlan.endDate')"
            clearable
            style="width: 240px"
            @change="onSearch"
          />
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" @click="onSearch">{{ $t('page.common.search') }}</ElButton>
          <ElButton @click="onReset">{{ $t('page.common.reset') }}</ElButton>
        </ElFormItem>
      </ElForm>
    </ElCard>

    <ElCard shadow="never">
      <ArtTableHeader
        :loading="loading"
        layout="refresh,size,fullscreen,columns,settings"
        @refresh="loadData"
      >
        <template #left>
          <ElButton v-if="canCreate" type="primary" @click="openCreate">
            {{ $t('page.compassActivityPlan.add') }}
          </ElButton>
          <ElButton v-if="canImport" type="success" @click="toggleImport">
            {{ $t('page.compassActivityPlan.importExcel') }}
          </ElButton>
        </template>
      </ArtTableHeader>

      <ElDialog
        v-model="importVisible"
        :title="$t('page.compassActivityPlan.importTitle')"
        width="720px"
        destroy-on-close
        @closed="closeImport"
      >
        <p class="import-panel__hint mb-4">{{ $t('page.compassActivityPlan.importHint') }}</p>

        <ElUpload
          v-model:file-list="importFiles"
          drag
          :auto-upload="false"
          :limit="1"
          accept=".xlsx,.xls"
          :on-change="onFileChange"
          :on-remove="onFileRemove"
          :on-exceed="onExceed"
          class="import-upload"
        >
          <div class="upload-inner">
            <div class="upload-hint">{{ $t('page.compassActivityPlan.dropHint') }}</div>
            <div class="upload-tip">{{ $t('page.compassActivityPlan.fileTip') }}</div>
          </div>
        </ElUpload>

        <div class="import-actions">
          <ElButton :loading="templateDownloading" @click="onDownloadTemplate">
            {{ $t('page.compassActivityPlan.downloadTemplate') }}
          </ElButton>
          <ElButton
            type="primary"
            :loading="importing"
            :disabled="!selectedFile || importing"
            @click="onImport"
          >
            {{
              importing
                ? $t('page.compassActivityPlan.importing')
                : $t('page.compassActivityPlan.startImport')
            }}
          </ElButton>
        </div>

        <ElAlert
          v-if="importResult"
          :type="importResult.success ? 'success' : 'error'"
          :closable="false"
          show-icon
          class="import-result"
        >
          <template #title>
            {{
              importResult.success
                ? $t('page.compassActivityPlan.importSuccess')
                : $t('page.compassActivityPlan.importFailed')
            }}
            · {{ importResult.message }}
          </template>
          <div v-if="importResult.success" class="import-result__summary">
            {{
              $t('page.compassActivityPlan.importSummary', {
                total: importResult.totalRows,
                inserted: importResult.inserted,
                updated: importResult.updated
              })
            }}
          </div>
          <ul v-if="importResult.errors?.length" class="import-result__errors">
            <li v-for="(err, idx) in importResult.errors" :key="idx">{{ err }}</li>
          </ul>
        </ElAlert>

        <template #footer>
          <ElButton @click="importVisible = false">
            {{ $t('page.compassActivityPlan.cancel') }}
          </ElButton>
        </template>
      </ElDialog>

      <div ref="tableWrapRef">
        <ElTable
          v-loading="loading"
          :data="rows"
          border
          stripe
          row-key="id"
          :span-method="spanMethod"
          :max-height="maxHeight"
          :empty-text="$t('page.compassActivityPlan.noData')"
        >
          <ElTableColumn
            prop="mainPlanName"
            :label="$t('page.compassActivityPlan.mainPlanName')"
            min-width="210"
          >
            <template #default="{ row }">
              <div class="plan-cell">
                <span class="plan-name" :title="row.mainPlanName">{{ row.mainPlanName || '-' }}</span>
                <span v-if="row.mainPlanId" class="plan-id">ID {{ row.mainPlanId }}</span>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.compassActivityPlan.activityDesc')" min-width="200">
            <template #default="{ row }">
              <span v-if="activityDescOf(row)" class="desc-text" :title="activityDescOf(row)">
                {{ activityDescOf(row) }}
              </span>
              <span v-else class="muted">-</span>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="subPlanName"
            :label="$t('page.compassActivityPlan.subPlanName')"
            min-width="260"
          >
            <template #default="{ row }">
              <div class="plan-cell">
                <span class="plan-name" :title="row.subPlanName">{{ row.subPlanName }}</span>
                <span v-if="row.subPlanId" class="plan-id">ID {{ row.subPlanId }}</span>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="activityType"
            :label="$t('page.compassActivityPlan.activityType')"
            min-width="118"
          >
            <template #default="{ row }">
              <span class="type-cell">
                <i class="type-dot" :style="{ background: typeColor(row.activityType) }" />
                {{ row.activityType }}
              </span>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="priceLevel"
            :label="$t('page.compassActivityPlan.priceLevelLabel')"
            width="112"
          >
            <template #default="{ row }">
              <ElTag
                size="small"
                :type="levelTagType(row.priceLevel)"
                effect="plain"
                :class="{
                  'level-tag--black': row.priceLevel === '特批活动',
                  'level-tag--red': row.priceLevel === '超白金new'
                }"
              >
                {{ levelLabel(row.priceLevel) }}
              </ElTag>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.compassActivityPlan.duration')" min-width="286">
            <template #default="{ row }">
              <div class="date-cell">
                <span class="date-text">
                  <span class="date-label">
                    {{ $t('page.compassActivityPlan.startDateLabel') }}
                  </span>
                  {{ formatPlanTime(row.startDate) }}
                </span>
                <span class="date-text">
                  <span class="date-label">
                    {{ $t('page.compassActivityPlan.endDateLabel') }}
                  </span>
                  {{ formatPlanTime(row.endDate) }}
                </span>
                <span class="days-text">{{ dayText(row.startDate, row.endDate) }}</span>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="remark"
            :label="$t('page.compassActivityPlan.remark')"
            min-width="230"
          >
            <template #default="{ row }">
              <div v-if="editingRemarkId === row.id" class="remark-editor">
                <ElInput
                  v-model="remarkDraft"
                  size="small"
                  maxlength="500"
                  :placeholder="$t('page.compassActivityPlan.remarkPlaceholder')"
                  @keyup.enter.prevent="saveRemark(row)"
                  @keyup.esc="cancelRemark"
                  @blur="saveRemark(row)"
                />
                <div class="remark-tip">{{ $t('page.compassActivityPlan.remarkEditTip') }}</div>
              </div>
              <div v-else class="remark-text" @click="canEdit && startRemark(row)">
                <span v-if="row.remark" :title="row.remark">{{ row.remark }}</span>
                <span v-else class="remark-empty">
                  {{ $t('page.compassActivityPlan.remarkEmpty') }}
                </span>
                <span class="remark-edit-hint">{{ $t('page.compassActivityPlan.edit') }}</span>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.compassActivityPlan.source')" width="84">
            <template #default="{ row }">
              <ElTag
                size="small"
                :type="row.source === 'MANUAL' ? 'warning' : 'info'"
                effect="plain"
              >
                {{
                  row.source === 'MANUAL'
                    ? $t('page.compassActivityPlan.sourceManual')
                    : $t('page.compassActivityPlan.sourceImport')
                }}
              </ElTag>
            </template>
          </ElTableColumn>
          <ElTableColumn
            :label="$t('page.common.action')"
            width="120"
            fixed="right"
          >
            <template #default="{ row }">
              <ElButton v-if="canEdit" link type="primary" @click="openEdit(row)">
                {{ $t('page.compassActivityPlan.edit') }}
              </ElButton>
              <ElButton v-if="canDelete" link type="danger" @click="onDelete(row)">
                {{ $t('page.compassActivityPlan.delete') }}
              </ElButton>
            </template>
          </ElTableColumn>
        </ElTable>
      </div>

      <ElPagination
        class="pager"
        background
        layout="total, sizes, prev, pager, next, jumper"
        :total="total"
        :current-page="pageNum"
        :page-size="pageSize"
        :page-sizes="[10, 20, 50, 100]"
        @current-change="onPageChange"
        @size-change="onSizeChange"
      />
    </ElCard>

    <!-- 新增 / 编辑 -->
    <ElDialog
      v-model="dialogVisible"
      :title="
        isEdit
          ? $t('page.compassActivityPlan.editTitle')
          : $t('page.compassActivityPlan.addTitle')
      "
      width="680px"
      destroy-on-close
      class="plan-dialog"
    >
      <ElForm ref="formRef" :model="form" :rules="rules" label-width="96px" class="plan-form">
        <div class="form-grid">
          <ElFormItem :label="$t('page.compassActivityPlan.mainPlanId')" prop="mainPlanId">
            <ElSelect
              v-model="form.mainPlanId"
              filterable
              allow-create
              clearable
              default-first-option
              :placeholder="$t('page.compassActivityPlan.mainPlanSelectPlaceholder')"
              style="width: 100%"
              @change="onMainPlanChange"
            >
              <ElOption
                v-for="item in options.mainPlans"
                :key="item.id"
                :label="planOptionLabel(item)"
                :value="item.id"
              />
            </ElSelect>
          </ElFormItem>
          <ElFormItem :label="$t('page.compassActivityPlan.mainPlanName')" prop="mainPlanName">
            <ElInput
              v-model="form.mainPlanName"
              maxlength="255"
              :placeholder="$t('page.compassActivityPlan.mainPlanNamePlaceholder')"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.compassActivityPlan.subPlanId')" prop="subPlanId">
            <ElInput
              v-model="form.subPlanId"
              maxlength="32"
              :placeholder="$t('page.compassActivityPlan.subPlanIdPlaceholder')"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.compassActivityPlan.subPlanName')" prop="subPlanName">
            <ElInput
              v-model="form.subPlanName"
              maxlength="255"
              :placeholder="$t('page.compassActivityPlan.subPlanNamePlaceholder')"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.compassActivityPlan.activityTypeLabel')" prop="activityType">
            <ElSelect
              v-model="form.activityType"
              filterable
              allow-create
              default-first-option
              :placeholder="$t('page.compassActivityPlan.typePlaceholder')"
              style="width: 100%"
            >
              <ElOption v-for="item in options.activityTypes" :key="item" :label="item" :value="item" />
            </ElSelect>
          </ElFormItem>
          <ElFormItem :label="$t('page.compassActivityPlan.priceLevelLabel')" prop="priceLevel">
            <ElSelect
              v-model="form.priceLevel"
              :placeholder="$t('page.compassActivityPlan.levelPlaceholder')"
              style="width: 100%"
            >
              <ElOption
                v-for="item in levelOptions"
                :key="item"
                :label="levelLabel(item)"
                :value="item"
              />
            </ElSelect>
          </ElFormItem>
        </div>
        <ElFormItem :label="$t('page.compassActivityPlan.activityTime')" prop="dateRange">
          <ElDatePicker
            v-model="formRange"
            type="datetimerange"
            value-format="YYYY-MM-DD HH:mm:ss"
            :default-time="defaultRangeTimes"
            :start-placeholder="$t('page.compassActivityPlan.startDate')"
            :end-placeholder="$t('page.compassActivityPlan.endDate')"
            style="width: 100%"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.compassActivityPlan.remark')" prop="remark">
          <ElInput
            v-model="form.remark"
            type="textarea"
            :rows="2"
            maxlength="500"
            show-word-limit
            :placeholder="$t('page.compassActivityPlan.remarkPlaceholder')"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.compassActivityPlan.activityDesc')" prop="activityDesc">
          <ElInput
            v-model="form.activityDesc"
            type="textarea"
            :rows="3"
            :placeholder="$t('page.compassActivityPlan.descPlaceholder')"
          />
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="dialogVisible = false">
          {{ $t('page.compassActivityPlan.cancel') }}
        </ElButton>
        <ElButton type="primary" :loading="saving" @click="onSave">
          {{ $t('page.compassActivityPlan.save') }}
        </ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import { computed, onMounted, reactive, ref } from 'vue'
  import { useI18n } from 'vue-i18n'
  import {
    ElMessage,
    ElMessageBox,
    type FormInstance,
    type FormItemRule,
    type FormRules,
    type UploadFile
  } from 'element-plus'
  import {
    createActivityPlan,
    deleteActivityPlan,
    downloadActivityPlanTemplate,
    fetchActivityPlanOptions,
    fetchActivityPlanPage,
    importActivityPlan,
    updateActivityPlan,
    updateActivityPlanRemark,
    type VipActivityPlan,
    type VipActivityPlanImportResult,
    type VipActivityPlanOptions
  } from '@/api/vip-activity-plan'
  import { usePermission } from '@/hooks/core/usePermission'
  import { useTableAutoHeight } from '@/hooks/core/useTableAutoHeight'
  import BatchSearchInput from '@/components/business/batch-search-input.vue'
  import ArtTableHeader from '@/components/core/tables/art-table-header/index.vue'

  defineOptions({ name: 'CompassActivityPlan' })

  const { t } = useI18n()
  const { hasPermission } = usePermission()
  const canCreate = computed(() => hasPermission('compass:activity-plan:create'))
  const canEdit = computed(() => hasPermission('compass:activity-plan:edit'))
  const canDelete = computed(() => hasPermission('compass:activity-plan:delete'))
  const canImport = computed(() => hasPermission('compass:activity-plan:import'))

  const TYPE_COLORS: Record<string, string> = {
    快抢活动: '#ef4444',
    专享价: '#3b82f6',
    优享降: '#8b5cf6',
    闪降红包: '#f97316',
    折扣券: '#14b8a6',
    品牌券: '#eab308'
  }
  const LEVEL_ORDER = ['特批活动', '超白金new', '白金等级', '黄金等级', '-']

  const loading = ref(false)
  const saving = ref(false)
  const rows = ref<VipActivityPlan[]>([])
  const total = ref(0)
  const pageNum = ref(1)
  const pageSize = ref(20)
  const tableWrapRef = ref<HTMLElement>()
  const { maxHeight } = useTableAutoHeight(tableWrapRef)

  const keyword = ref('')
  const mainPlanIds = ref<string[]>([])
  const subPlanIds = ref<string[]>([])
  const activityType = ref('')
  const priceLevel = ref('')
  const status = ref('')
  const dateRange = ref<[string, string] | null>(null)
  const options = reactive<VipActivityPlanOptions>({
    activityTypes: [],
    priceLevels: [],
    mainPlans: [],
    subPlans: []
  })

  const levelOptions = computed(() => {
    const values = new Set([...LEVEL_ORDER, ...options.priceLevels])
    return [...values]
  })

  const levelLabel = (value?: string | null) =>
    !value || value === '-'
      ? t('page.compassActivityPlan.levelUnclassified')
      : value

  const levelTagType = (value?: string | null) => {
    switch (value) {
      case '特批活动':
        return 'success'
      case '超白金new':
        return 'danger'
      case '白金等级':
        return 'primary'
      case '黄金等级':
        return 'warning'
      default:
        return 'info'
    }
  }

  const planOptionLabel = (item: { id: string; name: string }) =>
    item.name ? `${item.name} (${item.id})` : item.id

  /** 同一主计划连续行由首行跨行合并，其余行在合并列隐藏 */
  const rowSpanMap = computed(() => {
    const map = new Map<number, number>()
    const source = rows.value
    let start = 0
    while (start < source.length) {
      const planId = source[start].mainPlanId
      let end = start + 1
      if (planId) {
        while (end < source.length && source[end].mainPlanId === planId) end++
      }
      const firstId = source[start].id
      if (firstId != null) map.set(firstId, end - start)
      for (let i = start + 1; i < end; i++) {
        const id = source[i].id
        if (id != null) map.set(id, 0)
      }
      start = end
    }
    return map
  })

  /** 主计划名称与活动说明同属主计划维度，两列一起跨行合并 */
  const MERGED_COLUMN_INDEXES = new Set([0, 1])

  const spanMethod = ({ row, columnIndex }: { row: VipActivityPlan; columnIndex: number }) => {
    if (!MERGED_COLUMN_INDEXES.has(columnIndex)) return [1, 1]
    const span = row.id != null ? rowSpanMap.value.get(row.id) : undefined
    if (span == null) return [1, 1]
    return span > 0 ? [span, 1] : [0, 0]
  }

  /** 合并后的活动说明取组内首个非空值，避免首行为空时整块显示占位符 */
  const mainPlanDescMap = computed(() => {
    const map = new Map<number, string>()
    const source = rows.value
    let start = 0
    while (start < source.length) {
      const planId = source[start].mainPlanId
      let end = start + 1
      if (planId) {
        while (end < source.length && source[end].mainPlanId === planId) end++
      }
      const firstId = source[start].id
      if (firstId != null) {
        const desc = source
          .slice(start, end)
          .map((item) => item.activityDesc?.trim())
          .find((value) => !!value)
        map.set(firstId, desc ?? '')
      }
      start = end
    }
    return map
  })

  const activityDescOf = (row: VipActivityPlan) => {
    if (row.id == null) return row.activityDesc ?? ''
    const desc = mainPlanDescMap.value.get(row.id)
    return desc ?? row.activityDesc ?? ''
  }

  const typeColor = (value?: string | null) =>
    TYPE_COLORS[value || ''] || 'var(--el-color-info)'

  /** 接口返回 ISO（2026-09-20T20:00:00），列表展示为 2026-09-20 20:00:00 */
  const formatPlanTime = (value?: string | null) =>
    value ? value.slice(0, 19).replace('T', ' ') : '-'

  /** ElDatePicker(datetimerange) 回填与提交统一使用 YYYY-MM-DD HH:mm:ss */
  const toPickerTime = (value?: string | null) =>
    value ? value.slice(0, 19).replace('T', ' ') : ''

  const dayText = (start?: string, end?: string) => {
    if (!start || !end) return ''
    const startTime = new Date(`${start.slice(0, 10)}T00:00:00`).getTime()
    const endTime = new Date(`${end.slice(0, 10)}T00:00:00`).getTime()
    if (Number.isNaN(startTime) || Number.isNaN(endTime)) return ''
    const days = Math.round((endTime - startTime) / 86400000) + 1
    return t('page.compassActivityPlan.days', { days })
  }

  const loadOptions = async () => {
    try {
      const data = await fetchActivityPlanOptions()
      options.activityTypes = data?.activityTypes ?? []
      options.priceLevels = data?.priceLevels ?? []
      options.mainPlans = data?.mainPlans ?? []
      options.subPlans = data?.subPlans ?? []
    } catch (e) {
      console.error('加载活动计划筛选项失败', e)
    }
  }

  const loadData = async () => {
    loading.value = true
    try {
      const data = await fetchActivityPlanPage({
        pageNum: pageNum.value,
        pageSize: pageSize.value,
        keyword: keyword.value.trim() || undefined,
        mainPlanIds: mainPlanIds.value.length ? mainPlanIds.value : undefined,
        subPlanIds: subPlanIds.value.length ? subPlanIds.value : undefined,
        activityType: activityType.value || undefined,
        priceLevel: priceLevel.value || undefined,
        status: status.value || undefined,
        startDate: dateRange.value?.[0],
        endDate: dateRange.value?.[1]
      })
      rows.value = data?.records ?? []
      total.value = data?.total ?? 0
    } catch (e: any) {
      ElMessage.error(e?.message || t('page.common.operationFailed'))
    } finally {
      loading.value = false
    }
  }

  const onSearch = () => {
    pageNum.value = 1
    loadData()
  }

  const onReset = () => {
    keyword.value = ''
    mainPlanIds.value = []
    subPlanIds.value = []
    activityType.value = ''
    priceLevel.value = ''
    status.value = ''
    dateRange.value = null
    pageNum.value = 1
    loadData()
  }

  const onPageChange = (page: number) => {
    pageNum.value = page
    loadData()
  }

  const onSizeChange = (size: number) => {
    pageSize.value = size
    pageNum.value = 1
    loadData()
  }

  // ---------------- 备注内联编辑 ----------------
  const editingRemarkId = ref<number>()
  const remarkDraft = ref('')

  const startRemark = (row: VipActivityPlan) => {
    if (!row.id) return
    editingRemarkId.value = row.id
    remarkDraft.value = row.remark || ''
  }

  const cancelRemark = () => {
    editingRemarkId.value = undefined
    remarkDraft.value = ''
  }

  const saveRemark = async (row: VipActivityPlan) => {
    if (editingRemarkId.value !== row.id || !row.id) return
    const id = row.id
    const value = remarkDraft.value.trim()
    editingRemarkId.value = undefined
    if (value === (row.remark || '')) return
    try {
      await updateActivityPlanRemark(id, value)
      row.remark = value
      ElMessage.success(t('page.compassActivityPlan.remarkSaved'))
    } catch (e: any) {
      ElMessage.error(e?.message || t('page.compassActivityPlan.remarkSaveFailed'))
    }
  }

  // ---------------- 新增 / 编辑 ----------------
  const dialogVisible = ref(false)
  const isEdit = ref(false)
  const formRef = ref<FormInstance>()
  const formRange = ref<[string, string] | null>(null)
  const defaultRangeTimes: [Date, Date] = [
    new Date(2000, 0, 1, 0, 0, 0),
    new Date(2000, 0, 1, 23, 59, 59)
  ]
  const form = reactive({
    id: undefined as number | undefined,
    mainPlanId: '',
    mainPlanName: '',
    activityDesc: '',
    subPlanId: '',
    subPlanName: '',
    priceLevel: '-',
    activityType: '',
    remark: ''
  })

  const requiredText = (labelKey: string, trigger: 'blur' | 'change' = 'blur'): FormItemRule => ({
    required: true,
    validator: (_rule, value, callback) => {
      if (!String(value ?? '').trim()) {
        callback(new Error(t('page.common.inputRequired', { field: t(labelKey) })))
      } else {
        callback()
      }
    },
    trigger
  })

  const rules: FormRules = {
    mainPlanId: [
      requiredText('page.compassActivityPlan.mainPlanId', 'change')
    ],
    mainPlanName: [
      requiredText('page.compassActivityPlan.mainPlanName', 'blur')
    ],
    subPlanId: [
      requiredText('page.compassActivityPlan.subPlanId', 'blur')
    ],
    subPlanName: [
      {
        required: true,
        message: t('page.common.inputRequired', {
          field: t('page.compassActivityPlan.subPlanName')
        }),
        trigger: 'blur'
      }
    ],
    activityType: [
      {
        required: true,
        message: t('page.common.inputRequired', {
          field: t('page.compassActivityPlan.activityTypeLabel')
        }),
        trigger: 'change'
      }
    ],
    dateRange: [
      {
        required: true,
        validator: (_rule, _value, callback) => {
          if (!formRange.value) callback(new Error(t('page.compassActivityPlan.startDateLabel')))
          else callback()
        },
        trigger: 'change'
      }
    ]
  }

  const resetForm = () => {
    form.id = undefined
    form.mainPlanId = ''
    form.mainPlanName = ''
    form.activityDesc = ''
    form.subPlanId = ''
    form.subPlanName = ''
    form.priceLevel = '-'
    form.activityType = ''
    form.remark = ''
    formRange.value = null
    formRef.value?.clearValidate()
  }

  const openCreate = () => {
    isEdit.value = false
    resetForm()
    dialogVisible.value = true
  }

  /** 选择已有主计划时带出名称；手工输入新 ID 时保留自行填写的名称 */
  const onMainPlanChange = (value: string) => {
    const match = options.mainPlans.find((item) => item.id === value)
    if (match?.name) form.mainPlanName = match.name
  }

  const openEdit = (row: VipActivityPlan) => {
    isEdit.value = true
    form.id = row.id
    form.mainPlanId = row.mainPlanId || ''
    form.mainPlanName = row.mainPlanName || ''
    form.activityDesc = row.activityDesc || ''
    form.subPlanId = row.subPlanId || ''
    form.subPlanName = row.subPlanName || ''
    form.priceLevel = row.priceLevel || '-'
    form.activityType = row.activityType || ''
    form.remark = row.remark || ''
    formRange.value = [toPickerTime(row.startDate), toPickerTime(row.endDate)]
    dialogVisible.value = true
  }

  const onSave = async () => {
    if (!formRef.value) return
    const valid = await formRef.value.validate().catch(() => false)
    if (!valid) return
    if (!formRange.value) {
      ElMessage.warning(t('page.compassActivityPlan.startDateLabel'))
      return
    }
    saving.value = true
    try {
      const payload: VipActivityPlan = {
        id: form.id,
        mainPlanId: form.mainPlanId.trim(),
        mainPlanName: form.mainPlanName.trim(),
        activityDesc: form.activityDesc.trim() || null,
        subPlanId: form.subPlanId.trim() || null,
        subPlanName: form.subPlanName.trim(),
        priceLevel: form.priceLevel || '-',
        activityType: form.activityType.trim(),
        startDate: formRange.value[0].replace(' ', 'T'),
        endDate: formRange.value[1].replace(' ', 'T'),
        remark: form.remark.trim()
      }
      if (isEdit.value) await updateActivityPlan(payload)
      else await createActivityPlan(payload)
      ElMessage.success(t('page.compassActivityPlan.saveSuccess'))
      dialogVisible.value = false
      await Promise.all([loadData(), loadOptions()])
    } catch (e: any) {
      ElMessage.error(e?.message || t('page.common.operationFailed'))
    } finally {
      saving.value = false
    }
  }

  const onDelete = async (row: VipActivityPlan) => {
    if (!row.id) return
    try {
      await ElMessageBox.confirm(
        t('page.compassActivityPlan.deleteConfirm', { name: row.subPlanName }),
        t('page.common.confirm'),
        { type: 'warning' }
      )
    } catch {
      return
    }
    try {
      await deleteActivityPlan(row.id)
      ElMessage.success(t('page.compassActivityPlan.deleteSuccess'))
      if (rows.value.length === 1 && pageNum.value > 1) pageNum.value--
      await loadData()
    } catch (e: any) {
      ElMessage.error(e?.message || t('page.common.operationFailed'))
    }
  }

  // ---------------- 导入 ----------------
  const importVisible = ref(false)
  const importing = ref(false)
  const templateDownloading = ref(false)
  const importFiles = ref<UploadFile[]>([])
  const importResult = ref<VipActivityPlanImportResult>()
  const selectedFile = ref<File>()

  /** 下载导入模板：表头与导入解析字段一致 */
  const onDownloadTemplate = async () => {
    if (templateDownloading.value) return
    templateDownloading.value = true
    try {
      const blob = await downloadActivityPlanTemplate()
      const fileSaver = await import('file-saver')
      const saveAs = fileSaver.default || fileSaver.saveAs
      saveAs(blob, `${t('page.compassActivityPlan.templateFileName')}.xlsx`)
      ElMessage.success(t('page.shared.exportSuccess'))
    } catch {
      // 拦截器已提示
    } finally {
      templateDownloading.value = false
    }
  }

  const toggleImport = () => {
    if (importVisible.value) {
      importVisible.value = false
      return
    }
    importResult.value = undefined
    importVisible.value = true
  }

  const closeImport = () => {
    importVisible.value = false
    importFiles.value = []
    selectedFile.value = undefined
    importing.value = false
  }

  const onFileChange = (file: UploadFile) => {
    selectedFile.value = file.raw
    importResult.value = undefined
  }

  const onFileRemove = () => {
    selectedFile.value = undefined
  }

  const onExceed = (files: File[]) => {
    const file = files[0]
    if (!file) return
    importFiles.value = [
      {
        name: file.name,
        size: file.size,
        uid: Date.now(),
        status: 'ready',
        raw: file
      } as UploadFile
    ]
    selectedFile.value = file
    importResult.value = undefined
  }

  const onImport = async () => {
    const file = selectedFile.value
    if (!file) return
    const lower = file.name.toLowerCase()
    if (!lower.endsWith('.xlsx') && !lower.endsWith('.xls')) {
      ElMessage.warning(t('page.compassActivityPlan.fileTip'))
      return
    }
    importing.value = true
    importResult.value = undefined
    try {
      const result = await importActivityPlan(file)
      importResult.value = result
      if (result?.success) {
        pageNum.value = 1
        await Promise.all([loadData(), loadOptions()])
      }
    } catch (e: any) {
      importResult.value = {
        success: false,
        message: e?.message || t('page.compassActivityPlan.importFailed'),
        totalRows: 0,
        inserted: 0,
        updated: 0,
        errors: []
      }
    } finally {
      importing.value = false
    }
  }

  onMounted(() => {
    loadData()
    loadOptions()
  })
</script>

<style scoped>
  .search-card {
    margin-bottom: 16px;
  }

  .toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 12px;
  }

  .toolbar-total {
    font-family: 'DIN', sans-serif;
    font-size: 20px;
    color: var(--art-gray-800);
  }

  .import-panel {
    margin-bottom: 14px;
    padding: 14px 16px;
    background: var(--el-color-success-light-9);
    border: 1px solid var(--el-color-success-light-5);
    border-radius: var(--art-radius-md);
  }

  .import-panel__head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 12px;
  }

  .import-panel__title {
    font-size: 14px;
    font-weight: 600;
    color: var(--art-gray-900);
  }

  .import-panel__hint {
    margin-top: 4px;
    font-size: 12px;
    line-height: 1.6;
    color: var(--art-gray-600);
  }

  .import-upload :deep(.el-upload-dragger) {
    padding: 14px 12px;
    background: var(--el-bg-color);
  }

  .upload-inner {
    padding: 6px 0;
  }

  .upload-hint {
    font-size: 13px;
    color: var(--art-gray-800);
  }

  .upload-tip {
    margin-top: 4px;
    font-size: 12px;
    color: var(--art-gray-500);
  }

  .import-actions {
    margin-top: 12px;
  }

  .import-result {
    margin-top: 12px;
  }

  .import-result__summary {
    margin-top: 2px;
    font-size: 12px;
  }

  .import-result__errors {
    max-height: 160px;
    margin: 6px 0 0;
    padding-left: 18px;
    overflow: auto;
    font-size: 12px;
    line-height: 1.7;
  }

  .level-tag--black {
    --el-tag-bg-color: #000;
    --el-tag-border-color: #000;
    --el-tag-text-color: var(--default-box-color);
  }

  .level-tag--red {
    --el-tag-bg-color: #e60012;
    --el-tag-border-color: #e60012;
    --el-tag-text-color: var(--default-box-color);
  }

  .type-cell {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    white-space: nowrap;
  }

  .type-dot {
    display: inline-block;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    flex: none;
  }

  .plan-cell {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .plan-name {
    overflow: hidden;
    color: var(--art-gray-900);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .plan-id {
    font-family: 'DIN', monospace;
    font-size: 11px;
    color: var(--art-gray-500);
    letter-spacing: 0.2px;
  }

  .desc-text {
    display: -webkit-box;
    overflow: hidden;
    color: var(--art-gray-700);
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

  .muted {
    color: var(--el-text-color-placeholder);
  }

  .date-cell {
    display: flex;
    flex-direction: column;
    gap: 1px;
    line-height: 1.5;
  }

  .date-text {
    font-family: 'DIN', sans-serif;
    font-size: 12px;
    white-space: nowrap;
  }

  .date-label {
    margin-right: 4px;
    font-family: inherit;
    font-size: 11px;
    color: var(--art-gray-500);
  }

  .days-text {
    font-size: 11px;
    color: var(--art-gray-500);
    white-space: nowrap;
  }

  .remark-text {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 22px;
    cursor: pointer;
  }

  .remark-text > span:first-child {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .remark-empty {
    color: var(--el-text-color-placeholder);
  }

  .remark-edit-hint {
    flex: none;
    font-size: 11px;
    color: var(--el-color-primary);
    opacity: 0;
    transition: opacity 0.15s ease;
  }

  .remark-text:hover .remark-edit-hint {
    opacity: 1;
  }

  .remark-editor {
    min-width: 160px;
  }

  .remark-tip {
    margin-top: 2px;
    font-size: 11px;
    color: var(--art-gray-500);
  }

  .pager {
    margin-top: 14px;
    justify-content: flex-end;
  }

  .form-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: 16px;
  }

  @media (max-width: 720px) {
    .toolbar {
      align-items: flex-start;
      flex-wrap: wrap;
    }

    .form-grid {
      grid-template-columns: minmax(0, 1fr);
    }

    .import-panel__head {
      flex-direction: column;
    }

    .pager {
      justify-content: center;
    }
  }
</style>