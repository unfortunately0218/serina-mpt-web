<template>
  <ElDialog
    v-model="visible"
    :title="`运行 · ${scriptName}`"
    width="680px"
    append-to-body
    destroy-on-close
    @closed="handleClosed"
  >
    <div v-if="defsLoading" class="run-form__loading">
      <ElIcon class="is-loading"><Loading /></ElIcon>
      <span>正在读取运行参数…</span>
    </div>
    <div v-else-if="defs.length" class="run-form">
      <ElForm label-width="110px" @submit.prevent>
        <ElFormItem v-for="def in defs" :key="def.key" :label="def.label || def.key">
          <ElInput
            v-if="def.type === 'date'"
            v-model="form[def.key]"
            type="date"
            value-format="YYYY-MM-DD"
            :placeholder="def.placeholder || '运行时输入'"
            style="width: 200px"
          />
          <ElInputNumber
            v-else-if="def.type === 'number'"
            v-model="form[def.key]"
            :controls="false"
            :placeholder="def.placeholder || '运行时输入'"
            style="width: 200px"
          />
          <ElInput
            v-else
            v-model="form[def.key]"
            type="textarea"
            :autosize="{ minRows: 1, maxRows: 5 }"
            :placeholder="def.placeholder || '运行时输入；多个值用逗号或换行分隔'"
            style="width: 420px"
          />
          <span class="run-form__key">{{ def.key }}</span>
        </ElFormItem>
      </ElForm>
    </div>
    <ElAlert
      v-else
      type="info"
      :closable="false"
      show-icon
      title="该脚本没有定义运行时参数，直接点击「执行」即可"
    />

    <div v-if="log" class="run-result">
      <div class="run-result__head">
        <ElTag :type="statusType(log.status)" effect="dark">{{ statusText(log.status) }}</ElTag>
        <span v-if="log.durationMs != null" class="run-result__meta">耗时 {{ log.durationMs }} ms</span>
      </div>
      <ElAlert v-if="log.status === 'FAILED'" type="error" :closable="false" show-icon :title="log.errorMessage || '执行失败'" />
      <template v-if="parsed">
        <div v-if="parsed.logs?.length" class="run-result__block">
          <div class="run-result__label">执行日志</div>
          <div class="run-result__logs">
            <div v-for="(item, i) in parsed.logs" :key="i">· {{ item }}</div>
          </div>
        </div>
        <div class="run-result__block">
          <div class="run-result__label">
            输出结果
            <span v-if="parsed.truncated" class="run-result__truncated">（结果过大，已裁剪为前 100 条）</span>
          </div>
          <pre class="run-result__json">{{ parsed.raw !== undefined ? parsed.raw : pretty(parsed.result !== undefined ? parsed.result : parsed.last) }}</pre>
        </div>
        <div v-if="parsed.vars" class="run-result__block">
          <div class="run-result__label">流程变量</div>
          <pre class="run-result__json">{{ pretty(parsed.vars) }}</pre>
        </div>
        <div v-if="reportUrl" class="run-result__block">
          <div class="run-result__label">生成报表</div>
          <ElLink :href="reportUrl" target="_blank" type="primary">{{ reportName || '下载报表' }}</ElLink>
        </div>
      </template>
      <div v-else-if="log.status === 'RUNNING'" class="run-result__running">
        <ElIcon class="is-loading"><Loading /></ElIcon>
        <span>正在执行，请稍候…</span>
      </div>
    </div>

    <template #footer>
      <ElButton @click="visible = false">{{ log && log.status !== 'RUNNING' ? '关闭' : '取消' }}</ElButton>
      <ElButton type="primary" :loading="starting || log?.status === 'RUNNING'" @click="start">
        {{ log ? '重新执行' : '执行' }}
      </ElButton>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
  import {
    ElAlert,
    ElButton,
    ElDialog,
    ElForm,
    ElFormItem,
    ElIcon,
    ElInput,
    ElInputNumber,
    ElLink,
    ElTag
  } from 'element-plus'
  import { Loading } from '@element-plus/icons-vue'
  import { fetchRunLogDetail, runScript, type AutomationRunLogItem } from '@/api/automation'
  import { deriveScriptInputs, parseInputDefs, type ScriptInputDef } from './use-script-inputs'

  const props = defineProps<{
    modelValue: boolean
    scriptId: number
    scriptName: string
    inputsJson?: string | null
  }>()

  const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void; (e: 'started', logId: number): void }>()

  const visible = computed({
    get: () => props.modelValue,
    set: (v) => emit('update:modelValue', v)
  })

  const starting = ref(false)
  const log = ref<AutomationRunLogItem | null>(null)
  const form = reactive<Record<string, any>>({})
  let timer: number | null = null

  const defs = ref<ScriptInputDef[]>([])
  const defsLoading = ref(false)

  async function loadDefs() {
    defsLoading.value = !parseInputDefs(props.inputsJson).length
    try {
      defs.value = await deriveScriptInputs(props.scriptId, props.inputsJson)
    } finally {
      defsLoading.value = false
    }
    defs.value.forEach((d) => {
      form[d.key] = d.default ?? (d.type === 'number' ? undefined : '')
    })
  }

  watch(
    () => props.modelValue,
    (open) => {
      if (!open) return
      log.value = null
      defs.value = parseInputDefs(props.inputsJson)
      defs.value.forEach((d) => {
        form[d.key] = d.default ?? (d.type === 'number' ? undefined : '')
      })
      loadDefs()
    }
  )

  const parsed = computed<Record<string, any> | null>(() => {
    if (!log.value?.outputJson) return null
    try {
      return JSON.parse(log.value.outputJson)
    } catch {
      return { raw: log.value.outputJson }
    }
  })

  const reportUrl = computed(() => parsed.value?.vars?.lastReportUrl || '')
  const reportName = computed(() => parsed.value?.vars?.lastReportName || '')

  const statusText = (s: string) => ({ RUNNING: '执行中', SUCCESS: '成功', FAILED: '失败' })[s] || s
  const statusType = (s: string) =>
    ({ RUNNING: 'warning', SUCCESS: 'success', FAILED: 'danger' } as const)[s] || 'info'

  const pretty = (v: any) => {
    if (v === undefined || v === null) return '无'
    if (typeof v === 'string') return v
    try {
      return JSON.stringify(v, null, 2)
    } catch {
      return String(v)
    }
  }

  async function start() {
    if (!props.scriptId) return
    starting.value = true
    try {
      const payload: Record<string, any> = {}
      Object.entries(form).forEach(([k, v]) => {
        if (v !== '' && v !== undefined && v !== null) payload[k] = v
      })
      const logId = await runScript(props.scriptId, payload)
      emit('started', logId)
      log.value = { id: logId, status: 'RUNNING' } as AutomationRunLogItem
      poll(logId)
    } finally {
      starting.value = false
    }
  }

  function poll(logId: number) {
    stopTimer()
    timer = window.setInterval(async () => {
      try {
        const detail = await fetchRunLogDetail(logId)
        log.value = detail
        if (detail.status !== 'RUNNING') stopTimer()
      } catch {
        stopTimer()
      }
    }, 1200)
  }

  function stopTimer() {
    if (timer != null) {
      window.clearInterval(timer)
      timer = null
    }
  }

  function handleClosed() {
    stopTimer()
    log.value = null
  }

  onBeforeUnmount(stopTimer)
