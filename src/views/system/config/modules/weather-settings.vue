<!-- 天气销售分析：UAPI 历史天气配置 -->
<template>
  <div v-loading="loading">
    <ElAlert
      type="info"
      :closable="false"
      show-icon
      :title="$t('page.cfgWeather.tip')"
      class="weather-tip"
    />

    <ElForm
      :model="form"
      label-width="160px"
      class="cfg-form"
      :disabled="!canWrite"
      @submit.prevent
    >
      <ElFormItem :label="$t('page.cfgWeather.apiKey')">
        <ElInput
          v-model="form['weather.uapi.key']"
          type="password"
          show-password
          clearable
          :placeholder="$t('page.cfgWeather.apiKeyPlaceholder')"
        />
        <div class="tip">{{ $t('page.cfgWeather.apiKeyTip') }}</div>
      </ElFormItem>

      <ElFormItem :label="$t('page.cfgWeather.defaultCity')">
        <ElCascader
          v-model="cityPath"
          :props="cityCascaderProps"
          :placeholder="$t('page.cfgWeather.defaultCityPlaceholder')"
          :show-all-levels="true"
          separator=" / "
          clearable
          style="width: 320px"
          @change="onCityPathChange"
        />
        <div class="tip">{{ $t('page.cfgWeather.defaultCityTip') }}</div>
      </ElFormItem>

      <ElFormItem>
        <ElButton type="primary" :loading="saving" @click="save">
          {{ $t('page.cfgWeather.save') }}
        </ElButton>
        <ElButton :disabled="saving" @click="load">
          {{ $t('page.cfgWeather.reload') }}
        </ElButton>
      </ElFormItem>
    </ElForm>

    <ElAlert
      v-if="hasKey"
      type="success"
      :closable="false"
      show-icon
      :title="$t('page.cfgWeather.configured')"
      class="weather-tip"
    />
  </div>
</template>

<script setup lang="ts">
  import { computed, inject, onMounted, ref } from 'vue'
  import { ElMessage } from 'element-plus'
  import { batchUpdateConfig, fetchConfigList } from '@/api/config'
  import {
    fetchWeatherCities,
    fetchWeatherCitiesByProvince,
    fetchWeatherProvinces,
    type WeatherProvinceOption
  } from '@/api/weather-sales-trend'

  defineOptions({ name: 'WeatherSettings' })

  const canWrite = inject(
    'systemConfigCanWrite',
    computed(() => true)
  )

  const loading = ref(false)
  const saving = ref(false)
  const form = ref<Record<string, string>>({
    'weather.uapi.key': '',
    'weather.default.city': ''
  })
  const original = ref<Record<string, string>>({ ...form.value })

  /** 与天气分析页一致的省份 / 城市级联选择 */
  const cityPath = ref<string[]>([])
  const provinceOptions = ref<WeatherProvinceOption[]>([])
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

  const cityCascaderProps = {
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

  /** 已保存的城市只存名字，这里反查所属省份再回填级联路径 */
  const syncCityPath = async () => {
    const city = form.value['weather.default.city']?.trim() ?? ''
    if (!city) {
      cityPath.value = []
      return
    }
    const provinces = await ensureProvinces()
    let provinceName = ''
    try {
      const items = await fetchWeatherCities(city)
      provinceName = items.find((item) => item.name === city)?.province || items[0]?.province || ''
    } catch {
      provinceName = ''
    }
    const matched =
      provinces.find((item) => item.name === provinceName) ||
      provinces.find((item) => item.name === '浙江省') ||
      provinces[0]
    cityPath.value = matched ? [matched.name, city] : [city]
  }

  const onCityPathChange = (value: any) => {
    const path = Array.isArray(value) ? (value as string[]) : []
    form.value['weather.default.city'] = path[path.length - 1] || ''
  }

  const hasKey = computed(() => {
    const value = form.value['weather.uapi.key']?.trim() ?? ''
    return value !== ''
  })

  const load = async () => {
    loading.value = true
    try {
      const list = await fetchConfigList('weather.')
      const map = Object.fromEntries(list.map((item) => [item.configKey, item.configValue ?? '']))
      form.value = {
        'weather.uapi.key': map['weather.uapi.key'] ?? '',
        'weather.default.city': map['weather.default.city'] ?? ''
      }
      original.value = { ...form.value }
      await syncCityPath()
    } catch {
      // 拦截器已提示
    } finally {
      loading.value = false
    }
  }

  const save = async () => {
    const items: { configKey: string; configValue: string }[] = []
    const key = form.value['weather.uapi.key']?.trim() ?? ''
    const city = form.value['weather.default.city']?.trim() ?? ''

    // 脱敏值表示服务端已有 Key，未改动时不回传，避免覆盖真实值
    if (!key.includes('****') && key !== (original.value['weather.uapi.key'] ?? '')) {
      items.push({ configKey: 'weather.uapi.key', configValue: key })
    }
    if (city !== (original.value['weather.default.city'] ?? '')) {
      items.push({ configKey: 'weather.default.city', configValue: city })
    }

    if (!items.length) {
      ElMessage.info('没有需要保存的修改')
      return
    }

    saving.value = true
    try {
      await batchUpdateConfig(items)
      await load()
    } catch {
      // 拦截器已提示
    } finally {
      saving.value = false
    }
  }

  onMounted(load)
</script>

<style lang="scss" scoped>
  .cfg-form {
    max-width: 760px;
    margin-top: 8px;
  }

  .tip {
    margin-top: 4px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
    line-height: 1.5;
  }

  .weather-tip {
    margin-bottom: 12px;
  }
</style>
