<!-- 单个货号的补货在途维护：按条码 + 回货日期增删改，保存后列表在途合计即时刷新 -->
<template>
  <ElDialog
    :model-value="modelValue"
    :title="title"
    width="680px"
    align-center
    append-to-body
    destroy-on-close
    @update:model-value="emit('update:modelValue', $event)"
    @open="onOpen"
  >
    <div class="msn-transit">
      <div class="msn-transit__tip">{{ $t('page.inventoryForecast.msnTransitTip') }}</div>

      <div class="msn-transit__add">
        <ElSelect
          v-model="addForm.barcode"
          filterable
          allow-create
          default-first-option
          class="msn-transit__barcode"
          :placeholder="$t('page.inventoryForecast.wpsManualBarcode')"
        >
          <ElOption
            v-for="bc in barcodeOptions"
            :key="bc.barcode"
            :label="bc.size ? `${bc.size} · ${bc.barcode}` : bc.barcode"
            :value="bc.barcode"
          />
        </ElSelect>
        <ElDatePicker
          v-model="addForm.expectedDate"
          type="date"
          value-format="YYYY-MM-DD"
          :clearable="false"
          :disabled-date="isPastDate"
          :placeholder="$t('page.inventoryForecast.wpsManualDate')"
          class="msn-transit__date"
        />
        <ElInputNumber
          v-model="addForm.qty"
          :min="1"
          :controls="false"
          :placeholder="$t('page.inventoryForecast.wpsManualQty')"
          class="msn-transit__qty"
        />
        <ElButton type="primary" :loading="addSaving" :disabled="!canAdd" @click="submitAdd">
          {{ $t('page.common.save') }}
        </ElButton>
      </div>

      <ElTable
        v-loading="rowsLoading"
        :data="rows"
        size="small"
        max-height="360"
        :empty-text="emptyText"
      >
        <ElTableColumn
          prop="barcode"
          :label="$t('page.inventoryForecast.wpsManualBarcode')"
          min-width="180"
          show-overflow-tooltip
        />
        <ElTableColumn :label="$t('page.inventoryForecast.size')" width="80" align="center">
          <template #default="{ row: item }">{{ sizeOf(item.barcode) || '-' }}</template>
        </ElTableColumn>
        <ElTableColumn
          prop="expectedDate"
          :label="$t('page.inventoryForecast.wpsManualDate')"
          width="120"
        />
        <ElTableColumn :label="$t('page.inventoryForecast.wpsManualQty')" width="120">
          <template #default="{ row: item }">
            <ElInputNumber
              v-if="editingKey === rowKey(item)"
              v-model="editQty"
              :min="1"
              :controls="false"
              size="small"
              class="msn-transit__edit-input"
            />
            <strong v-else>{{ item.qty }}</strong>
          </template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.inventoryForecast.wpsManualActions')" width="120">
          <template #default="{ row: item }">
            <template v-if="editingKey === rowKey(item)">
              <ElButton link type="primary" :loading="rowSaving" @click="submitEdit(item)">
                {{ $t('page.common.save') }}
              </ElButton>
              <ElButton link :disabled="rowSaving" @click="cancelEdit">
                {{ $t('page.common.cancel') }}
              </ElButton>
            </template>
            <template v-else>
              <ElButton link type="primary" @click="startEdit(item)">
                {{ $t('page.common.edit') }}
              </ElButton>
              <ElButton link type="danger" @click="removeRow(item)">
                {{ $t('page.common.delete') }}
              </ElButton>
            </template>
          </template>
        </ElTableColumn>
      </ElTable>
    </div>

    <template #footer>
      <span class="msn-transit__total">
        {{ $t('page.inventoryForecast.msnTransitTotal', { qty: totalQty }) }}
      </span>
      <ElButton @click="emit('update:modelValue', false)">
        {{ $t('page.common.close') }}
      </ElButton>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import { computed, ref } from 'vue'
  import {
    ElButton,
    ElDatePicker,
    ElDialog,
    ElInputNumber,
    ElMessage,
    ElMessageBox,
    ElOption,
    ElSelect,
    ElTable,
    ElTableColumn
  } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import {
    getInTransitRows,
    getStockoutBarcodes,
    saveInTransitRow,
    type InTransitRow,
    type StockoutBarcodeRow,
    type StockoutMsnRow
  } from '@/api/stockout-forecast'

  const props = defineProps<{
    modelValue: boolean
    row: StockoutMsnRow | null
    windowDays: number
    warehouse?: string
    /** 未配置 WPS AppID 时不出现金山文档字样 */
    wpsConfigured?: boolean
  }>()
  const emit = defineEmits<{
    'update:modelValue': [boolean]
    updated: []
  }>()

  defineOptions({ name: 'InTransitMsnDialog' })

  const { t } = useI18n()

  const rows = ref<InTransitRow[]>([])
  const rowsLoading = ref(false)
  const barcodes = ref<StockoutBarcodeRow[]>([])
  const addForm = ref({ barcode: '', expectedDate: '', qty: 1 })
  const addSaving = ref(false)
  const editingKey = ref('')
  const editQty = ref(1)
  const rowSaving = ref(false)

  const title = computed(() =>
    props.row
      ? t('page.inventoryForecast.msnTransitTitle', { msn: props.row.msn })
      : t('page.inventoryForecast.msnTransitTitle', { msn: '' })
  )
  const barcodeOptions = computed(() =>
    barcodes.value.filter((bc) => bc.barcode).map((bc) => ({ barcode: bc.barcode, size: bc.size }))
  )
  const totalQty = computed(() => rows.value.reduce((sum, item) => sum + item.qty, 0))
  const emptyText = computed(() =>
    props.wpsConfigured
      ? t('page.inventoryForecast.wpsManualEmpty')
      : t('page.inventoryForecast.msnTransitEmptyManual')
  )
  const canAdd = computed(
    () => !!addForm.value.barcode.trim() && !!addForm.value.expectedDate && addForm.value.qty >= 1
  )

  const sizeOf = (barcode: string) =>
    barcodes.value.find((bc) => bc.barcode === barcode)?.size || ''

  const isPastDate = (date: Date) => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return date.getTime() < today.getTime()
  }

  const rowKey = (item: InTransitRow) => `${item.barcode}|${item.expectedDate}`

  const loadRows = async () => {
    const msn = props.row?.msn
    if (!msn) return
    rowsLoading.value = true
    try {
      rows.value = (await getInTransitRows({ msn })) || []
    } catch {
      // 拦截器已提示
    } finally {
      rowsLoading.value = false
    }
  }

  /** 条码下拉取自该货号的条码明细，展示尺码便于选择；拉取失败仍可手输条码 */
  const loadBarcodes = async () => {
    const msn = props.row?.msn
    if (!msn) return
    try {
      const view = await getStockoutBarcodes({
        msn,
        windowDays: props.windowDays,
        warehouse: props.warehouse
      })
      barcodes.value = view?.barcodes || []
    } catch {
      barcodes.value = []
    }
  }

  const onOpen = async () => {
    rows.value = []
    barcodes.value = []
    editingKey.value = ''
    addForm.value = { barcode: '', expectedDate: '', qty: 1 }
    await Promise.all([loadRows(), loadBarcodes()])
  }

  const startEdit = (item: InTransitRow) => {
    editingKey.value = rowKey(item)
    editQty.value = item.qty
  }

  const cancelEdit = () => {
    editingKey.value = ''
    editQty.value = 1
  }

  const submitAdd = async () => {
    if (!addForm.value.barcode.trim()) {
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
        barcode: addForm.value.barcode.trim(),
        expectedDate: addForm.value.expectedDate,
        qty: addForm.value.qty
      })
      ElMessage.success(t('page.inventoryForecast.wpsManualSaved'))
      addForm.value = { barcode: '', expectedDate: '', qty: 1 }
      await loadRows()
      emit('updated')
    } catch {
      // 拦截器已提示
    } finally {
      addSaving.value = false
    }
  }

  const submitEdit = async (item: InTransitRow) => {
    if (!(editQty.value >= 1)) {
      ElMessage.warning(t('page.inventoryForecast.wpsManualQtyRequired'))
      return
    }
    rowSaving.value = true
    try {
      await saveInTransitRow({
        barcode: item.barcode,
        expectedDate: item.expectedDate,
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

  const removeRow = async (item: InTransitRow) => {
    try {
      await ElMessageBox.confirm(
        t('page.inventoryForecast.wpsManualDeleteConfirm', {
          barcode: item.barcode,
          date: item.expectedDate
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
        barcode: item.barcode,
        expectedDate: item.expectedDate,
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
</script>

<style lang="scss" scoped>
  .msn-transit {
    &__tip {
      margin-bottom: 10px;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    &__add {
      display: flex;
      gap: 8px;
      margin-bottom: 12px;
    }

    &__barcode {
      flex: 1;
      min-width: 0;
    }

    &__date {
      width: 150px;
    }

    &__qty {
      width: 100px;
    }

    &__edit-input {
      width: 100%;
    }

    &__total {
      margin-right: auto;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }
  }

  :deep(.el-dialog__footer) {
    display: flex;
    align-items: center;
  }
</style>