</script>

<style scoped lang="scss">
  .run-form__key {
    margin-left: 8px;
    color: var(--el-text-color-secondary);
    font-size: 12px;
    font-family: var(--el-font-family-mono, monospace);
  }

  .run-form__loading {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 0;
    color: var(--el-text-color-secondary);
    font-size: 13px;
  }

  .run-result {
    margin-top: 16px;
    border-top: 1px dashed var(--el-border-color);
    padding-top: 16px;

    &__head {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 10px;
    }

    &__meta {
      color: var(--el-text-color-secondary);
      font-size: 12px;
    }

    &__truncated {
      margin-left: 6px;
      font-weight: 400;
      font-size: 11px;
      color: var(--el-color-warning);
    }

    &__block + &__block {
      margin-top: 12px;
    }

    &__label {
      font-size: 13px;
      font-weight: 600;
      margin-bottom: 6px;
    }

    &__logs {
      max-height: 160px;
      overflow: auto;
      padding: 8px 10px;
      background: var(--el-fill-color-light);
      border-radius: 6px;
      font-size: 12px;
      line-height: 1.7;
    }

    &__json {
      margin: 0;
      max-height: 240px;
      overflow: auto;
      padding: 8px 10px;
      background: var(--el-fill-color-light);
      border-radius: 6px;
      font-size: 12px;
      line-height: 1.6;
      white-space: pre-wrap;
      word-break: break-all;
    }

    &__running {
      display: flex;
      align-items: center;
      gap: 8px;
      color: var(--el-text-color-secondary);
      font-size: 13px;
    }
  }
</style>
