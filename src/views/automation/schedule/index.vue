<template>
  <div class="automation-schedule">
    <ElCard shadow="never" class="head-card">
      <AutomationHead title="定时任务" description="按设定的周期自动运行脚本，每次执行都会写入运行记录">
        <ElBadge :value="pendingShareCount" :hidden="!pendingShareCount">
          <ElButton :icon="Bell" @click="inboxVisible = true">收到的分享</ElButton>
        </ElBadge>
        <ElButton
          v-if="hasPermission('automation:schedule:manage')"
          type="primary"
          :icon="Plus"
          @click="openCreate"
        >
          新建任务
        </ElButton>
      </AutomationHead>
    </ElCard>

    <ElCard shadow="never" class="table-card">
      <div class="table-wrap">
        <ElTable v-loading="loading" :data="rows" height="100%">
        <ElTableColumn prop="name" label="任务名称" min-width="140" />
        <ElTableColumn prop="scriptName" label="执行脚本" min-width="140" />
        <ElTableColumn label="执行周期" min-width="180">
          <template #default="{ row }">
            <span class="period-text">{{ describeCron(row.cron) }}</span>
          </template>
        </ElTableColumn>
        <ElTableColumn label="启用" min-width="80" align="center">
          <template #default="{ row }">
            <ElSwitch
              :model-value="row.enabled === 1"
              :disabled="!hasPermission('automation:schedule:toggle')"
              @change="(v: any) => toggle(row, v)"
            />
          </template>
        </ElTableColumn>
        <ElTableColumn label="下次运行" min-width="160">
          <template #default="{ row }">
            <span :class="{ muted: !row.nextRunAt || row.enabled !== 1 }">{{ fmtTime(row.nextRunAt) }}</span>
          </template>
        </ElTableColumn>
        <ElTableColumn label="上次运行" min-width="230">
          <template #default="{ row }">
            <div v-if="row.lastRunAt" class="last-run">
              <ElTag :type="statusType(row.lastStatus)" size="small" effect="light">
                <span class="run-dot" />
                {{ statusText(row.lastStatus) }}
              </ElTag>
              <span class="muted">{{ fmtTime(row.lastRunAt) }}</span>
            </div>
            <span v-else class="muted">从未运行</span>
          </template>
        </ElTableColumn>
        <ElTableColumn label="操作" min-width="250" fixed="right">
          <template #default="{ row }">
            <ElButton
              v-if="hasPermission('automation:schedule:manage')"
              link
              type="primary"
              @click="openEdit(row)"
            >
              编辑
            </ElButton>
            <ElButton
              v-if="hasPermission('automation:schedule:run')"
              link
              type="primary"
              :loading="runningId === row.id"
              @click="runNow(row)"
            >
              立即执行
            </ElButton>
            <ElButton
              v-if="
                hasPermission('automation:schedule:share') ||
                hasPermission('automation:schedule:manage')
              "
              link
              type="primary"
              @click="openShare(row)"
            >
              分享
            </ElButton>
            <ElButton
              v-if="hasPermission('automation:schedule:delete')"
              link
              type="danger"
              @click="remove(row)"
            >
              删除
            </ElButton>
          </template>
        </ElTableColumn>
        </ElTable>
        <div v-if="!loading && !rows.length" class="table-wrap__empty">
          <ElEmpty description="暂无定时任务">
            <ElButton
              v-if="hasPermission('automation:schedule:manage')"
              type="primary"
              @click="openCreate"
            >
              新建任务
            </ElButton>
          </ElEmpty>
        </div>
      </div>
    </ElCard>

    <ElDialog v-model="formVisible" :title="editingId ? '编辑定时任务' : '新建定时任务'" width="560px" append-to-body destroy-on-close>
      <ElForm label-width="96px" @submit.prevent>
        <ElFormItem label="任务名称" required>
          <ElInput v-model="form.name" placeholder="例如：每天早上推送库存预警" maxlength="60" />
        </ElFormItem>
        <ElFormItem label="执行脚本" required>
          <ElSelect v-model="form.scriptId" placeholder="选择我的脚本" style="width: 100%" filterable @change="onScriptChange">
            <ElOption v-for="s in scripts" :key="s.id" :label="`${s.name}（${s.scriptType === 'JS' ? 'JS' : '流程'}）`" :value="s.id" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem label="执行周期" required>
          <div class="period-editor">
            <div class="period-editor__row">
              <ElSelect v-model="period.type" style="width: 120px">
                <ElOption label="每天" value="daily" />
                <ElOption label="每周" value="weekly" />
                <ElOption label="每月" value="monthly" />
                <ElOption label="每小时" value="hourly" />
                <ElOption label="自定义" value="custom" />
              </ElSelect>
              <template v-if="period.type === 'weekly'">
                <span class="period-editor__text">每周</span>
                <ElSelect v-model="period.weekday" style="width: 96px">
                  <ElOption v-for="w in weekdays" :key="w.value" :label="w.label" :value="w.value" />
                </ElSelect>
              </template>
              <template v-else-if="period.type === 'monthly'">
                <span class="period-editor__text">每月</span>
                <ElSelect v-model="period.day" style="width: 90px">
                  <ElOption v-for="d in 31" :key="d" :label="`${d} 日`" :value="d" />
                </ElSelect>
              </template>
              <template v-if="period.type === 'hourly'">
                <span class="period-editor__text">每小时第</span>
                <ElSelect v-model="period.minute" style="width: 90px">
                  <ElOption v-for="m in 60" :key="m - 1" :label="`${m - 1} 分`" :value="m - 1" />
                </ElSelect>
                <span class="period-editor__text">执行</span>
              </template>
              <template v-else-if="period.type !== 'custom'">
                <span class="period-editor__text">于</span>
                <ElSelect v-model="period.hour" style="width: 86px">
                  <ElOption v-for="h in 24" :key="h - 1" :label="`${h - 1} 时`" :value="h - 1" />
                </ElSelect>
                <span class="period-editor__text">:</span>
                <ElSelect v-model="period.minute" style="width: 86px">
                  <ElOption v-for="m in 60" :key="m - 1" :label="`${m - 1} 分`" :value="m - 1" />
                </ElSelect>
              </template>
            </div>
            <ElInput
              v-if="period.type === 'custom'"
              v-model="form.cron"
              placeholder="自定义表达式，如 0 30 8 * * ?"
              class="cron-input"
            />
            <div class="period-editor__hint">{{ periodHint }}</div>
            <div v-if="nextTimes.length" class="cron-next">
              <div class="cron-next__title">接下来 {{ nextTimes.length }} 次运行</div>
              <div v-for="t in nextTimes" :key="t">· {{ fmtTime(t) }}</div>
            </div>
          </div>
        </ElFormItem>
        <ElFormItem label="运行参数">
          <div class="params-editor">
            <div v-if="!form.scriptId" class="params-editor__hint">
              选择执行脚本后，这里会自动列出需要填写的运行参数。
            </div>
            <div v-else-if="paramsLoading" class="params-editor__loading">
              <ElIcon class="is-loading"><Loading /></ElIcon>
              <span>正在读取脚本参数…</span>
            </div>
            <template v-else-if="paramDefs.length">
              <div v-for="def in paramDefs" :key="def.key" class="params-editor__row">
                <div class="params-editor__label">
                  <span>{{ def.label || def.key }}</span>
                  <code>{{ def.key }}</code>
                </div>
                <ElInput
                  v-if="def.type === 'date'"
                  v-model="paramForm[def.key]"
                  type="date"
                  :placeholder="def.placeholder || '选择日期'"
                  style="width: 200px"
                />
                <ElInputNumber
                  v-else-if="def.type === 'number'"
                  v-model="paramForm[def.key]"
                  :controls="false"
                  :placeholder="def.placeholder || '请输入数字'"
                  style="width: 200px"
                />
                <ElInput
                  v-else
                  v-model="paramForm[def.key]"
                  type="textarea"
                  :autosize="{ minRows: 1, maxRows: 5 }"
                  :placeholder="def.placeholder || `请输入${def.label || def.key}，多个值可用逗号或换行分隔`"
                  style="width: 300px"
                />
              </div>
              <div class="params-editor__hint">参数由所选脚本自动带出，运行时原样传给脚本。</div>
            </template>
            <ElAlert
              v-else
              type="info"
              :closable="false"
              show-icon
              title="该脚本没有运行参数，无需填写"
            />
          </div>
        </ElFormItem>
        <ElFormItem label="立即启用">
          <ElSwitch v-model="form.enabled" />
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="formVisible = false">取消</ElButton>
        <ElButton type="primary" :loading="saving" @click="submit">保存</ElButton>
      </template>
    </ElDialog>

    <ShareDialog
      v-model="shareVisible"
      share-type="SCHEDULE"
      :script-id="activeRow?.scriptId || 0"
      :schedule-id="activeRow?.id"
      :target-name="activeRow?.name || ''"
    />
    <InboxDrawer v-model="inboxVisible" @accepted="onShareAccepted" />
  </div>
