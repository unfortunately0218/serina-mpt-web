<template>
  <ElDialog
    v-model="visible"
    :title="$t('page.replenishOrder.createTitle')"
    class="replenish-create-dialog"
    width="70vw"
    top="5vh"
    destroy-on-close
    @closed="onClosed"
  >
    <ElForm :model="form" label-width="96px" class="create-form">
      <ElRow :gutter="16">
        <ElCol :span="10">
          <ElFormItem :label="$t('page.replenishOrder.titleLabel')">
            <ElInput
              v-model="form.title"
              :placeholder="$t('page.replenishOrder.titlePlaceholder')"
              clearable
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="7">
          <ElFormItem :label="$t('page.replenishOrder.firstApprover')" required>
            <ElSelect
              v-model="form.firstApprover"
              filterable
              clearable
              style="width: 100%"
              :placeholder="$t('page.replenishOrder.approverHint')"
            >
              <ElOption
                v-for="user in approvers"
                :key="user.username"
                :label="`${user.nickname}（${user.username}）`"
                :value="user.username"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="7">
          <ElFormItem :label="$t('page.replenishOrder.finalApprover')" required>
            <ElSelect
              v-model="form.finalApprover"
              filterable
              clearable
              style="width: 100%"
              :placeholder="$t('page.replenishOrder.approverHint')"
            >
              <ElOption
                v-for="user in approvers"
                :key="user.username"
                :label="`${user.nickname}（${user.username}）`"
                :value="user.username"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem :label="$t('page.replenishOrder.remark')">
            <ElInput
              v-model="form.remark"
              type="textarea"
              :rows="2"
              :placeholder="$t('page.replenishOrder.remarkPlaceholder')"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>

    <!-- 添加补货款式：独立弹窗，按款号/货号/条码批量筛选，条码维度勾选 -->
    <div class="pick-bar">
      <ElButton type="primary" plain @click="openPicker">
        {{ $t('page.replenishOrder.pickOpen') }}
      </ElButton>
      <span class="pick-hint">{{ $t('page.replenishOrder.pickHint') }}</span>
    </div>

    <!-- 已选款式：逐款逐条码填数量 -->
    <div v-loading="presetLoading" class="section">
      <div class="section-title">
        {{ $t('page.replenishOrder.pickedTitle') }}
        <span class="picked-count">{{
          $t('page.replenishOrder.pickedCount', { n: groups.length })
        }}</span>
      </div>
      <ElEmpty v-if="!groups.length" :description="$t('page.replenishOrder.pickedEmpty')" />
      <ElAlert
        v-if="hiddenBarcodeCount"
        type="info"
        :closable="false"
        class="hidden-hint"
        :title="$t('page.replenishOrder.presetHidden', { n: hiddenBarcodeCount })"
      />
      <div v-for="group in groups" :key="group.msn" class="group">
        <div class="group-head">
          <div class="group-title">
            <strong>{{ group.msn }}</strong>
            <span class="group-name">{{ group.productName || '-' }}</span>
            <ElTag size="small" type="info" effect="plain">
              {{ $t('page.replenishOrder.groupTotal', { qty: groupTotal(group) }) }}
            </ElTag>
            <ElTag v-if="group.replenishMoq > 0" size="small" effect="plain">
              {{ $t('page.replenishOrder.moqLabel', { moq: group.replenishMoq }) }}
            </ElTag>
          </div>
          <div class="group-ops">
            <ElInput
              v-model="group.remark"
              size="small"
              :placeholder="$t('page.replenishOrder.groupRemarkPlaceholder')"
              style="width: 220px"
              clearable
            />
            <ElButton link type="danger" @click="removeGroup(group.msn)">
              {{ $t('page.replenishOrder.removeGroup') }}
            </ElButton>
          </div>
        </div>
        <ElAlert
          v-if="group.warnings.length"
          type="warning"
          :closable="false"
          class="group-warn"
          :title="group.warnings.join('；')"
        />
        <div class="barcode-table-wrap">
          <table class="barcode-table">
            <thead>
              <tr>
                <th>{{ $t('page.replenishOrder.colSize') }}</th>
                <th>{{ $t('page.replenishOrder.colColor') }}</th>
                <th>{{ $t('page.replenishOrder.colBarcode') }}</th>
                <th class="num">{{ $t('page.replenishOrder.colMain') }}</th>
                <th class="num">{{ $t('page.replenishOrder.colPurchase') }}</th>
                <th class="num">{{ $t('page.replenishOrder.colTmall') }}</th>
                <th class="num">{{ $t('page.replenishOrder.colCloud') }}</th>
                <th class="num">{{ $t('page.replenishOrder.colTotal') }}</th>
                <th class="num">{{ $t('page.replenishOrder.colInTransit') }}</th>
                <th class="num">{{ $t('page.replenishOrder.colDaily') }}</th>
                <th class="num">{{ $t('page.replenishOrder.colSuggest') }}</th>
                <th class="num qty-col">{{ $t('page.replenishOrder.colQty') }}</th>
                <th>{{ $t('page.replenishOrder.colRemark') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="bc in group.barcodes" :key="bc.barcode">
                <td>{{ bc.size || '-' }}</td>
                <td>{{ bc.color || '-' }}</td>
                <td class="mono">{{ bc.barcode }}</td>
                <td class="num">{{ bc.mainStock ?? 0 }}</td>
                <td class="num">{{ bc.purchaseStock ?? 0 }}</td>
                <td class="num">{{ bc.tmallStock ?? 0 }}</td>
                <td class="num">{{ bc.cloudStock ?? 0 }}</td>
                <td class="num strong">{{ bc.totalStock ?? 0 }}</td>
                <td class="num">{{ bc.inTransitQty || 0 }}</td>
                <td class="num">{{ fmt(bc.dailySales) }}</td>
                <td class="num muted">{{ bc.suggestQty || 0 }}</td>
                <td class="num qty-col">
                  <ElInputNumber
                    v-model="group.qtyMap[bc.barcode]"
                    :min="0"
                    :max="99999"
                    :precision="0"
                    size="small"
                    controls-position="right"
                    style="width: 100px"
                    @change="validateGroup(group)"
                  />
                </td>
                <td>
                  <ElInput
                    v-model="group.remarkMap[bc.barcode]"
                    size="small"
                    :placeholder="$t('page.replenishOrder.colRemark')"
                    clearable
                  />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <ReplenishPickerDialog
      v-model:visible="pickerVisible"
      :preset-msns="pickerPresetMsns"
      @confirm="onPicked"
    />

    <template #footer>
      <ElButton @click="visible = false">{{ $t('page.common.cancel') }}</ElButton>
      <ElButton type="primary" :loading="saving" @click="submit">
        {{ $t('page.common.confirm') }}
      </ElButton>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import { computed, reactive, ref, watch } from 'vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import {
    createReplenishOrder,
    getReplenishApproverConfig,
    getReplenishApprovers,
    pickerReplenishBarcodes,
    type ReplenishApproverOption
  } from '@/api/replenish'
  import type { InventoryBarcodeRow } from '@/api/inventory-query'
  import ReplenishPickerDialog from './picker-dialog.vue'

  interface Props {
    visible: boolean
    /** 从断货预估带入的货号 */
    presetMsns?: string[]
    /** 带入货号所属分仓：主仓 / 主仓（线下款），为空时两个仓都查 */
    presetWarehouses?: string[]
    /** 带入款式时使用的销量窗口（天），与断货预估页保持一致 */
    presetWindowDays?: number
  }

  interface PickedGroup {
    msn: string
    productName: string
    replenishMoq: number
    leadTimeDays: number
    barcodes: InventoryBarcodeRow[]
    qtyMap: Record<string, number>
    remarkMap: Record<string, string>
    remark: string
    warnings: string[]
  }

  const props = withDefaults(defineProps<Props>(), {
    presetMsns: () => [],
    presetWarehouses: () => [],
    presetWindowDays: 7
  })
  const emit = defineEmits<{
    (e: 'update:visible', value: boolean): void
    (e: 'created', id: number): void
  }>()

  const { t } = useI18n()

  const visible = computed({
    get: () => props.visible,
    set: (value: boolean) => emit('update:visible', value)
  })

  const saving = ref(false)
  const approvers = ref<ReplenishApproverOption[]>([])
  const form = reactive({
    title: '',
    firstApprover: '',
    finalApprover: '',
    remark: ''
  })

  const groups = ref<PickedGroup[]>([])
  const pickerVisible = ref(false)
  const pickerPresetMsns = ref<string[]>([])
  const presetLoading = ref(false)
  /** 预置时因没有颜色和尺码而被隐藏的条码数量 */
  const hiddenBarcodeCount = ref(0)

  const fmt = (v?: number | string | null) => {
    const n = Number(v)
    if (!Number.isFinite(n)) return '0'
    return n
      .toFixed(2)
      .replace(/(\.\d*?)0+$/, '$1')
      .replace(/\.$/, '')
  }

  const loadApprovers = async () => {
    try {
      approvers.value = (await getReplenishApprovers()) || []
      if (!form.firstApprover || !form.finalApprover) {
        const config = await getReplenishApproverConfig()
        form.firstApprover = form.firstApprover || config?.firstApprover || ''
        form.finalApprover = form.finalApprover || config?.finalApprover || ''
      }
    } catch {
      approvers.value = []
    }
  }

  const openPicker = () => {
    pickerPresetMsns.value = []
    pickerVisible.value = true
  }

  /**
   * 从断货预估带入的款式：直接拉取这些货号的条码明细并入待补货列表，
   * 不再弹「添加补货款式」二次选款。
   * 按勾选行所属分仓查询（缺省两个主仓系都查），条码去重；分页上限 100，循环取完整。
   */
  const loadPresetBarcodes = async () => {
    const msns = [...new Set(props.presetMsns.filter(Boolean))]
    if (!msns.length) return

    presetLoading.value = true
    try {
      const allowed = ['主仓', '主仓（线下款）']
      const picked = props.presetWarehouses.filter((w) => allowed.includes(w))
      const scopes = picked.length ? [...new Set(picked)] : allowed
      const rowMap = new Map<string, InventoryBarcodeRow>()
      for (const warehouse of scopes) {
        for (let pageNum = 1; pageNum <= 20; pageNum += 1) {
          const page = await pickerReplenishBarcodes({
            pageNum,
            pageSize: 100,
            windowDays: props.presetWindowDays || 7,
            warehouse,
            msn: msns,
            sortBy: 'barcode',
            sortOrder: 'asc'
          })
          const records = page.records || []
          records.forEach((row) => {
            if (row.barcode && !rowMap.has(row.barcode)) rowMap.set(row.barcode, row)
          })
          if (!records.length || pageNum * 100 >= (page.total || 0)) break
        }
      }
      const rows = [...rowMap.values()]
      // 没有颜色也没有尺码的条码（商品级伪条码 / 无档案条码）不展示，避免无法区分规格的行进补货单
      const visible = rows.filter((row) => (row.color || '').trim() || (row.size || '').trim())
      hiddenBarcodeCount.value = rows.length - visible.length
      onPicked(visible, true)
      if (!visible.length) ElMessage.warning(t('page.replenishOrder.presetEmpty'))
    } catch {
      // 拦截器已提示
    } finally {
      presetLoading.value = false
      groups.value.forEach(validateGroup)
    }
  }

  /**
   * 挑选弹窗确认 / 预置款式：按货号分组并入待补货列表，同一条码不重复添加。
   * prefill = true 时补货数量默认填建议数量（断货预估建单口径），手动添加的款式仍从 0 开始。
   */
  const onPicked = (rows: InventoryBarcodeRow[], prefill = false) => {
    rows.forEach((row) => {
      if (!row.msn || !row.barcode) return
      let group = groups.value.find((g) => g.msn === row.msn)
      if (!group) {
        group = {
          msn: row.msn,
          productName: row.productName || '',
          replenishMoq: row.replenishMoq || 0,
          leadTimeDays: row.leadTimeDays || 10,
          barcodes: [],
          qtyMap: {},
          remarkMap: {},
          remark: '',
          warnings: []
        }
        groups.value.push(group)
      }
      if (!group.barcodes.some((bc) => bc.barcode === row.barcode)) {
        group.barcodes.push(row)
        group.qtyMap[row.barcode] = prefill ? Math.max(0, Number(row.suggestQty) || 0) : 0
      }
    })
  }

  const groupTotal = (group: PickedGroup) =>
    group.barcodes.reduce((sum, bc) => sum + (group.qtyMap[bc.barcode] || 0), 0)

  /** 单款号单色低于起订量提示（颜色为空时按整款汇总） */
  const validateGroup = (group: PickedGroup) => {
    const moq = group.replenishMoq
    if (moq <= 0) {
      group.warnings = []
      return
    }
    const byColor = new Map<string, number>()
    group.barcodes.forEach((bc) => {
      const key = (bc.color || '').trim() || t('page.replenishOrder.colorUnset')
      byColor.set(key, (byColor.get(key) || 0) + (group.qtyMap[bc.barcode] || 0))
    })
    const low = [...byColor.entries()]
      .filter(([, qty]) => qty > 0 && qty < moq)
      .map(([color, qty]) => t('page.replenishOrder.moqWarn', { color, qty, moq }))
    group.warnings = low
  }

  const removeGroup = (msn: string) => {
    groups.value = groups.value.filter((g) => g.msn !== msn)
  }

  const buildItems = () =>
    groups.value.flatMap((group) =>
      group.barcodes
        .map((bc) => ({
          msn: group.msn,
          barcode: bc.barcode,
          color: bc.color || '',
          size: bc.size || '',
          qty: group.qtyMap[bc.barcode] || 0,
          remark: (group.remarkMap[bc.barcode] || '').trim() || group.remark.trim(),
          costPrice: null,
          leadTimeDays: group.leadTimeDays
        }))
        .filter((item) => item.qty > 0)
    )

  const submit = async () => {
    if (!form.firstApprover || !form.finalApprover) {
      ElMessage.warning(t('page.replenishOrder.approverRequired'))
      return
    }
    const items = buildItems()
    if (!items.length) {
      ElMessage.warning(t('page.replenishOrder.noQty'))
      return
    }
    groups.value.forEach(validateGroup)
    const lowGroups = groups.value.filter((group) => group.warnings.length)
    if (lowGroups.length) {
      try {
        await ElMessageBox.confirm(
          t('page.replenishOrder.moqConfirm', { count: lowGroups.length }),
          t('page.replenishOrder.moqTitle'),
          {
            type: 'warning',
            confirmButtonText: t('page.common.confirm'),
            cancelButtonText: t('page.common.cancel')
          }
        )
      } catch {
        return
      }
    }

    saving.value = true
    try {
      const id = await createReplenishOrder({
        title: form.title.trim() || undefined,
        firstApprover: form.firstApprover,
        finalApprover: form.finalApprover,
        remark: form.remark.trim(),
        items
      })
      ElMessage.success(t('page.replenishOrder.createSuccess'))
      emit('created', Number(id))
      visible.value = false
    } finally {
      saving.value = false
    }
  }

  const reset = () => {
    form.title = ''
    form.remark = ''
    form.firstApprover = ''
    form.finalApprover = ''
    groups.value = []
    hiddenBarcodeCount.value = 0
    pickerVisible.value = false
    pickerPresetMsns.value = []
    presetLoading.value = false
    loadApprovers()
  }

  const onClosed = () => reset()

  watch(
    () => props.visible,
    async (show) => {
      if (!show) return
      reset()
      // 从断货预估带入的款式直接生成条码明细，手动添加才走挑选弹窗
      if (props.presetMsns.length) await loadPresetBarcodes()
    }
  )
</script>

<style lang="scss" scoped>
  .create-form {
    margin-bottom: 8px;
  }

  .section {
    margin-top: 8px;

    .section-title {
      margin-bottom: 8px;
      font-weight: 600;
      color: var(--el-text-color-primary);

      .picked-count {
        margin-left: 8px;
        font-weight: 400;
        color: var(--el-text-color-secondary);
      }
    }
  }

  .pick-bar {
    display: flex;
    gap: 10px;
    align-items: center;
    margin-bottom: 8px;
  }

  .hidden-hint {
    margin-bottom: 8px;
  }

  .pick-hint {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .pick-pager {
    justify-content: flex-end;
    margin-top: 8px;
  }

  .group {
    margin-bottom: 14px;
    padding: 10px;
    border: 1px solid var(--el-border-color-light);
    border-radius: 6px;

    .group-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 8px;
    }

    .group-title {
      display: flex;
      align-items: center;
      gap: 8px;

      .group-name {
        max-width: 320px;
        overflow: hidden;
        color: var(--el-text-color-regular);
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    }

    .group-ops {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .group-warn {
      margin-bottom: 8px;
    }
  }

  .barcode-table-wrap {
    width: 100%;
    overflow-x: auto;
  }

  .barcode-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12px;

    th,
    td {
      padding: 4px 8px;
      border-bottom: 1px solid var(--el-border-color-lighter);
      text-align: left;
    }

    th {
      font-weight: 500;
      color: var(--el-text-color-secondary);
      background: var(--el-fill-color-lighter);
    }

    .num {
      text-align: right;
    }

    .qty-col {
      width: 120px;
    }

    .mono {
      font-family: var(--el-font-family-mono, monospace);
      color: var(--el-text-color-regular);
    }

    .muted {
      color: var(--el-text-color-placeholder);
    }

    .strong {
      font-weight: 600;
    }
  }
</style>

<style lang="scss">
  /* 弹窗外壳：最高 80vh，标题与底部按钮固定，仅内容区滚动（非 scoped，命中 ElDialog 内部节点） */
  .replenish-create-dialog {
    display: flex !important;
    flex-direction: column;
    max-height: 80vh;
    margin-bottom: 0;
    overflow: hidden;

    .el-dialog__header {
      flex: 0 0 auto;
    }

    .el-dialog__body {
      flex: 1 1 auto;
      min-height: 0;
      padding: 4px 16px 8px;
      overflow-y: auto;
    }

    .el-dialog__footer {
      flex: 0 0 auto;
      padding-top: 12px;
      border-top: 1px solid var(--el-border-color-lighter);
    }
  }
</style>
