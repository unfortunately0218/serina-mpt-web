<!-- 补货在途：金山文档授权 / 配置补货表格 / 预览导入，三段分别受独立权限控制 -->
<template>
  <ElDialog
    :model-value="modelValue"
    :title="$t('page.inventoryForecast.wpsTitle')"
    width="760px"
    align-center
    append-to-body
    destroy-on-close
    @update:model-value="emit('update:modelValue', $event)"
    @open="onOpen"
  >
    <div class="wps-dialog">
      <!-- 授权 -->
      <section class="wps-section">
        <div class="wps-section__head">
          <span class="wps-section__title">{{ $t('page.inventoryForecast.wpsAuthSection') }}</span>
          <ElTag v-if="status?.authorized" type="success" size="small">
            {{ $t('page.inventoryForecast.wpsAuthorized') }}
          </ElTag>
          <ElTag v-else type="warning" size="small">
            {{ $t('page.inventoryForecast.wpsNotAuthorized') }}
          </ElTag>
        </div>
        <div v-if="status?.authorized" class="wps-row">
          <span v-if="status.authorizedAt" class="wps-muted">
            {{
              $t('page.inventoryForecast.wpsAuthorizedAt', {
                time: formatTime(status.authorizedAt)
              })
            }}
          </span>
          <ElButton v-if="canAuth" size="small" :loading="authLoading" @click="authorize">
            {{ $t('page.inventoryForecast.wpsReauthorize') }}
          </ElButton>
        </div>
        <template v-else>
          <div class="wps-muted">{{ $t('page.inventoryForecast.wpsAuthTip') }}</div>
          <ElButton
            v-if="canAuth"
            type="primary"
            size="small"
            :loading="authLoading"
            @click="authorize"
          >
            {{ $t('page.inventoryForecast.wpsAuthorize') }}
          </ElButton>
          <div v-else class="wps-muted">{{ $t('page.inventoryForecast.wpsNoAuthPerm') }}</div>
        </template>
      </section>

      <!-- 配置文档 -->
      <section v-if="status?.authorized" class="wps-section">
        <div class="wps-section__head">
          <span class="wps-section__title">{{ $t('page.inventoryForecast.wpsDocSection') }}</span>
        </div>
        <div class="wps-muted">{{ $t('page.inventoryForecast.wpsDocTip') }}</div>
        <div class="wps-row">
          <span class="wps-label">{{ $t('page.inventoryForecast.wpsCurrentDoc') }}</span>
          <span v-if="status?.docToken" class="wps-doc" :title="status.docToken">
            {{ status.docLink || status.docToken }}
          </span>
          <span v-else class="wps-muted">{{ $t('page.inventoryForecast.wpsNoDoc') }}</span>
        </div>
        <template v-if="canDoc">
          <div class="wps-input-row">
            <ElInput
              v-model="docDraft"
              clearable
              :placeholder="$t('page.inventoryForecast.wpsDocLinkPlaceholder')"
              @keyup.enter="saveDocLink"
            />
            <ElButton type="primary" :loading="docSaving" @click="saveDocLink">
              {{ $t('page.inventoryForecast.wpsSaveDoc') }}
            </ElButton>
          </div>
          <div class="wps-input-row">
            <ElSelect
              v-model="docChoice"
              filterable
              :loading="docsLoading"
              :placeholder="$t('page.inventoryForecast.wpsSelectFromList')"
              style="flex: 1"
              @visible-change="onDocsVisible"
            >
              <ElOption
                v-for="doc in docOptions"
                :key="doc.token"
                :label="doc.name"
                :value="doc.token"
              />
            </ElSelect>
            <ElButton :disabled="!docChoice" :loading="docSaving" @click="useSelectedDoc">
              {{ $t('page.inventoryForecast.wpsUseDoc') }}
            </ElButton>
          </div>
        </template>
        <div v-else class="wps-muted">{{ $t('page.inventoryForecast.wpsNoDocPerm') }}</div>
      </section>

      <!-- 预览与导入 -->
      <section v-if="status?.authorized" class="wps-section">
        <div class="wps-section__head">
          <span class="wps-section__title">{{ $t('page.inventoryForecast.wpsImportSection') }}</span>
          <ElButton
            v-if="canImport"
            size="small"
            :loading="previewLoading"
            :disabled="!status?.docToken"
            @click="loadPreview"
          >
            {{ $t('page.inventoryForecast.wpsPreview') }}
          </ElButton>
        </div>
        <div v-if="!canImport" class="wps-muted">
          {{ $t('page.inventoryForecast.wpsNoImportPerm') }}
        </div>
        <template v-else-if="preview">
          <div class="wps-muted">
            {{
              $t('page.inventoryForecast.wpsPreviewSummary', {
                sheet: preview.sheetName,
                rows: preview.totalRows,
                qty: preview.totalQty,
                invalid: preview.invalidRows
              })
            }}
          </div>
          <template v-if="preview.arrivals.length">
            <div class="wps-muted">{{ $t('page.inventoryForecast.wpsSelectArrivalHint') }}</div>
            <ElCheckboxGroup v-model="selectedArrivals" class="wps-arrivals">
              <ElCheckbox
                v-for="item in preview.arrivals"
                :key="item.date"
                :value="item.date"
                border
              >
                {{ item.date }} · {{ item.qty }} · {{ item.barcodeCount }}
              </ElCheckbox>
            </ElCheckboxGroup>
            <div class="wps-actions">
              <ElButton
                type="primary"
                :loading="importing"
                :disabled="!selectedArrivals.length"
                @click="importSelected"
              >
                {{ $t('page.inventoryForecast.wpsImport') }}
              </ElButton>
              <ElButton :loading="importing" @click="importAll">
                {{ $t('page.inventoryForecast.wpsImportAll') }}
              </ElButton>
            </div>
          </template>
          <ElAlert
            v-else
            type="info"
            :closable="false"
            show-icon
            :title="$t('page.inventoryForecast.wpsNoData')"
          />
        </template>
        <div v-if="!status?.docToken" class="wps-muted">
          {{ $t('page.inventoryForecast.wpsNoDoc') }}
        </div>
      </section>

      <!-- 手工维护在途：直接落库，可增删改，不依赖金山文档 -->
      <section v-if="canImport" class="wps-section">
        <div class="wps-section__head">
          <span class="wps-section__title">{{ $t('page.inventoryForecast.wpsManualSection') }}</span>
          <ElButton size="small" :loading="rowsLoading" @click="loadRows">
            {{ $t('page.common.refresh') }}
          </ElButton>
          <ElButton v-if="!adding" size="small" type="primary" plain @click="startAdd">
            {{ $t('page.inventoryForecast.wpsManualAdd') }}
          </ElButton>
        </div>
        <div class="wps-muted">{{ $t('page.inventoryForecast.wpsManualTip') }}</div>
        <div class="wps-input-row">
          <ElInput
            v-model="rowKeyword"
            clearable
            :placeholder="$t('page.inventoryForecast.wpsManualKeywordPlaceholder')"
            @keyup.enter="loadRows"
          />
          <ElButton :loading="rowsLoading" @click="loadRows">
            {{ $t('page.common.search') }}
          </ElButton>
        </div>
        <div v-if="adding" class="wps-add-row">
          <ElInput
            v-model="addForm.barcode"
            :placeholder="$t('page.inventoryForecast.wpsManualBarcode')"
            style="flex: 1"
          />
          <ElDatePicker
            v-model="addForm.expectedDate"
            type="date"
            value-format="YYYY-MM-DD"
            :placeholder="$t('page.inventoryForecast.wpsManualDate')"
            style="width: 150px"
          />
          <ElInputNumber
            v-model="addForm.qty"
            :min="1"
            :controls="false"
            :placeholder="$t('page.inventoryForecast.wpsManualQty')"
            style="width: 110px"
          />
          <ElButton type="primary" :loading="addSaving" @click="submitAdd">
            {{ $t('page.common.save') }}
          </ElButton>
          <ElButton :disabled="addSaving" @click="adding = false">
            {{ $t('page.common.cancel') }}
          </ElButton>
        </div>
        <ElTable
          :data="rows"
          size="small"
          max-height="320"
          :empty-text="$t('page.inventoryForecast.wpsManualEmpty')"
        >
          <ElTableColumn
            prop="barcode"
            :label="$t('page.inventoryForecast.wpsManualBarcode')"
            min-width="160"
            show-overflow-tooltip
          />
          <ElTableColumn
            prop="expectedDate"
            :label="$t('page.inventoryForecast.wpsManualDate')"
            width="120"
          />
          <ElTableColumn :label="$t('page.inventoryForecast.wpsManualQty')" width="130">
            <template #default="{ row }">
              <ElInputNumber
                v-if="editingKey === rowKey(row)"
                v-model="editQty"
                :min="1"
                :controls="false"
                size="small"
                style="width: 100%"
              />
              <span v-else>{{ row.qty }}</span>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.inventoryForecast.wpsManualActions')" width="120">
            <template #default="{ row }">
              <template v-if="editingKey === rowKey(row)">
                <ElButton link type="primary" :loading="rowSaving" @click="submitEdit(row)">
                  {{ $t('page.common.save') }}
                </ElButton>
                <ElButton link :disabled="rowSaving" @click="cancelEdit">
                  {{ $t('page.common.cancel') }}
                </ElButton>
              </template>
              <template v-else>
                <ElButton link type="primary" @click="startEdit(row)">
                  {{ $t('page.common.edit') }}
                </ElButton>
                <ElButton link type="danger" @click="removeRow(row)">
                  {{ $t('page.common.delete') }}
                </ElButton>
              </template>
            </template>
          </ElTableColumn>
        </ElTable>
      </section>

      <div v-if="status?.lastImportAt" class="wps-muted">
        {{
          $t('page.inventoryForecast.wpsLastImport', {
            time: formatTime(status.lastImportAt),
            count: status.lastImportCount
          })
        }}
      </div>
    </div>

    <template #footer>
      <ElButton @click="emit('update:modelValue', false)">
        {{ $t('page.common.close') }}
      </ElButton>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import { computed, ref } from 'vue'
  import {
    ElAlert,
    ElButton,
    ElCheckbox,
    ElCheckboxGroup,
    ElDatePicker,
    ElDialog,
    ElInput,
    ElInputNumber,
    ElMessage,
    ElMessageBox,
    ElOption,
    ElSelect,
    ElTable,
    ElTableColumn,
    ElTag
  } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import { useUserStore } from '@/store/modules/user'
  import {
    getInTransitRows,
    saveInTransitRow,
    type InTransitRow
  } from '@/api/stockout-forecast'
  import {
    getWpsAuthUrl,
    getWpsDocs,
    importWpsTransit,
    previewWpsDoc,
    saveWpsDoc,
    type WpsDocItem,
    type WpsPreview,
    type WpsStatus
  } from '@/api/wps'

  const props = defineProps<{
    modelValue: boolean
    status: WpsStatus | null
  }>()
  const emit = defineEmits<{
    'update:modelValue': [boolean]
    updated: []
  }>()

  defineOptions({ name: 'InTransitDialog' })

  const { t } = useI18n()
  const userStore = useUserStore()
  const perms = computed(() => userStore.info.permissions || [])
  const canAuth = computed(() => perms.value.includes('inventory:stockout-forecast:wps-auth'))
  const canDoc = computed(() => perms.value.includes('inventory:stockout-forecast:wps-doc'))
  const canImport = computed(() => perms.value.includes('inventory:stockout-forecast:wps-import'))

  const authLoading = ref(false)
  const docSaving = ref(false)
  const docsLoading = ref(false)
  const previewLoading = ref(false)
  const importing = ref(false)

  const docDraft = ref('')
  const docChoice = ref('')
  const docOptions = ref<WpsDocItem[]>([])
  const preview = ref<WpsPreview | null>(null)
  const selectedArrivals = ref<string[]>([])

  const rows = ref<InTransitRow[]>([])
  const rowsLoading = ref(false)
  const rowKeyword = ref('')
  const adding = ref(false)
  const addSaving = ref(false)
  const addForm = ref({ barcode: '', expectedDate: '', qty: 1 })
  const editingKey = ref('')
  const editQty = ref(1)
  const rowSaving = ref(false)

  const rowKey = (row: InTransitRow) => `${row.barcode}|${row.expectedDate}`

  const loadRows = async () => {
    if (!canImport.value) return
    rowsLoading.value = true
    try {
      rows.value = (await getInTransitRows({ keyword: rowKeyword.value.trim() || undefined })) || []
    } catch {
      // 拦截器已提示
    } finally {
      rowsLoading.value = false
    }
  }

  const startAdd = () => {
    adding.value = true
    addForm.value = { barcode: '', expectedDate: '', qty: 1 }
  }

  const submitAdd = async () => {
    const barcode = addForm.value.barcode.trim()
    if (!barcode) {
      ElMessage.warning(t('page.inventoryForecast.wpsManualBarcodeRequired'))
      return
    }
    if (!addForm.value.expectedDate) {
      ElMessage.warning(t('page.inventoryForecast.wpsManualDateRequired'))
      return
    }
    if (!(addForm.value.qty >= 1)) {
      ElMessage.warning(t('page.inventoryForecast.wpsManualQtyRequired'))
      return
    }
    addSaving.value = true
    try {
      await saveInTransitRow({
        barcode,
        expectedDate: addForm.value.expectedDate,
        qty: addForm.value.qty
      })
      ElMessage.success(t('page.inventoryForecast.wpsManualSaved'))
      adding.value = false
      await loadRows()
      emit('updated')
    } catch {
      // 拦截器已提示
    } finally {
      addSaving.value = false
    }
  }

  const startEdit = (row: InTransitRow) => {
    editingKey.value = rowKey(row)
    editQty.value = row.qty
  }

  const cancelEdit = () => {
    editingKey.value = ''
    editQty.value = 1
  }

  const submitEdit = async (row: InTransitRow) => {
    if (!(editQty.value >= 1)) {
      ElMessage.warning(t('page.inventoryForecast.wpsManualQtyRequired'))
      return
    }
    rowSaving.value = true
    try {
      await saveInTransitRow({
        barcode: row.barcode,
        expectedDate: row.expectedDate,
        qty: editQty.value
      })
      ElMessage.success(t('page.inventoryForecast.wpsManualSaved'))
      editingKey.value = ''
      await loadRows()
      emit('updated')
    } catch {
      // 拦截器已提示
    } finally {
      rowSaving.value = false
    }
  }

  const removeRow = async (row: InTransitRow) => {
    try {
      await ElMessageBox.confirm(
        t('page.inventoryForecast.wpsManualDeleteConfirm', {
          barcode: row.barcode,
          date: row.expectedDate
        }),
        t('page.common.delete'),
        { type: 'warning', confirmButtonText: t('page.common.confirm') }
      )
    } catch {
      return
    }
    rowSaving.value = true
    try {
      await saveInTransitRow({
        barcode: row.barcode,
        expectedDate: row.expectedDate,
        qty: 0
      })
      ElMessage.success(t('page.inventoryForecast.wpsManualDeleted'))
      await loadRows()
      emit('updated')
    } catch {
      // 拦截器已提示
    } finally {
      rowSaving.value = false
    }
  }

  const formatTime = (value?: string | null) => (value || '').replace('T', ' ').slice(0, 16)

  const onOpen = async () => {
    docDraft.value = props.status?.docLink || ''
    docChoice.value = ''
    docOptions.value = []
    preview.value = null
    selectedArrivals.value = []
    rows.value = []
    rowKeyword.value = ''
    adding.value = false
    editingKey.value = ''
    await loadRows()
  }

  /** 授权：整页跳转金山授权页，回调后回到断货预估页 */
  const authorize = async () => {
    authLoading.value = true
    try {
      const redirect = `${window.location.origin}${window.location.pathname}`
      const url = await getWpsAuthUrl(redirect)
      window.location.href = url
    } catch {
      // 拦截器已提示
    } finally {
      authLoading.value = false
    }
  }

  const saveDocLink = async () => {
    const link = docDraft.value.trim()
    if (!link) {
      ElMessage.warning(t('page.inventoryForecast.wpsDocLinkRequired'))
      return
    }
    docSaving.value = true
    try {
      await saveWpsDoc({ link })
      ElMessage.success(t('page.inventoryForecast.wpsDocSaved'))
      preview.value = null
      emit('updated')
    } catch {
      // 拦截器已提示
    } finally {
      docSaving.value = false
    }
  }

  const onDocsVisible = async (visible: boolean) => {
    if (!visible || docOptions.value.length || docsLoading.value) return
    docsLoading.value = true
    try {
      docOptions.value = await getWpsDocs()
      if (!docOptions.value.length) {
        ElMessage.info(t('page.inventoryForecast.wpsDocsEmpty'))
      }
    } catch {
      // 拦截器已提示
    } finally {
      docsLoading.value = false
    }
  }

  const useSelectedDoc = async () => {
    if (!docChoice.value) return
    docSaving.value = true
    try {
      await saveWpsDoc({ token: docChoice.value })
      ElMessage.success(t('page.inventoryForecast.wpsDocSaved'))
      preview.value = null
      emit('updated')
    } catch {
      // 拦截器已提示
    } finally {
      docSaving.value = false
    }
  }

  const loadPreview = async () => {
    previewLoading.value = true
    try {
      preview.value = await previewWpsDoc()
      selectedArrivals.value = preview.value.arrivals.map((item) => item.date)
    } catch {
      // 拦截器已提示
    } finally {
      previewLoading.value = false
    }
  }

  const doImport = async (arrivals?: string[]) => {
    importing.value = true
    try {
      const result = await importWpsTransit(arrivals)
      ElMessage.success(
        t('page.inventoryForecast.wpsImported', {
          count: result.barcodeCount,
          qty: result.totalQty
        })
      )
      emit('updated')
      if (preview.value) await loadPreview()
      await loadRows()
    } catch {
      // 拦截器已提示
    } finally {
      importing.value = false
    }
  }

  const importSelected = async () => {
    if (!selectedArrivals.value.length) return
    try {
      await ElMessageBox.confirm(
        t('page.inventoryForecast.wpsImportSelectedConfirm'),
        t('page.inventoryForecast.wpsImport'),
        { type: 'warning', confirmButtonText: t('page.common.confirm') }
      )
    } catch {
      return
    }
    await doImport([...selectedArrivals.value])
  }

  const importAll = async () => {
    try {
      await ElMessageBox.confirm(
        t('page.inventoryForecast.wpsImportAllConfirm'),
        t('page.inventoryForecast.wpsImportAll'),
        { type: 'warning', confirmButtonText: t('page.common.confirm') }
      )
    } catch {
      return
    }
    await doImport()
  }