</template>

<script setup lang="ts">
  import { computed, onMounted, reactive, ref, watch } from 'vue'
  import {
    ElAlert,
    ElBadge,
    ElButton,
    ElCard,
    ElDialog,
    ElEmpty,
    ElForm,
    ElFormItem,
    ElIcon,
    ElInput,
    ElInputNumber,
    ElMessage,
    ElMessageBox,
    ElOption,
    ElSelect,
    ElSwitch,
    ElTable,
    ElTableColumn,
    ElTag
  } from 'element-plus'
  import { Bell, Loading, Plus } from '@element-plus/icons-vue'
  import {
    createSchedule,
    deleteSchedule,
    fetchCronNext,
    fetchOwnedScripts,
    fetchSchedules,
    fetchShareInbox,
    runScheduleNow,
    toggleSchedule,
    updateSchedule,
    type AutomationScheduleItem
  } from '@/api/automation'
  import { usePermission } from '@/hooks/core/usePermission'
  import ShareDialog from '../modules/share-dialog.vue'
  import InboxDrawer from '../modules/inbox-drawer.vue'
  import AutomationHead from '../modules/automation-head.vue'
  import { deriveScriptInputs, type ScriptInputDef } from '../modules/use-script-inputs'

  defineOptions({ name: 'AutomationSchedule' })

  const { hasPermission } = usePermission()

  interface ScriptOption {
    id: number
    name: string
    scriptType: string
  }

  const loading = ref(false)
  const rows = ref<AutomationScheduleItem[]>([])
  const scripts = ref<ScriptOption[]>([])
  const runningId = ref<number | null>(null)
  const pendingShareCount = ref(0)

  const formVisible = ref(false)
  const saving = ref(false)
  const editingId = ref<number | null>(null)
  const form = reactive({
    name: '',
    scriptId: undefined as number | undefined,
    cron: '0 0 9 * * ?',
    enabled: true
  })

  const paramDefs = ref<ScriptInputDef[]>([])
  const paramForm = reactive<Record<string, any>>({})
  const paramsLoading = ref(false)
  let paramSeq = 0

  type PeriodType = 'daily' | 'weekly' | 'monthly' | 'hourly' | 'custom'
  const period = reactive({
    type: 'daily' as PeriodType,
    hour: 9,
    minute: 0,
    weekday: 'MON',
    day: 1
  })
  const weekdays = [
    { label: '周一', value: 'MON' },
    { label: '周二', value: 'TUE' },
    { label: '周三', value: 'WED' },
    { label: '周四', value: 'THU' },
    { label: '周五', value: 'FRI' },
    { label: '周六', value: 'SAT' },
    { label: '周日', value: 'SUN' }
  ]
  const weekdayLabels: Record<string, string> = {
    MON: '周一',
    TUE: '周二',
    WED: '周三',
    THU: '周四',
    FRI: '周五',
    SAT: '周六',
    SUN: '周日',
    '1': '周一',
    '2': '周二',
    '3': '周三',
    '4': '周四',
    '5': '周五',
    '6': '周六',
    '7': '周日'
  }

  const pad = (n: number) => String(n).padStart(2, '0')

  function buildCron(): string {
    const m = period.minute
    const h = period.hour
    if (period.type === 'hourly') return `0 ${m} * * * ?`
    if (period.type === 'daily') return `0 ${m} ${h} * * ?`
    if (period.type === 'weekly') return `0 ${m} ${h} ? * ${period.weekday}`
    if (period.type === 'monthly') return `0 ${m} ${h} ${period.day} * ?`
    return form.cron
  }

  const periodHint = computed(() => {
    if (period.type === 'custom') return '仅用于特殊周期，普通需求选择上面的频率即可'
    if (period.type === 'hourly') return `每小时第 ${period.minute} 分自动运行`
    const time = `${pad(period.hour)}:${pad(period.minute)}`
    if (period.type === 'daily') return `每天 ${time} 自动运行`
    if (period.type === 'weekly') return `每${weekdayLabels[period.weekday]} ${time} 自动运行`
    return `每月 ${period.day} 日 ${time} 自动运行`
  })

  function parseCron(raw: string) {
    const parts = (raw || '').trim().split(/\s+/).filter(Boolean)
    if (parts.length === 5) parts.unshift('0')
    const isNum = (x: string) => /^\d+$/.test(x)
    if (parts.length !== 6 || parts[0] !== '0' || parts[4] !== '*') {
      period.type = 'custom'
      return
    }
    const [, min, hour, dom, , dow] = parts
    if (!isNum(min)) {
      period.type = 'custom'
      return
    }
    period.minute = Number(min)
    if (hour === '*' && dom === '*' && dow === '?') {
      period.type = 'hourly'
    } else if (isNum(hour) && dom === '*' && dow === '?') {
      period.type = 'daily'
      period.hour = Number(hour)
    } else if (isNum(hour) && dom === '?' && dow !== '?') {
      period.type = 'weekly'
      period.hour = Number(hour)
      period.weekday = weekdayLabels[dow] ? dow : 'MON'
    } else if (isNum(hour) && isNum(dom) && dow === '?') {
      period.type = 'monthly'
      period.hour = Number(hour)
      period.day = Number(dom)
    } else {
      period.type = 'custom'
    }
  }

  function describeCron(raw: string): string {
    if (!raw) return '-'
    const parts = raw.trim().split(/\s+/).filter(Boolean)
    if (parts.length === 5) parts.unshift('0')
    if (parts.length !== 6 || parts[0] !== '0' || parts[4] !== '*') return '自定义周期'
    const [, min, hour, dom, , dow] = parts
    const isNum = (x: string) => /^\d+$/.test(x)
    if (!isNum(min)) return '自定义周期'
    const m = pad(Number(min))
    if (hour === '*' && dom === '*' && dow === '?') return `每小时第 ${Number(min)} 分`
    if (!isNum(hour)) return '自定义周期'
    const time = `${pad(Number(hour))}:${m}`
    if (dom === '*' && dow === '?') return `每天 ${time}`
    if (dom === '?' && dow !== '?') {
      const day = weekdayLabels[dow.toUpperCase()] || dow
      return `每${day} ${time}`
    }
    if (isNum(dom) && dow === '?') return `每月 ${Number(dom)} 日 ${time}`
    return '自定义周期'
  }

  watch(period, () => {
    if (period.type !== 'custom') form.cron = buildCron()
    schedulePreview()
  }, { deep: true })

  const previewing = ref(false)
  const nextTimes = ref<string[]>([])
  let previewTimer: number | null = null

  function schedulePreview() {
    if (previewTimer != null) window.clearTimeout(previewTimer)
    previewTimer = window.setTimeout(() => preview(), 350)
  }

  const shareVisible = ref(false)
  const inboxVisible = ref(false)
  const activeRow = ref<AutomationScheduleItem | null>(null)

  const fmtTime = (v?: string | null) => (v ? v.replace('T', ' ').slice(0, 19) : '-')

  const statusText = (s?: string | null) =>
    ({ SUCCESS: '成功', FAILED: '失败', RUNNING: '执行中' } as Record<string, string>)[s || ''] || s || '-'
  const statusType = (s?: string | null) => {
    const map: Record<string, 'success' | 'danger' | 'warning' | 'info'> = {
      SUCCESS: 'success',
      FAILED: 'danger',
      RUNNING: 'warning'
    }
    return map[s || ''] || 'info'
  }

  async function load() {
    loading.value = true
    try {
      rows.value = await fetchSchedules()
    } finally {
      loading.value = false
    }
  }

  async function loadScripts() {
    scripts.value = await fetchOwnedScripts()
  }

  async function loadInboxCount() {
    try {
      const inbox = await fetchShareInbox()
      pendingShareCount.value = inbox.filter((i) => i.status === 'PENDING').length
    } catch {
      pendingShareCount.value = 0
    }
  }

  function openCreate() {
    editingId.value = null
    form.name = ''
    form.scriptId = undefined
    form.enabled = true
    Object.assign(period, { type: 'daily', hour: 9, minute: 0, weekday: 'MON', day: 1 })
    form.cron = buildCron()
    nextTimes.value = []
    loadParamsForScript('')
    formVisible.value = true
    preview()
  }

  function openEdit(row: AutomationScheduleItem) {
    editingId.value = row.id
    form.name = row.name
    form.scriptId = row.scriptId
    form.enabled = row.enabled === 1
    form.cron = row.cron
    nextTimes.value = []
    parseCron(row.cron)
    if (period.type !== 'custom') form.cron = buildCron()
    loadParamsForScript(row.paramsJson || '')
    formVisible.value = true
    preview()
  }

  function loadParamsForScript(savedJson?: string | null) {
    const seq = ++paramSeq
    paramDefs.value = []
    Object.keys(paramForm).forEach((k) => delete paramForm[k])
    if (!form.scriptId) {
      paramsLoading.value = false
      return
    }
    let saved: Record<string, any> = {}
    try {
      const parsed = savedJson ? JSON.parse(savedJson) : {}
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) saved = parsed
    } catch {
      /* 历史数据损坏时按无参数处理 */
    }
    paramsLoading.value = true
    deriveScriptInputs(form.scriptId, null)
      .then((defs) => {
        if (seq !== paramSeq) return
        Object.keys(saved).forEach((k) => {
          if (!defs.some((d) => d.key === k)) defs.push({ key: k, label: k, type: 'text' })
        })
        paramDefs.value = defs
        defs.forEach((d) => {
          paramForm[d.key] = saved[d.key] ?? d.default ?? (d.type === 'number' ? undefined : '')
        })
      })
      .finally(() => {
        if (seq === paramSeq) paramsLoading.value = false
      })
  }

  function onScriptChange() {
    loadParamsForScript('')
  }

  async function preview() {
    if (!form.cron.trim()) return
    previewing.value = true
    try {
      nextTimes.value = await fetchCronNext(form.cron.trim())
    } catch {
      nextTimes.value = []
    } finally {
      previewing.value = false
    }
  }

  async function submit() {
    if (!form.name.trim()) {
      ElMessage.warning('请填写任务名称')
      return
    }
    if (!form.scriptId) {
      ElMessage.warning('请选择执行脚本')
      return
    }
    if (!form.cron.trim()) {
      ElMessage.warning('请设置执行周期')
      return
    }
    const params: Record<string, any> = {}
    paramDefs.value.forEach((def) => {
      const value = paramForm[def.key]
      if (value === '' || value === undefined || value === null) return
      params[def.key] = def.type === 'number' ? Number(value) : value
    })
    const paramsJson = Object.keys(params).length ? JSON.stringify(params) : null
    saving.value = true
    try {
      const body = {
        name: form.name.trim(),
        scriptId: form.scriptId,
        cron: form.cron.trim(),
        enabled: form.enabled ? 1 : 0,
        paramsJson
      }
      if (editingId.value) {
        await updateSchedule(editingId.value, body)
      } else {
        await createSchedule(body)
      }
      formVisible.value = false
      await load()
    } finally {
      saving.value = false
    }
  }

  async function toggle(row: AutomationScheduleItem, enabled: boolean) {
    await toggleSchedule(row.id, enabled)
    ElMessage.success(enabled ? '已启用' : '已停用')
    await load()
  }

  async function runNow(row: AutomationScheduleItem) {
    runningId.value = row.id
    try {
      await runScheduleNow(row.id)
      ElMessage.info('已触发执行，可在运行记录查看结果')
      setTimeout(load, 1200)
    } finally {
      runningId.value = null
    }
  }

  async function remove(row: AutomationScheduleItem) {
    await ElMessageBox.confirm(`确定删除定时任务「${row.name}」吗？`, '删除确认', { type: 'warning' })
    await deleteSchedule(row.id)
    ElMessage.success('已删除')
    await load()
  }

  function openShare(row: AutomationScheduleItem) {
    activeRow.value = row
    shareVisible.value = true
  }

  function onShareAccepted() {
    loadInboxCount()
    load()
  }

  onMounted(() => {
    load()
    loadScripts()
    loadInboxCount()
  })
