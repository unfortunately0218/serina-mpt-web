import { echarts } from '@/plugins/echarts'
import i18n from '@/locales'

/** 模块级函数使用：带插值的翻译 */
const translate = (key: string, named: Record<string, string | number>): string =>
  (i18n.global.t as unknown as (key: string, named: Record<string, string | number>) => string)(
    key,
    named
  )

/** DataV 中国地图省级名称 */
const PROVINCE_NAMES = new Set([
  '北京市',
  '天津市',
  '河北省',
  '山西省',
  '内蒙古自治区',
  '辽宁省',
  '吉林省',
  '黑龙江省',
  '上海市',
  '江苏省',
  '浙江省',
  '安徽省',
  '福建省',
  '江西省',
  '山东省',
  '河南省',
  '湖北省',
  '湖南省',
  '广东省',
  '广西壮族自治区',
  '海南省',
  '重庆市',
  '四川省',
  '贵州省',
  '云南省',
  '西藏自治区',
  '陕西省',
  '甘肃省',
  '青海省',
  '宁夏回族自治区',
  '新疆维吾尔自治区',
  '台湾省',
  '香港特别行政区',
  '澳门特别行政区'
])

const SHORT_NAMES: Record<string, string> = {
  北京: '北京市',
  天津: '天津市',
  河北: '河北省',
  山西: '山西省',
  内蒙古: '内蒙古自治区',
  辽宁: '辽宁省',
  吉林: '吉林省',
  黑龙江: '黑龙江省',
  上海: '上海市',
  江苏: '江苏省',
  浙江: '浙江省',
  安徽: '安徽省',
  福建: '福建省',
  江西: '江西省',
  山东: '山东省',
  河南: '河南省',
  湖北: '湖北省',
  湖南: '湖南省',
  广东: '广东省',
  广西: '广西壮族自治区',
  海南: '海南省',
  重庆: '重庆市',
  四川: '四川省',
  贵州: '贵州省',
  云南: '云南省',
  西藏: '西藏自治区',
  陕西: '陕西省',
  甘肃: '甘肃省',
  青海: '青海省',
  宁夏: '宁夏回族自治区',
  新疆: '新疆维吾尔自治区',
  台湾: '台湾省',
  香港: '香港特别行政区',
  澳门: '澳门特别行政区'
}

/** 平台收货省份 -> 地图 GeoJSON 名称；无法识别时返回 null（不上图） */
export function normalizeProvinceName(raw?: string | null): string | null {
  const name = raw?.trim()
  if (!name) return null
  if (PROVINCE_NAMES.has(name)) return name
  return SHORT_NAMES[name] ?? null
}

/** 南海诸岛小岛最北约 17.1°N，海南本岛从 18.1°N 起，用此纬度剔除远海小岛 */
const MAINLAND_MIN_LAT = 17.5

/** 递归取 GeoJSON 坐标的最大纬度 */
function maxLatitude(coords: unknown): number {
  if (!Array.isArray(coords) || coords.length === 0) return -Infinity
  if (typeof coords[0] === 'number') return coords[1] as number
  return coords.reduce((max: number, item) => Math.max(max, maxLatitude(item)), -Infinity)
}

let mapReady = false
let mapLoading: Promise<void> | null = null

export function ensureChinaMap(): Promise<void> {
  if (mapReady) return Promise.resolve()
  if (!mapLoading) {
    mapLoading = fetch(`${import.meta.env.BASE_URL}maps/china.json`)
      .then((res) => {
        if (!res.ok)
          throw new Error(translate('page.aikucunChart.mapLoadFailed', { status: res.status }))
        return res.json()
      })
      .then((geo) => {
        const features = (geo.features ?? [])
          .filter((feature: { properties?: { name?: string } }) =>
            PROVINCE_NAMES.has(feature.properties?.name ?? '')
          )
          .map((feature: { geometry?: { type?: string; coordinates?: unknown } }) => {
            const geometry = feature.geometry
            // 海南省 MultiPolygon 含三沙群岛，会整体拉高地图导致主图被压缩
            if (geometry?.type === 'MultiPolygon' && Array.isArray(geometry.coordinates)) {
              geometry.coordinates = geometry.coordinates.filter(
                (polygon) => maxLatitude(polygon) >= MAINLAND_MIN_LAT
              )
            }
            return feature
          })
        echarts.registerMap('china', { ...geo, features })
        mapReady = true
      })
      .catch((error) => {
        mapLoading = null
        throw error
      })
  }
  return mapLoading
}