</script>

<style lang="scss" scoped>
  .wps-dialog {
    display: flex;
    flex-direction: column;
    gap: 18px;
    max-height: 66vh;
    overflow-y: auto;
  }

  .wps-section {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 14px 16px;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: 8px;
  }

  .wps-section__head {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .wps-section__title {
    font-size: 14px;
    font-weight: 600;
  }

  .wps-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
  }

  .wps-input-row {
    display: flex;
    gap: 8px;
    align-items: center;
  }

  .wps-add-row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }

  .wps-muted {
    font-size: 12px;
    color: var(--el-text-color-secondary);
    line-height: 1.6;
  }

  .wps-label {
    font-size: 13px;
    color: var(--el-text-color-regular);
  }

  .wps-doc {
    font-size: 13px;
    max-width: 420px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .wps-arrivals {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;

    :deep(.el-checkbox) {
      margin-right: 0;
    }
  }

  .wps-actions {
    display: flex;
    gap: 8px;
  }

  @media (max-width: 640px) {
    .wps-input-row {
      flex-direction: column;
      align-items: stretch;
    }

    .wps-add-row {
      flex-direction: column;
      align-items: stretch;

      :deep(.el-input-number),
      :deep(.el-date-editor) {
        width: 100% !important;
      }
    }
  }
</style>
