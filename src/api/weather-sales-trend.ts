import request from '@/utils/http'
import type { StorageDownloadFile } from '@/utils/download'

/** 天气销售分析可选指标 */
export type WeatherMetric =
  | 'salesAmount'
  | 'salesQty'
  | 'exposureUv'
  | 'detailUv'
  | 'clickRate'
  | 'conversionRate'

export interface WeatherTrendDay {
  date: string
  weather: string | null
  weatherCode: number | null
  tempMax: number | null
  tempMin: number | null
  rain: number
  rained: boolean
  salesAmount: number
  salesQty: number
  exposureUv: number
  detailUv: number
  /** 0~1 小数 */
  clickRate: number
  /** 0~1 小数 */
  conversionRate: number
}

export interface WeatherTrendSummary {
  salesAmount: number
  salesQty: number
  exposureUv: number
  detailUv: number
  clickRate: number
  conversionRate: number
  rainyDays: number
  avgTempMax: number | null
  totalRain: number
}

export interface WeatherTrendResponse {
  city: string
  startDate: string
  endDate: string
  weatherAvailable: boolean
  weatherMessage: string | null
  days: WeatherTrendDay[]
  summary: WeatherTrendSummary
}

export interface WeatherTrendQuery {
  city?: string
  startDate?: string
  endDate?: string
  osns?: string[]
  msns?: string[]
  categories?: string[]
  metrics?: WeatherMetric[]
}

export interface WeatherTrendConfig {
  city: string
  hasApiKey: boolean
  latestSalesDate?: string | null
}

export interface WeatherCityOption {
  name: string
  province: string | null
  country: string | null
}

export interface WeatherProvinceOption {
  name: string
  adcode: string
}

/** 省级列表（固定行政区划） */
export function fetchWeatherProvinces() {
  return request.get<WeatherProvinceOption[]>({
    url: '/api/weather-sales-trend/provinces'
  })
}

/** 按省份拉取城市，不需要用户输入 */
export function fetchWeatherCitiesByProvince(provinceAdcode: string) {
  return request.get<WeatherCityOption[]>({
    url: '/api/weather-sales-trend/cities',
    params: { provinceAdcode }
  })
}

/** 兼容关键词搜索，用于定位默认城市所属省份 */
export function fetchWeatherCities(keyword: string) {
  return request.get<WeatherCityOption[]>({
    url: '/api/weather-sales-trend/cities',
    params: { keyword }
  })
}

/** 默认城市与 API Key 是否已配置 */
export function fetchWeatherTrendConfig() {
  return request.get<WeatherTrendConfig>({ url: '/api/weather-sales-trend/config' })
}

/** 三级品类下拉选项（独立页面权限） */
export function fetchWeatherTrendCategories() {
  return request.get<string[]>({ url: '/api/weather-sales-trend/categories' })
}

/** 查询逐日天气 + 销售指标 */
export function fetchWeatherTrend(data: WeatherTrendQuery) {
  return request.post<WeatherTrendResponse>({
    url: '/api/weather-sales-trend/trend',
    data
  })
}

/** 导出逐日明细（返回默认存储下载地址） */
export function exportWeatherTrend(data: WeatherTrendQuery) {
  return request.post<StorageDownloadFile>({
    url: '/api/weather-sales-trend/trend/export',
    data
  })
}