</script>

<style scoped lang="scss">
  .automation-schedule {
    display: flex;
    flex-direction: column;
    gap: 12px;
    height: 100%;
    min-height: 0;
  }

  .head-card {
    flex-shrink: 0;
  }

  .table-card {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;

    :deep(.el-card__body) {
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
    }
  }

  .table-wrap {
    position: relative;
    flex: 1;
    min-height: 0;

    &__empty {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--el-bg-color);
    }
  }

  .run-dot {
    display: inline-block;
    width: 6px;
    height: 6px;
    margin-right: 5px;
    border-radius: 50%;
    background: currentcolor;
    vertical-align: 1px;
  }

  .period-text {
    font-size: 13px;
  }

  .last-run {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .muted {
    color: var(--el-text-color-secondary);
    font-size: 12px;
  }

  .period-editor {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 8px;

    &__row {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    &__text {
      color: var(--el-text-color-regular);
      font-size: 13px;
    }

    &__hint {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }
  }

  .cron-input {
    max-width: 320px;
  }

  .cron-next {
    padding: 8px 10px;
    border-radius: 6px;
    background: var(--el-fill-color-light);
    font-size: 12px;
    color: var(--el-text-color-secondary);
    line-height: 1.8;

    &__title {
      font-weight: 600;
      color: var(--el-text-color-regular);
    }
  }

  .params-editor {
    width: 100%;

    &__loading {
      display: flex;
      align-items: center;
      gap: 8px;
      color: var(--el-text-color-secondary);
      font-size: 13px;
    }

    &__row {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      margin-bottom: 10px;
    }

    &__label {
      width: 150px;
      flex-shrink: 0;
      display: flex;
      flex-direction: column;
      line-height: 1.4;
      font-size: 13px;
      padding-top: 5px;

      code {
        color: var(--el-text-color-secondary);
        font-size: 11px;
        font-family: var(--el-font-family-mono, monospace);
      }
    }

    &__hint {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }
  }
</style>
