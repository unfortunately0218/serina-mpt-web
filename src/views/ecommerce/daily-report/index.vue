<!-- 电商数据：日报表 -->
<template>
  <div class="ecommerce-daily-report">
    <ElCard class="head-card" shadow="never">
      <div class="report-head">
        <div class="head-left">
          <span class="head-label">{{ $t('page.ecommerceDailyReport.reportDate') }}</span>
          <ElDatePicker
            v-model="reportDate"
            type="date"
            value-format="YYYY-MM-DD"
            :clearable="false"
            style="width: 150px"
            @change="loadReport"
          />
          <ElButton :loading="loading" @click="loadReport">
            {{ $t('page.ecommerceCommon.search') }}
          </ElButton>
          <ElDivider direction="vertical" />
          <ElButton v-if="canExport" :disabled="!report" @click="copyAsImage">
            {{ $t('page.ecommerceDailyReport.copyImage') }}
          </ElButton>
          <ElButton v-if="canExport" :disabled="!report" @click="downloadImage">
            {{ $t('page.ecommerceDailyReport.downloadImage') }}
          </ElButton>
          <ElButton v-if="canExport" :disabled="!report" @click="exportExcel">
            {{ $t('page.ecommerceDailyReport.exportExcel') }}
          </ElButton>
        </div>
      </div>
    </ElCard>

    <ElCard class="report-card" shadow="never">
      <div class="report-wrap">
        <div class="report-banner-viewport">
          <div ref="bannerRef" class="report-banner">
            <div class="banner-cell banner-label">
              {{ $t('page.ecommerceDailyReport.reportDate') }}
            </div>
            <div class="banner-cell banner-date">{{ formatDateCn(report?.reportDate) }}</div>
            <div class="banner-cell banner-month-end">
              {{ $t('page.ecommerceDailyReport.monthEnd') }}：{{ formatDateCn(report?.monthEnd) }}
            </div>
            <div class="banner-cell banner-month-label">
              {{ $t('page.ecommerceDailyReport.monthProgress') }}
            </div>
            <div class="banner-cell banner-month-value">
              {{ formatProgress(report?.monthProgress) }}
            </div>
            <div class="banner-cell banner-year-label">
              {{ $t('page.ecommerceDailyReport.yearProgress') }}
            </div>
            <div class="banner-cell banner-year-value">
              {{ formatProgress(report?.yearProgress) }}
            </div>
          </div>
        </div>
        <div ref="tableWrapRef">
          <ElTable
            ref="tableRef"
            v-loading="loading"
            :data="displayRows"
            :fit="false"
            border
            :span-method="spanMethod"
            :cell-style="cellStyle"
            :header-cell-style="cellStyle"
            :max-height="maxHeight"
            class="report-table"
            @cell-click="onCellClick"
          >
            <ElTableColumn
              prop="groupName"
              :label="$t('page.ecommerceDailyReport.channelGroup')"
              width="110"
              align="center"
            />
            <ElTableColumn
              :label="$t('page.ecommerceDailyReport.channel')"
              width="110"
              align="center"
            >
              <template #default="{ row }">{{ row.shopCode }}</template>
            </ElTableColumn>
            <ElTableColumn
              prop="daySales"
              :label="$t('page.ecommerceDailyReport.daySales')"
              width="110"
              align="center"
            >
              <template #default="{ row }">
                <span :class="{ 'cell-edit': row.editable }">
                  {{ formatMoney(row.daySales) }}
                </span>
              </template>
            </ElTableColumn>
            <ElTableColumn
              :label="$t('page.ecommerceDailyReport.dayGroupSales')"
              width="110"
              align="center"
            >
              <template #default="{ row }">{{ formatMoney(row.groupDay) }}</template>
            </ElTableColumn>
            <ElTableColumn
              :label="$t('page.ecommerceDailyReport.monthSales')"
              width="110"
              align="center"
            >
              <template #default="{ row }">{{ formatMoney(row.monthSales) }}</template>
            </ElTableColumn>
            <ElTableColumn
              :label="$t('page.ecommerceDailyReport.monthGroupSales')"
              width="110"
              align="center"
            >
              <template #default="{ row }">{{ formatMoney(row.groupMonth) }}</template>
            </ElTableColumn>
            <ElTableColumn
              prop="monthTarget"
              :label="$t('page.ecommerceDailyReport.monthTarget')"
              width="110"
              align="center"
            >
              <template #default="{ row }">
                <span class="cell-edit">
                  {{ formatMoney(row.monthTarget) }}
                </span>
              </template>
            </ElTableColumn>
            <ElTableColumn
              :label="$t('page.ecommerceDailyReport.monthRate')"
              width="110"
              align="center"
            >
              <template #default="{ row }">{{ formatRate(row.monthRate) }}</template>
            </ElTableColumn>
            <ElTableColumn prop="yearTarget" :label="yearTargetLabel" width="110" align="center">
              <template #default="{ row }">
                <span class="cell-edit">
                  {{ formatMoney(row.yearTarget) }}
                </span>
              </template>
            </ElTableColumn>
            <ElTableColumn
              :label="$t('page.ecommerceDailyReport.yearRate')"
              width="110"
              align="center"
            >
              <template #default="{ row }">{{ formatRate(row.yearRate) }}</template>
            </ElTableColumn>
            <ElTableColumn
              prop="lastWeekSales"
              :label="$t('page.ecommerceDailyReport.lastWeekSales')"
              width="110"
              align="center"
            >
              <template #default="{ row }">
                <span :class="{ 'cell-edit': row.editable }">
                  {{ formatMoney(row.lastWeekSales) }}
                </span>
              </template>
            </ElTableColumn>
            <ElTableColumn
              :label="$t('page.ecommerceDailyReport.lastWeekRate')"
              width="110"
              align="center"
            >
              <template #default="{ row }">{{ formatRate(row.lastWeekRate) }}</template>
            </ElTableColumn>
            <ElTableColumn
              prop="lastYearSales"
              :label="$t('page.ecommerceDailyReport.lastYearSales')"
              width="110"
              align="center"
            >
              <template #default="{ row }">
                <span :class="{ 'cell-edit': row.editable }">
                  {{ formatMoney(row.lastYearSales) }}
                </span>
              </template>
            </ElTableColumn>
            <ElTableColumn
              :label="$t('page.ecommerceDailyReport.lastYearRate')"
              width="110"
              align="center"
            >
              <template #default="{ row }">{{ formatRate(row.lastYearRate) }}</template>
            </ElTableColumn>
            <template #empty>
              <ElEmpty :description="$t('page.ecommerceDailyReport.empty')" />
            </template>
          </ElTable>
        </div>
      </div>
    </ElCard>

    <ElDialog
      v-model="dailyDialog.visible"
      :title="`${dailyDialog.columnLabel} · ${dailyDialog.shopCode} ${dailyDialog.statDate}`"
      width="420px"
      destroy-on-close
    >
      <div class="edit-row">
        <span class="edit-label">{{ $t('page.ecommerceDailyReport.dailySalesAmount') }}</span>
        <ElInputNumber
          v-model="dailyDialog.amount"
          :min="0"
          :precision="2"
          :controls="false"
          placeholder="0.00"
          style="width: 100%"
        />
      </div>
      <template #footer>
        <ElButton @click="dailyDialog.visible = false">{{ $t('common.cancel') }}</ElButton>
        <ElButton type="primary" :loading="dailyDialog.saving" @click="saveDaily">
          {{ $t('page.common.save') }}
        </ElButton>
      </template>
    </ElDialog>

    <ElDialog
      v-model="targetDialog.visible"
      :title="`${$t('page.ecommerceDailyReport.editTargetTitle')} · ${targetDialog.shopCode} ${targetDialog.month}`"
      width="420px"
      destroy-on-close
    >
      <div class="edit-row">
        <span class="edit-label">{{ $t('page.ecommerceDailyReport.monthTargetAmount') }}</span>
        <ElInputNumber
          v-model="targetDialog.amount"
          :min="0"
          :precision="2"
          :controls="false"
          placeholder="0.00"
          style="width: 100%"
        />
      </div>
      <template #footer>
        <ElButton @click="targetDialog.visible = false">{{ $t('common.cancel') }}</ElButton>
        <ElButton type="primary" :loading="targetDialog.saving" @click="saveTarget">
          {{ $t('page.common.save') }}
        </ElButton>
      </template>
    </ElDialog>

    <ElDialog
      v-model="yearTargetDialog.visible"
      :title="`${$t('page.ecommerceDailyReport.editYearTargetTitle')} · ${yearTargetDialog.shopCode} ${yearTargetDialog.year}`"
      width="420px"
      destroy-on-close
    >
      <div class="edit-row">
        <span class="edit-label">{{ $t('page.ecommerceDailyReport.yearTargetAmount') }}</span>
        <ElInputNumber
          v-model="yearTargetDialog.amount"
          :min="0"
          :precision="2"
          :controls="false"
          placeholder="0.00"
          style="width: 100%"
        />
      </div>
      <template #footer>
        <ElButton @click="yearTargetDialog.visible = false">{{ $t('common.cancel') }}</ElButton>
        <ElButton type="primary" :loading="yearTargetDialog.saving" @click="saveYearTarget">
          {{ $t('page.common.save') }}
        </ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import {
    ElButton,
    ElCard,
    ElDatePicker,
    ElDialog,
    ElDivider,
    ElEmpty,
    ElInputNumber,
    ElMessage,
    ElTable,
    ElTableColumn
  } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import {
    fetchDailyReport,
    quickSaveDailyReport,
    quickSaveShopTarget,
    saveShopYearTargets,
    type DailyReportResponse,
    type DailyReportShop,
    type DailyReportTotal
  } from '@/api/ecommerce'
  import { usePermission } from '@/hooks/core/usePermission'
  import { useTableAutoHeight } from '@/hooks/core/useTableAutoHeight'
  import { renderDailyReportImage } from './report-image'

  defineOptions({ name: 'EcommerceDailyReport' })

  interface ReportRow {
    rowType: 'shop' | 'total'
    reportDate: string
    groupName: string
    groupKey: string
    shopKey: string
    platform: string
    shopName: string
    shopCode: string
    editable: boolean
    daySales: number
    groupDay: number | null
    monthSales: number
    groupMonth: number | null
    monthTarget: number | null
    monthRate: number | null
    yearTarget: number | null
    yearRate: number | null
    lastWeekSales: number
    lastWeekRate: number | null
    lastYearSales: number
    lastYearRate: number | null
    groupFirst: boolean
    groupSize: number
  }

  /** 日销汇总、月销汇总、上周同日销售环比、去年同日销售环比 */
  const YELLOW_COLUMNS = new Set([3, 5, 11, 13])

  const { t } = useI18n()
  const { hasPermission } = usePermission()
  const canEdit = computed(() => hasPermission('ecommerce:daily-report:edit'))
  const canExport = computed(() => hasPermission('ecommerce:daily-report:export'))

  const yesterdayStr = () => {
    const d = new Date()
    d.setDate(d.getDate() - 1)
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  }

  const reportDate = ref(yesterdayStr())
  const loading = ref(false)
  const report = ref<DailyReportResponse | null>(null)
  const tableWrapRef = ref<HTMLElement>()
  const bannerRef = ref<HTMLElement>()
  const tableRef = ref<{ $el?: HTMLElement }>()
  const { maxHeight } = useTableAutoHeight(tableWrapRef)

  const lastWeekDate = computed(() => report.value?.lastWeekDate || '')
  const lastYearDate = computed(() => report.value?.lastYearDate || '')

  const dailyDialog = reactive({
    visible: false,
    saving: false,
    shopKey: '',
    shopCode: '',
    statDate: '',
    columnLabel: '',
    amount: null as number | null
  })

  const targetDialog = reactive({
    visible: false,
    saving: false,
    shopKey: '',
    shopCode: '',
    month: '',
    amount: null as number | null
  })

  const yearTargetDialog = reactive({
    visible: false,
    saving: false,
    shopKey: '',
    shopCode: '',
    year: '',
    amount: null as number | null
  })

  const yearTargetLabel = computed(() => {
    const year = (report.value?.reportDate || reportDate.value || '').slice(0, 4)
    return t('page.ecommerceDailyReport.yearTargetColumn', { year: year.slice(2) })
  })

  const toRow = (
    shop: DailyReportShop,
    groupName: string,
    groupKey: string,
    first: boolean,
    size: number,
    dateText: string,
    groupDay?: number,
    groupMonth?: number
  ): ReportRow => ({
    rowType: 'shop',
    reportDate: dateText,
    groupName,
    groupKey,
    shopKey: shop.shopKey,
    platform: shop.platform,
    shopName: shop.shopName,
    shopCode: shop.shopCode,
    editable: shop.editable,
    daySales: shop.daySales,
    groupDay: first ? (groupDay ?? null) : null,
    monthSales: shop.monthSales,
    groupMonth: first ? (groupMonth ?? null) : null,
    monthTarget: shop.monthTarget,
    monthRate: shop.monthRate,
    yearTarget: shop.yearTarget,
    yearRate: shop.yearRate,
    lastWeekSales: shop.lastWeekSales,
    lastWeekRate: shop.lastWeekRate,
    lastYearSales: shop.lastYearSales,
    lastYearRate: shop.lastYearRate,
    groupFirst: first,
    groupSize: size
  })

  const totalToRow = (total: DailyReportTotal, dateText: string): ReportRow => ({
    rowType: 'total',
    reportDate: dateText,
    groupName: t('page.ecommerceDailyReport.total'),
    groupKey: 'total',
    shopKey: '',
    platform: '',
    shopName: '',
    shopCode: '',
    editable: false,
    daySales: total.daySales,
    groupDay: total.daySales,
    monthSales: total.monthSales,
    groupMonth: total.monthSales,
    monthTarget: total.monthTarget,
    monthRate: total.monthRate,
    yearTarget: total.yearTarget,
    yearRate: total.yearRate,
    lastWeekSales: total.lastWeekSales,
    lastWeekRate: total.lastWeekRate,
    lastYearSales: total.lastYearSales,
    lastYearRate: total.lastYearRate,
    groupFirst: true,
    groupSize: 1
  })

  const displayRows = computed<ReportRow[]>(() => {
    if (!report.value) return []
    const dateText = report.value.reportDate
    const rows: ReportRow[] = []
    report.value.groups.forEach((group) => {
      const size = group.shops.length
      group.shops.forEach((shop, index) => {
        rows.push(
          toRow(
            shop,
            index === 0 ? group.name : '',
            group.key,
            index === 0,
            size,
            dateText,
            group.daySales,
            group.monthSales
          )
        )
      })
    })
    rows.push(totalToRow(report.value.total, dateText))
    return rows
  })

  const spanMethod = ({ row, columnIndex }: { row: ReportRow; columnIndex: number }) => {
    if (row.rowType === 'total') {
      if (columnIndex === 0) return [1, 2]
      if (columnIndex === 1) return [0, 0]
      return [1, 1]
    }
    if (columnIndex === 0 || columnIndex === 3 || columnIndex === 5) {
      return row.groupFirst ? [row.groupSize, 1] : [0, 0]
    }
    return [1, 1]
  }

  const cellStyle = ({ columnIndex }: { row?: ReportRow; columnIndex: number }) => {
    // 底色走 CSS 变量：亮色主题为纯白 + 黄底，暗色主题自动切到深色表面 + 暗黄高亮
    return {
      background: YELLOW_COLUMNS.has(columnIndex)
        ? 'var(--report-cell-highlight)'
        : 'var(--report-cell-bg)'
    }
  }

  /** 超过 1 万显示为万元，否则按元显示 */
  const formatMoney = (value?: number | null) => {
    if (value == null) return '-'
    const num = Number(value)
    const text = (num / (Math.abs(num) > 10000 ? 10000 : 1)).toLocaleString('zh-CN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })
    return Math.abs(num) > 10000 ? `${text}万` : text
  }

  const formatRate = (value?: number | null) =>
    value == null ? '-' : `${Number(value).toFixed(2)}%`

  const formatProgress = (value?: number | null) =>
    value == null ? '-' : `${Number(value).toFixed(1)}%`

  const formatDateCn = (value?: string | null) => {
    if (!value) return '-'
    const [year, month, day] = value.split('-')
    return `${year}年${Number(month)}月${Number(day)}日`
  }

  const SALES_COLUMN_PROPS = new Set(['daySales', 'lastWeekSales', 'lastYearSales'])

  /** 单击单元格触发：当日销售 / 上周同日销售 / 去年同日销售 / 月度目标 */
  const onCellClick = (
    row: ReportRow,
    column: { property?: string },
    _cell: HTMLElement,
    event: MouseEvent
  ) => {
    if (row.rowType === 'total') return
    if (!canEdit.value) return
    const prop = column.property
    if (prop === 'monthTarget') {
      event.preventDefault()
      openTargetEdit(row)
      return
    }
    if (prop === 'yearTarget') {
      event.preventDefault()
      openYearTargetEdit(row)
      return
    }
    if (!prop || !SALES_COLUMN_PROPS.has(prop) || !row.editable) return
    event.preventDefault()
    if (prop === 'daySales') {
      openDailyEdit(row, row.reportDate, row.daySales, t('page.ecommerceDailyReport.daySales'))
    } else if (prop === 'lastWeekSales' && lastWeekDate.value) {
      openDailyEdit(
        row,
        lastWeekDate.value,
        row.lastWeekSales,
        t('page.ecommerceDailyReport.lastWeekSales')
      )
    } else if (prop === 'lastYearSales' && lastYearDate.value) {
      openDailyEdit(
        row,
        lastYearDate.value,
        row.lastYearSales,
        t('page.ecommerceDailyReport.lastYearSales')
      )
    }
  }

  const openDailyEdit = (row: ReportRow, statDate: string, amount: number, columnLabel: string) => {
    dailyDialog.shopKey = row.shopKey
    dailyDialog.shopCode = row.shopCode
    dailyDialog.statDate = statDate
    dailyDialog.columnLabel = columnLabel
    dailyDialog.amount = amount
    dailyDialog.visible = true
  }

  const saveDaily = async () => {
    if (dailyDialog.amount == null) {
      ElMessage.warning(t('page.ecommerceDailyReport.dailySalesAmount'))
      return
    }
    dailyDialog.saving = true
    try {
      await quickSaveDailyReport({
        shopKey: dailyDialog.shopKey,
        statDate: dailyDialog.statDate,
        salesAmount: dailyDialog.amount
      })
      dailyDialog.visible = false
      ElMessage.success(t('page.ecommerceDailyReport.editSuccess'))
      await loadReport()
    } catch {
      // 拦截器已提示
    } finally {
      dailyDialog.saving = false
    }
  }

  const openTargetEdit = (row: ReportRow) => {
    targetDialog.shopKey = row.shopKey
    targetDialog.shopCode = row.shopCode
    targetDialog.month = (report.value?.reportDate || reportDate.value).slice(0, 7)
    targetDialog.amount = row.monthTarget
    targetDialog.visible = true
  }

  const saveTarget = async () => {
    targetDialog.saving = true
    try {
      await quickSaveShopTarget({
        shopKey: targetDialog.shopKey,
        month: targetDialog.month,
        targetAmount: targetDialog.amount
      })
      targetDialog.visible = false
      ElMessage.success(t('page.ecommerceDailyReport.editSuccess'))
      await loadReport()
    } catch {
      // 拦截器已提示
    } finally {
      targetDialog.saving = false
    }
  }

  const openYearTargetEdit = (row: ReportRow) => {
    yearTargetDialog.shopKey = row.shopKey
    yearTargetDialog.shopCode = row.shopCode
    yearTargetDialog.year = (report.value?.reportDate || reportDate.value).slice(0, 4)
    yearTargetDialog.amount = row.yearTarget
    yearTargetDialog.visible = true
  }

  const saveYearTarget = async () => {
    yearTargetDialog.saving = true
    try {
      await saveShopYearTargets(yearTargetDialog.year, [
        { shopKey: yearTargetDialog.shopKey, targetAmount: yearTargetDialog.amount }
      ])
      yearTargetDialog.visible = false
      ElMessage.success(t('page.ecommerceDailyReport.editSuccess'))
      await loadReport()
    } catch {
      // 拦截器已提示
    } finally {
      yearTargetDialog.saving = false
    }
  }

  const imageHeaders = () => ({
    groupName: t('page.ecommerceDailyReport.channelGroup'),
    channel: t('page.ecommerceDailyReport.channel'),
    daySales: t('page.ecommerceDailyReport.daySales'),
    dayGroup: t('page.ecommerceDailyReport.dayGroupSales'),
    monthSales: t('page.ecommerceDailyReport.monthSales'),
    monthGroup: t('page.ecommerceDailyReport.monthGroupSales'),
    monthTarget: t('page.ecommerceDailyReport.monthTarget'),
    monthRate: t('page.ecommerceDailyReport.monthRate'),
    yearTarget: yearTargetLabel.value,
    yearRate: t('page.ecommerceDailyReport.yearRate'),
    lastWeekSales: t('page.ecommerceDailyReport.lastWeekSales'),
    lastWeekRate: t('page.ecommerceDailyReport.lastWeekRate'),
    lastYearSales: t('page.ecommerceDailyReport.lastYearSales'),
    lastYearRate: t('page.ecommerceDailyReport.lastYearRate'),
    total: t('page.ecommerceDailyReport.total')
  })

  const imageBanner = () => ({
    dateLabel: t('page.ecommerceDailyReport.reportDate'),
    dateText: formatDateCn(report.value?.reportDate ?? reportDate.value),
    monthEndText: `${t('page.ecommerceDailyReport.monthEnd')}：${formatDateCn(report.value?.monthEnd)}`,
    monthProgressLabel: t('page.ecommerceDailyReport.monthProgress'),
    monthProgressText: formatProgress(report.value?.monthProgress),
    yearProgressLabel: t('page.ecommerceDailyReport.yearProgress'),
    yearProgressText: formatProgress(report.value?.yearProgress)
  })

  const canvasToBlob = (canvas: HTMLCanvasElement) =>
    new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('生成图片失败'))),
        'image/png'
      )
    })

  const renderImage = async () => {
    // 画布不会等待 webfont，先确保 DIN 已加载，否则数字会回退成苹方
    await document.fonts.load('13px "DIN"').catch(() => undefined)
    return renderDailyReportImage(displayRows.value, imageHeaders(), imageBanner())
  }

  const copyAsImage = async () => {
    try {
      const blob = await canvasToBlob(await renderImage())
      if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') {
        ElMessage.warning(t('page.ecommerceDailyReport.copyImageUnsupported'))
        return
      }
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
      ElMessage.success(t('page.ecommerceDailyReport.copyImageSuccess'))
    } catch (e: any) {
      const denied = e?.name === 'NotAllowedError' || /permission|denied/i.test(e?.message || '')
      ElMessage.warning(
        denied
          ? t('page.ecommerceDailyReport.copyImageDenied')
          : t('page.ecommerceDailyReport.copyImageFailed')
      )
    }
  }

  const downloadImage = async () => {
    try {
      const blob = await canvasToBlob(await renderImage())
      const fileSaver = await import('file-saver')
      const saveAs = fileSaver.default || fileSaver.saveAs
      saveAs(
        blob,
        `${t('page.ecommerceDailyReport.title')}-${report.value?.reportDate ?? reportDate.value}.png`
      )
    } catch (e: any) {
      ElMessage.error(e?.message || t('page.ecommerceDailyReport.copyImageFailed'))
    }
  }

  const exportExcel = async () => {
    if (!report.value) return
    try {
      const XLSX = await import('xlsx')
      const fileSaver = await import('file-saver')
      const saveAs = fileSaver.default || fileSaver.saveAs
      const num = (value?: number | null) => (value == null ? null : Number(value))
      const bannerText = [
        `${t('page.ecommerceDailyReport.reportDate')}：${formatDateCn(report.value.reportDate)}`,
        `${t('page.ecommerceDailyReport.monthEnd')}：${formatDateCn(report.value.monthEnd)}`,
        `${t('page.ecommerceDailyReport.monthProgress')}：${formatProgress(report.value.monthProgress)}`,
        `${t('page.ecommerceDailyReport.yearProgress')}：${formatProgress(report.value.yearProgress)}`
      ].join('    ')
      const headers: string[] = [
        t('page.ecommerceDailyReport.channelGroup'),
        t('page.ecommerceDailyReport.channel'),
        t('page.ecommerceDailyReport.daySales'),
        t('page.ecommerceDailyReport.dayGroupSales'),
        t('page.ecommerceDailyReport.monthSales'),
        t('page.ecommerceDailyReport.monthGroupSales'),
        t('page.ecommerceDailyReport.monthTarget'),
        t('page.ecommerceDailyReport.monthRate'),
        yearTargetLabel.value,
        t('page.ecommerceDailyReport.yearRate'),
        t('page.ecommerceDailyReport.lastWeekSales'),
        t('page.ecommerceDailyReport.lastWeekRate'),
        t('page.ecommerceDailyReport.lastYearSales'),
        t('page.ecommerceDailyReport.lastYearRate')
      ]
      const aoa: (string | number | null)[][] = [[bannerText], headers]
      displayRows.value.forEach((row) => {
        if (row.rowType === 'total') {
          aoa.push([
            t('page.ecommerceDailyReport.total'),
            null,
            num(row.daySales),
            num(row.groupDay),
            num(row.monthSales),
            num(row.groupMonth),
            num(row.monthTarget),
            num(row.monthRate),
            num(row.yearTarget),
            num(row.yearRate),
            num(row.lastWeekSales),
            num(row.lastWeekRate),
            num(row.lastYearSales),
            num(row.lastYearRate)
          ])
        } else {
          aoa.push([
            row.groupName || null,
            row.shopCode,
            num(row.daySales),
            num(row.groupDay),
            num(row.monthSales),
            num(row.groupMonth),
            num(row.monthTarget),
            num(row.monthRate),
            num(row.yearTarget),
            num(row.yearRate),
            num(row.lastWeekSales),
            num(row.lastWeekRate),
            num(row.lastYearSales),
            num(row.lastYearRate)
          ])
        }
      })

      const worksheet = XLSX.utils.aoa_to_sheet(aoa)
      const merges: { s: { r: number; c: number }; e: { r: number; c: number } }[] = [
        { s: { r: 0, c: 0 }, e: { r: 0, c: 13 } }
      ]
      displayRows.value.forEach((row, index) => {
        const r = index + 2
        if (row.rowType === 'total') {
          merges.push({ s: { r, c: 0 }, e: { r, c: 1 } })
        } else if (row.groupFirst) {
          const end = r + row.groupSize - 1
          if (end > r) {
            merges.push({ s: { r, c: 0 }, e: { r: end, c: 0 } })
            merges.push({ s: { r, c: 3 }, e: { r: end, c: 3 } })
            merges.push({ s: { r, c: 5 }, e: { r: end, c: 5 } })
          }
        }
      })
      worksheet['!merges'] = merges
      worksheet['!cols'] = Array.from({ length: 14 }, () => ({ wch: 18 }))

      const moneyColumns = [2, 3, 4, 5, 6, 8, 10, 12]
      const rateColumns = [7, 9, 11, 13]
      for (let r = 2; r < aoa.length; r += 1) {
        moneyColumns.forEach((c) => {
          const cell = worksheet[XLSX.utils.encode_cell({ r, c })]
          if (cell?.t === 'n') cell.z = '#,##0.00'
        })
        rateColumns.forEach((c) => {
          const cell = worksheet[XLSX.utils.encode_cell({ r, c })]
          if (cell?.t === 'n') cell.z = '0.00"%"'
        })
      }

      const book = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(book, worksheet, t('page.ecommerceDailyReport.title'))
      const buffer = XLSX.write(book, {
        bookType: 'xlsx',
        type: 'array',
        compression: true
      }) as ArrayBuffer
      saveAs(
        new Blob([buffer], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        }),
        `${t('page.ecommerceDailyReport.title')}-${report.value.reportDate}.xlsx`
      )
    } catch {
      ElMessage.error(t('page.ecommerceDailyReport.exportFailed'))
    }
  }

  const loadReport = async () => {
    loading.value = true
    try {
      report.value = await fetchDailyReport(reportDate.value)
    } catch {
      // 拦截器已提示
    } finally {
      loading.value = false
    }
  }

  /** 表头横幅与表格横向滚动保持对齐 */
  const onTableScroll = (event: Event) => {
    const target = event.target as HTMLElement
    if (!bannerRef.value || !target) return
    if (
      !target.classList.contains('el-scrollbar__wrap') &&
      !target.classList.contains('el-table__body-wrapper')
    ) {
      return
    }
    bannerRef.value.style.transform = `translateX(-${target.scrollLeft}px)`
  }

  onMounted(() => {
    loadReport()
    nextTick(() => {
      const tableEl = tableRef.value?.$el
      tableEl?.addEventListener('scroll', onTableScroll, true)
    })
  })

  onBeforeUnmount(() => {
    const tableEl = tableRef.value?.$el
    tableEl?.removeEventListener('scroll', onTableScroll, true)
  })
