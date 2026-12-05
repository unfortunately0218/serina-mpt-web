<!-- 唯品会销售 / 数据分析：天气销售变化分析（独立页面，不放在价格体系内） -->
<template>
  <div class="weather-page">
    <ElCard class="filter-card" shadow="never">
      <ElForm :model="form" inline @submit.prevent>
        <ElFormItem :label="$t('page.productPricePlan.weatherCity')">
          <ElCascader
            v-model="cityPath"
            :props="cityCascaderProps"
            :placeholder="$t('page.productPricePlan.weatherCityPlaceholder')"
            :show-all-levels="true"
            separator=" / "
            clearable
            style="width: 230px"
            @change="onCityPathChange"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.compassChannel.period')">
          <ElRadioGroup v-model="quickKey" @change="onQuickChange">
            <ElRadioButton value="7">{{ $t('page.compassChannel.last7Days') }}</ElRadioButton>
            <ElRadioButton value="14">{{ $t('page.compassChannel.last14Days') }}</ElRadioButton>
            <ElRadioButton value="30">{{ $t('page.compassChannel.last30Days') }}</ElRadioButton>
            <ElRadioButton value="currentMonth">{{
              $t('page.compassChannel.thisMonth')
            }}</ElRadioButton>
            <ElRadioButton value="custom">{{ $t('page.compassChannel.custom') }}</ElRadioButton>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem v-if="isCustom" :label="$t('page.compassChannel.dateLabel')">
          <ElDatePicker
            v-model="customRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            unlink-panels
            range-separator="~"
            :start-placeholder="$t('page.common.startDate')"
            :end-placeholder="$t('page.common.endDate')"
            :shortcuts="dateRangeShortcuts"
            style="width: 260px"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.productPricePlan.weatherMetrics')">
          <ElSelect
            v-model="form.metrics"
            multiple
            :multiple-limit="2"
            :placeholder="$t('page.productPricePlan.weatherMetricsPlaceholder')"
            style="width: 290px"
          >
            <ElOption
              v-for="opt in metricOptions"
              :key="opt.value"
              :label="opt.label"
              :value="opt.value"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.productPricePlan.osn')">
          <BatchSearchInput
            v-model="form.osns"
            :placeholder="$t('page.productPricePlan.osnPlaceholder')"
            :title="$t('page.productPricePlan.osn')"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.productPricePlan.msn')">
          <BatchSearchInput
            v-model="form.msns"
            :placeholder="$t('page.productPricePlan.msnPlaceholder')"
            :title="$t('page.productPricePlan.msn')"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.productPricePlan.category')">
          <ElSelect
            v-model="form.categories"
            multiple
            collapse-tags
            collapse-tags-tooltip
            clearable
            filterable
            :placeholder="$t('page.productPricePlan.categoryPlaceholder')"
            style="width: 240px"
          >
            <ElOption v-for="item in categories" :key="item" :label="item" :value="item" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" :loading="loading" @click="loadTrend">
            {{ $t('page.common.search') }}
          </ElButton>
          <ElButton @click="resetForm">{{ $t('page.common.reset') }}</ElButton>
          <ElButton
            v-if="canExport"
            :loading="exporting"
            :disabled="!data?.days.length"
            @click="onExport"
          >
            {{ $t('page.productPricePlan.weatherExport') }}
          </ElButton>
        </ElFormItem>
      </ElForm>
    </ElCard>

    <ElAlert
      v-if="error"
      type="error"
      :closable="false"
      :title="error"
      class="weather-alert"
    />
    <ElAlert
      v-if="!hasApiKey"
      type="warning"
      :closable="false"
      show-icon
      class="weather-alert"
    >
      <template #title>
        <span>{{ $t('page.productPricePlan.weatherApiKeyMissing') }}</span>
        <ElButton link type="primary" @click="goConfig">
          {{ $t('page.productPricePlan.weatherGoConfig') }}
        </ElButton>
      </template>
    </ElAlert>
    <ElAlert
      v-if="hasApiKey && data && !data.weatherAvailable"
      type="warning"
      :closable="false"
      :title="data.weatherMessage || $t('page.productPricePlan.weatherEmpty')"
      class="weather-alert"
    />

    <ElCard v-if="!loading && !data" class="empty-card" shadow="never">
      <ElEmpty :description="$t('page.productPricePlan.weatherEmpty')" />
    </ElCard>

    <div v-else-if="data" v-loading="loading" class="weather-content">
      <ElCard shadow="never" class="chart-card">
        <div class="card-head">
          <div>
            <h3>{{ $t('page.productPricePlan.weatherCombinedTitle') }}</h3>
            <span>{{ $t('page.productPricePlan.weatherCombinedSub') }}</span>
          </div>
          <span class="range-text">{{ data.startDate }} ~ {{ data.endDate }}</span>
        </div>
        <div ref="combinedChartRef" class="weather-chart weather-chart--combined"></div>
      </ElCard>

      <ElCard shadow="never" class="chart-card">
        <div class="card-head">
          <div>
            <h3>{{ $t('page.productPricePlan.weatherDailyTitle') }}</h3>
            <span>{{ $t('page.productPricePlan.weatherDailySub') }}</span>
          </div>
        </div>
        <ElTable
          :data="data.days"
          class="weather-daily-table"
          border
          stripe
          table-layout="fixed"
          max-height="clamp(240px, 30vh, 380px)"
          style="width: 100%"
        >
          <ElTableColumn :label="$t('page.productPricePlan.weatherTableDate')" min-width="68">
            <template #default="{ row }">{{ row.date }}</template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.productPricePlan.weatherTableWeather')" min-width="52">
            <template #default="{ row }">{{ row.weather || '-' }}</template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.productPricePlan.weatherTableTemp')" min-width="70">
            <template #default="{ row }">{{ formatTemp(row) }}</template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.productPricePlan.weatherTableRain')" min-width="56" align="right">
            <template #default="{ row }">{{ row.rain }} mm</template>
          </ElTableColumn>
          <ElTableColumn
            :label="$t('page.productPricePlan.weatherMetric.salesAmount')"
            min-width="70"
            align="right"
          >
            <template #default="{ row }">{{ formatAmount(row.salesAmount) }}</template>
          </ElTableColumn>
          <ElTableColumn
            :label="$t('page.productPricePlan.weatherMetric.salesQty')"
            min-width="52"
            align="right"
          >
            <template #default="{ row }">{{ formatInt(row.salesQty) }}</template>
          </ElTableColumn>
          <ElTableColumn
            :label="$t('page.productPricePlan.weatherMetric.exposureUv')"
            min-width="62"
            align="right"
          >
            <template #default="{ row }">{{ formatInt(row.exposureUv) }}</template>
          </ElTableColumn>
          <ElTableColumn
            :label="$t('page.productPricePlan.weatherMetric.detailUv')"
            min-width="56"
            align="right"
          >
            <template #default="{ row }">{{ formatInt(row.detailUv) }}</template>
          </ElTableColumn>
          <ElTableColumn
            :label="$t('page.productPricePlan.weatherMetric.clickRate')"
            min-width="52"
            align="right"
          >
            <template #default="{ row }">{{ formatRate(row.clickRate) }}</template>
          </ElTableColumn>
          <ElTableColumn
            :label="$t('page.productPricePlan.weatherMetric.conversionRate')"
            min-width="52"
            align="right"
          >
            <template #default="{ row }">{{ formatRate(row.conversionRate) }}</template>
          </ElTableColumn>
        </ElTable>
      </ElCard>

      <div class="weather-source-tip">{{ $t('page.productPricePlan.weatherSourceTip') }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
  import { useI18n } from 'vue-i18n'
  import { useRouter } from 'vue-router'
  import { ElMessage } from 'element-plus'
  import { useChart } from '@/hooks/core/useChart'
  import { usePermission } from '@/hooks/core/usePermission'
  import { dateRangeShortcuts } from '@/utils/date-range'
  import BatchSearchInput from '@/components/business/batch-search-input.vue'
  import {
    WEATHER_METRIC_KEYS,
    buildWeatherCombinedOption,
    formatAmount,
    formatInt,
    formatRate,
    formatTemp
  } from './modules/weather-chart'
  import {
    exportWeatherTrend,
    fetchWeatherCities,
    fetchWeatherCitiesByProvince,
    fetchWeatherProvinces,
    fetchWeatherTrend,
    fetchWeatherTrendCategories,
    fetchWeatherTrendConfig,
    type WeatherMetric,
    type WeatherProvinceOption,
    type WeatherTrendDay,
    type WeatherTrendResponse
  } from '@/api/weather-sales-trend'

  defineOptions({ name: 'CompassAnalysisWeather' })

  const { t } = useI18n()
  const router = useRouter()
  const { hasPermission } = usePermission()
  const canExport = computed(() => hasPermission('compass:analysis:weather:export'))
  const hasApiKey = ref(true)
  const goConfig = () => router.push('/system/config')

  const loading = ref(false)
  const exporting = ref(false)
  const error = ref('')
  const data = ref<WeatherTrendResponse | null>(null)
  const categories = ref<string[]>([])

  const defaultCity = ref('杭州市')
  const latestSalesDate = ref<string | null>(null)
  const configLoaded = ref(false)

  type QuickKey = '7' | '14' | '30' | 'currentMonth' | 'custom'
  const quickKey = ref<QuickKey>('30')
  const customRange = ref<[string, string] | null>(null)
  const isCustom = computed(() => quickKey.value === 'custom')

  const formatDate = (date: Date) => {
    const year = date.getFullYear()
    const month = `${date.getMonth() + 1}`.padStart(2, '0')
    const day = `${date.getDate()}`.padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  /** 快捷区间以罗盘最新销售日为终点，避免把尚未导入的日期算进区间 */
  const anchorDate = computed(() => {
    const value = latestSalesDate.value
    if (value) {
      const parsed = new Date(`${value}T00:00:00`)
      if (!Number.isNaN(parsed.getTime())) return parsed
    }
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return today
  })

  const quickRange = computed<[string, string] | null>(() => {
    if (isCustom.value) return customRange.value
    const end = new Date(anchorDate.value)
    const start = new Date(end)
    if (quickKey.value === 'currentMonth') {
      start.setDate(1)
    } else {
      start.setDate(end.getDate() - (Number(quickKey.value) - 1))
    }
    return [formatDate(start), formatDate(end)]
  })

  const form = reactive({
    city: '杭州市',
    osns: [] as string[],
    msns: [] as string[],
    categories: [] as string[],
    metrics: ['salesAmount', 'salesQty'] as WeatherMetric[]
  })
  const METRIC_KEYS = WEATHER_METRIC_KEYS
  const metricOptions = computed(() =>
    METRIC_KEYS.map((value) => ({
      value,
      label: t(`page.productPricePlan.weatherMetric.${value}`)
    }))
  )

  const provinceOptions = ref<WeatherProvinceOption[]>([])
  const cityPath = ref<string[]>([])
  let provinceLoading: Promise<WeatherProvinceOption[]> | null = null

  const ensureProvinces = async () => {
    if (provinceOptions.value.length) return provinceOptions.value
    if (!provinceLoading) {
      provinceLoading = fetchWeatherProvinces()
        .then((items) => {
          provinceOptions.value = items
          return items
        })
        .catch(() => {
          provinceOptions.value = []
          return []
        })
        .finally(() => {
          provinceLoading = null
        })
    }
    return provinceLoading
  }

  /** 省份/城市级联：展开省份时才请求该省城市，避免一次性拉全国城市 */
  const cityCascaderProps: any = {
    lazy: true,
    lazyLoad: async (node: any, resolve: (nodes: any[]) => void) => {
      if (node.level === 0) {
        const provinces = await ensureProvinces()
        resolve(
          provinces.map((province) => ({
            value: province.name,
            label: province.name,
            adcode: province.adcode,
            leaf: false
          }))
        )
        return
      }
      if (node.level === 1) {
        const adcode = node.data?.adcode
        if (!adcode) {
          resolve([])
          return
        }
        try {
          const cities = await fetchWeatherCitiesByProvince(adcode)
          resolve(
            cities.map((city) => ({
              value: city.name,
              label: city.name,
              leaf: true
            }))
          )
        } catch {
          resolve([])
        }
        return
      }
      resolve([])
    }
  }

  /** 默认城市可能来自配置，先反查它所属省份，再初始化级联路径 */
  const initCitySelection = async () => {
    const provinces = await ensureProvinces()
    let provinceName = ''
    try {
      const items = await fetchWeatherCities(defaultCity.value)
      provinceName =
        items.find((item) => item.name === defaultCity.value)?.province ||
        items[0]?.province ||
        ''
    } catch {
      provinceName = ''
    }
    const matched =
      provinces.find((item) => item.name === provinceName) ||
      provinces.find((item) => item.name === '浙江省') ||
      provinces[0]
    form.city = defaultCity.value
    cityPath.value = matched ? [matched.name, defaultCity.value] : []
  }

  const onCityPathChange = (value: any) => {
    const path = Array.isArray(value) ? (value as string[]) : []
    form.city = path[path.length - 1] || ''
    if (form.city) void loadTrend()
  }

  const onQuickChange = () => {
    if (!isCustom.value) void loadTrend()
  }

  const { chartRef: combinedChartRef, initChart: initCombinedChart } = useChart()

  const buildCombinedOption = (days: WeatherTrendDay[]) =>
    buildWeatherCombinedOption(days, form.metrics, t)

  const renderChart = () => {
    const days = data.value?.days ?? []
    if (!days.length) {
      initCombinedChart({}, true)
      return
    }
    const option = buildCombinedOption(days)
    initCombinedChart(option)
  }

  const loadConfig = async () => {
    try {
      const config = await fetchWeatherTrendConfig()
      defaultCity.value = config.city || '杭州市'
      latestSalesDate.value = config.latestSalesDate || null
      hasApiKey.value = config.hasApiKey !== false
      if (!configLoaded.value) {
        form.city = defaultCity.value
      }
      configLoaded.value = true
    } catch {
      configLoaded.value = true
    }
  }

  const loadCategories = async () => {
    try {
      categories.value = await fetchWeatherTrendCategories()
    } catch {
      categories.value = []
    }
  }

  const validate = (): [string, string] | null => {
    if (!form.city.trim()) {
      ElMessage.warning(t('page.productPricePlan.weatherNoCity'))
      return null
    }
    const range = quickRange.value
    if (!range || range.length !== 2) {
      ElMessage.warning(t('page.productPricePlan.weatherNoRange'))
      return null
    }
    const [start, end] = range
    if (start > end) {
      ElMessage.warning(t('page.productPricePlan.weatherRangeInvalid'))
      return null
    }
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    if (end > formatDate(yesterday)) {
      ElMessage.warning(t('page.productPricePlan.weatherEndFuture'))
      return null
    }
    if (Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1 > 366) {
      ElMessage.warning(t('page.productPricePlan.weatherRangeTooLong'))
      return null
    }
    if (!form.metrics.length) {
      ElMessage.warning(t('page.productPricePlan.weatherNoMetric'))
      return null
    }
    return [start, end]
  }

  const loadTrend = async () => {
    const range = validate()
    if (!range) return
    loading.value = true
    error.value = ''
    try {
      data.value = await fetchWeatherTrend({
        city: form.city.trim(),
        startDate: range[0],
        endDate: range[1],
        osns: form.osns,
        msns: form.msns,
        categories: form.categories,
        metrics: form.metrics
      })
      await nextTick()
      renderChart()
    } catch (e: any) {
      error.value = e?.message || t('page.productPricePlan.weatherLoadFailed')
    } finally {
      loading.value = false
    }
  }

  const resetForm = () => {
    quickKey.value = '30'
    customRange.value = null
    form.city = defaultCity.value
    form.osns = []
    form.msns = []
    form.categories = []
    form.metrics = ['salesAmount', 'salesQty']
    void initCitySelection().then(() => loadTrend())
  }

  const onExport = async () => {
    if (exporting.value) return
    const range = validate()
    if (!range) return
    if (!data.value?.days.length) {
      ElMessage.warning(t('page.productPricePlan.weatherExportNoData'))
      return
    }
    exporting.value = true
    try {
      const blob = await exportWeatherTrend({
        city: form.city.trim(),
        startDate: range[0],
        endDate: range[1],
        osns: form.osns,
        msns: form.msns,
        categories: form.categories,
        metrics: form.metrics
      })
      const safeCity = form.city.trim().replace(/[\\/:*?"<>|\s]/g, '')
      const stamp = `${formatDate(new Date())}-${`${new Date().getHours()}`.padStart(2, '0')}${`${new Date().getMinutes()}`.padStart(2, '0')}`
      const fileName = `${t('page.productPricePlan.weatherFileName')}-${safeCity}-${stamp}.xlsx`
      const fileSaver = await import('file-saver')
      const saveAs = fileSaver.default || fileSaver.saveAs
      saveAs(blob, fileName)
      ElMessage.success(t('page.productPricePlan.weatherExportDone', { name: fileName }))
    } catch (e: any) {
      ElMessage.error(e?.message || t('page.productPricePlan.weatherExportFailed'))
    } finally {
      exporting.value = false
    }
  }

  watch(
    () => form.metrics,
    async () => {
      if (!data.value) return
      await nextTick()
      renderChart()
    },
    { deep: true }
  )

  onMounted(async () => {
    await Promise.all([loadConfig(), loadCategories()])
    await initCitySelection()
    await loadTrend()
  })
</script>

<style scoped lang="scss" src="./modules/weather.scss"></style>
