import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { $t } from '@/locales'
import { exportAnalysisSheets, type AnalysisSheet } from '@/utils/analysis-export'

export function useAnalysisExport() {
  const exporting = ref(false)

  const exportExcel = async (
    filename: string,
    buildSheets: () => AnalysisSheet[] | Promise<AnalysisSheet[]>
  ) => {
    if (exporting.value) return
    exporting.value = true
    try {
      const sheets = await buildSheets()
      await exportAnalysisSheets(filename, sheets)
      ElMessage.success($t('page.shared.exportSuccess'))
    } catch (e: any) {
      ElMessage.error(e?.message || $t('page.shared.exportFailed'))
    } finally {
      exporting.value = false
    }
  }

  return { exporting, exportExcel }
}