</script>

<style lang="scss" scoped>
  .ecommerce-daily-report {
    display: flex;
    flex-direction: column;

    .head-card {
      flex: none;
      margin-bottom: 12px;
    }

    .report-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }

    .head-left {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px;
    }

    @media (width <= 640px) {
      // 换行后竖分隔线会孤立在行尾，窄屏直接隐藏
      .head-left .el-divider--vertical {
        display: none;
      }
    }

    .head-label {
      font-size: 14px;
      color: var(--el-text-color-regular);
    }

    // 卡片铺满页面内容区，与页面同宽同高
    .report-card {
      flex: 1;
      min-width: 0;
    }

    .report-wrap {
      // 报表取色：亮色主题保持 Excel 观感（纯白 + 黄底 + 黑细线）；
      // 暗色主题改为界面表面色 + 暗黄高亮 + 浅色细线，不再出现纯白块和纯黑表头
      --report-cell-bg: #ffffff;
      --report-cell-highlight: #ffe699;
      --report-header-bg: #f9fafb;
      --report-line: #000000;
      --report-text: #000000;

      width: fit-content;
      max-width: 100%;
      background: var(--report-cell-bg);
    }

    .cell-edit {
      user-select: none;
      cursor: pointer;
    }

    .report-banner-viewport {
      width: 100%;
      overflow: hidden;
    }

    .report-banner {
      display: grid;
      grid-template-columns: repeat(14, 110px);
      width: max-content;
      font-size: 13px;
      color: var(--report-text);
    }

    .banner-cell {
      height: 32px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--report-cell-bg);
    }

    .banner-label,
    .banner-date {
      background: transparent;
    }

    .banner-date {
      grid-column: 2;
    }

    .banner-month-end {
      grid-column: 4 / span 2;
      justify-content: flex-start;
      padding-left: 12px;
    }

    .banner-month-label {
      grid-column: 7;
    }

    .banner-month-value {
      grid-column: 8;
    }

    .banner-year-label {
      grid-column: 9;
    }

    .banner-year-value {
      grid-column: 10;
    }

    .edit-row {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .edit-label {
      font-size: 13px;
      color: var(--el-text-color-regular);
    }

    :deep(.report-table) {
      --el-table-border-color: var(--report-line);
      // 全局外框/网格线走 --table-border-color，这里同步成报表线色
      --table-border-color: var(--report-line);
      --table-header-bg: var(--report-header-bg);
      --el-table-text-color: var(--report-text);
      --el-table-header-text-color: var(--report-text);
      // 底色随主题：亮色纯白、暗色界面表面
      --el-table-bg-color: var(--report-cell-bg);
      --el-table-tr-bg-color: var(--report-cell-bg);
      --el-table-header-bg-color: var(--report-cell-bg);

      .el-table__header th,
      .el-table__body td {
        color: var(--report-text);
        background-color: var(--report-cell-bg);
      }

      .el-table__cell {
        border-color: var(--report-line) !important;
        border-right-color: var(--report-line) !important;
        border-bottom-color: var(--report-line) !important;
      }

      .el-table__header-wrapper,
      .el-table__body-wrapper,
      .el-table__inner-wrapper {
        &::before,
        &::after {
          background-color: var(--report-line);
        }
      }

      &::before,
      &::after {
        background-color: var(--report-line);
      }

      .el-table__header th {
        font-weight: 600;
      }

      // 关闭行悬停高亮，保证页面与复制/下载的图片颜色一致
      .el-table__body tr:hover > td.el-table__cell,
      .el-table__body tr.hover-row > td.el-table__cell,
      .el-table__body tr > td.hover-cell {
        background-color: transparent;
      }
    }
  }

  // 暗色主题：报表从 Excel 白底黑线切成界面表面色 + 浅色细线，避免纯白块与纯黑表头
  .dark .ecommerce-daily-report .report-wrap {
    --report-cell-bg: var(--default-box-color);
    --report-cell-highlight: rgb(255 214 102 / 20%);
    --report-header-bg: #303033;
    --report-line: rgb(255 255 255 / 18%);
    --report-text: var(--el-text-color-primary);
  }
</style>
