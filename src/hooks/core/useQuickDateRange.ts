import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { $t } from '@/locales'
import {
  dateRangeShortcuts,
  quickDaysOf,
  resolveQuickRange,
  type DateQuickKey,
  type DateRangeValue
} from '@/utils/date-range'

export function useQuickDateRange(defaultKey: DateQuickKey = '30') {
  const quickKey = ref<DateQuickKey>(defaultKey)
  const customRange = ref<[string, string] | null>(null)

  const isCustom = computed(() => quickKey.value === 'custom')

  const range = computed<DateRangeValue | null>(() => {
    if (isCustom.value) {
      const [startDate, endDate] = customRange.value ?? []
      return startDate && endDate ? { startDate, endDate } : null
    }
    return resolveQuickRange(quickKey.value)
  })

  const days = computed(() => quickDaysOf(quickKey.value))

  const validate = () => {
    if (isCustom.value && !range.value) {
      ElMessage.warning($t('page.shared.selectCustomDateRange'))
      return false
    }
    return true
  }

  return {
    quickKey,
    customRange,
    isCustom,
    range,
    days,
    shortcuts: dateRangeShortcuts,
    validate
  }
}
