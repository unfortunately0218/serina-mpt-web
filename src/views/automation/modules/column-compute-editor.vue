<template>
  <div class="compute">
    <div class="compute__bar">
      <span class="compute__label">怎么算</span>
      <ElSelect v-model="mode" size="small" style="width: 132px" @change="onModeChange">
        <ElOption label="直接取值" value="direct" />
        <ElOption label="加减乘除" value="calc" />
        <ElOption label="条件判断" value="condition" />
        <ElOption label="取整" value="round" />
        <ElOption label="随机数" value="random" />
        <ElOption label="高级公式" value="advanced" />
      </ElSelect>
      <span v-if="modelValue" class="compute__preview" :title="modelValue">已生成：{{ modelValue }}</span>
      <span v-else-if="mode !== 'direct'" class="compute__warn">补全下方选项后自动生成</span>
    </div>

    <div v-if="mode === 'direct'" class="compute__hint">
      直接导出上方“取值字段”的值；如需在此基础上加减、取整或加随机数，在下方“继续运算”添加即可。
    </div>

    <div v-else-if="mode === 'calc'" class="compute__row">
      <ElSelect
        v-model="calcA"
        size="small"
        filterable
        allow-create
        default-first-option
        placeholder="字段 A"
        style="width: 150px"
        @change="generate"
      >
        <ElOption v-for="f in fields" :key="f.key" :label="f.label" :value="f.key" />
      </ElSelect>
      <ElSelect v-model="calcOp" size="small" style="width: 96px" @change="generate">
        <ElOption label="加 ＋" value="+" />
        <ElOption label="减 －" value="-" />
        <ElOption label="乘 ×" value="*" />
        <ElOption label="除 ÷" value="/" />
        <ElOption label="取余 ％" value="%" />
      </ElSelect>
      <ElSelect
        v-model="calcB"
        size="small"
        filterable
        allow-create
        default-first-option
        placeholder="字段 B 或数字"
        style="width: 150px"
        @change="generate"
      >
        <ElOption v-for="f in fields" :key="f.key" :label="f.label" :value="f.key" />
      </ElSelect>
    </div>

    <div v-else-if="mode === 'condition'" class="compute__condition">
      <div class="compute__row">
        <span class="compute__text">如果</span>
        <ElSelect
          v-model="condField"
          size="small"
          filterable
          allow-create
          default-first-option
          placeholder="字段"
          style="width: 150px"
          @change="generate"
        >
          <ElOption v-for="f in fields" :key="f.key" :label="f.label" :value="f.key" />
        </ElSelect>
        <ElSelect v-model="condOp" size="small" style="width: 110px" @change="generate">
          <ElOption label="等于" value="==" />
          <ElOption label="不等于" value="!=" />
          <ElOption label="大于" value=">" />
          <ElOption label="大于等于" value=">=" />
          <ElOption label="小于" value="<" />
          <ElOption label="小于等于" value="<=" />
          <ElOption label="包含文字" value="contains" />
          <ElOption label="不包含" value="notContains" />
        </ElSelect>
      </div>
      <div class="compute__row">
        <span class="compute__text">比较值</span>
        <ElSelect
          v-model="condValue"
          size="small"
          filterable
          allow-create
          default-first-option
          placeholder="选择字段，或输入固定值"
          style="width: 230px"
          @change="generate"
        >
          <ElOption v-for="f in fields" :key="f.key" :label="`${f.label}（${f.key}）`" :value="`row.${f.key}`" />
        </ElSelect>
      </div>
      <div class="compute__row">
        <span class="compute__text">就显示</span>
        <ElSelect
          v-model="condThen"
          size="small"
          filterable
          allow-create
          default-first-option
          placeholder="选择字段，或输入固定内容"
          style="width: 230px"
          @change="generate"
        >
          <ElOption v-for="f in fields" :key="f.key" :label="`${f.label}（${f.key}）`" :value="`row.${f.key}`" />
        </ElSelect>
      </div>
      <div class="compute__row">
        <span class="compute__text">否则显示</span>
        <ElSelect
          v-model="condElse"
          size="small"
          filterable
          allow-create
          default-first-option
          placeholder="选择字段，或输入固定内容"
          style="width: 230px"
          @change="generate"
        >
          <ElOption v-for="f in fields" :key="f.key" :label="`${f.label}（${f.key}）`" :value="`row.${f.key}`" />
        </ElSelect>
      </div>
      <div class="compute__hint">比较值和显示内容都能直接选择原数据字段，也可以输入固定文字或数字。</div>
    </div>

    <div v-else-if="mode === 'round'" class="compute__row">
      <ElSelect
        v-model="roundField"
        size="small"
        filterable
        allow-create
        default-first-option
        placeholder="要对哪个字段取整"
        style="width: 170px"
        @change="generate"
      >
        <ElOption v-for="f in fields" :key="f.key" :label="f.label" :value="f.key" />
      </ElSelect>
      <ElSelect v-model="roundPre" size="small" style="width: 110px" @change="generate">
        <ElOption label="直接取整" value="" />
        <ElOption label="先除以" value="div" />
        <ElOption label="先乘以" value="mul" />
      </ElSelect>
      <ElInput
        v-if="roundPre"
        v-model="roundFactor"
        size="small"
        placeholder="数字，如 6"
        style="width: 110px"
        @input="generate"
      />
      <ElSelect v-model="roundMode" size="small" style="width: 120px" @change="generate">
        <ElOption label="四舍五入" value="round" />
        <ElOption label="向上取整" value="ceil" />
        <ElOption label="向下取整" value="floor" />
      </ElSelect>
    </div>

    <div v-else-if="mode === 'random'" class="compute__row">
      <span class="compute__text">每行生成</span>
      <ElInputNumber v-model="randMin" :controls="false" size="small" style="width: 110px" @change="generate" />
      <span class="compute__text">到</span>
      <ElInputNumber v-model="randMax" :controls="false" size="small" style="width: 110px" @change="generate" />
      <span class="compute__text">之间的随机整数（含两端）</span>
    </div>

    <div v-else class="compute__advanced">
      <CodeEditor :model-value="adv" height="140px" placeholder="高级公式，可用 row.字段名、index、vars、rand(最小值, 最大值)，例如 row.数量 / 6" @update:model-value="onAdvanced" />
      <div class="compute__hint">仅建议了解公式的用户使用；上面的“加减乘除 / 条件判断 / 取整 / 随机数”已覆盖大部分需求。</div>
    </div>

    <div class="compute__steps">
      <div class="compute__steps-head">
        <span class="compute__text">继续运算</span>
        <span class="compute__steps-desc">默认不处理；可连续添加多步，按顺序执行</span>
      </div>
      <div v-for="(step, si) in steps" :key="si" class="compute__row">
        <span class="compute__steps-index">{{ si + 1 }}</span>
        <ElSelect v-model="step.kind" size="small" style="width: 126px" @change="generate">
          <ElOption label="加 ＋" value="add" />
          <ElOption label="减 －" value="sub" />
          <ElOption label="乘 ×" value="mul" />
          <ElOption label="除 ÷" value="div" />
          <ElOption label="取余 ％" value="mod" />
          <ElOption label="加上随机数" value="rand" />
          <ElOption label="四舍五入" value="round" />
          <ElOption label="向上取整" value="ceil" />
          <ElOption label="向下取整" value="floor" />
        </ElSelect>
        <ElInput
          v-if="isOpKind(step.kind)"
          v-model="step.operand"
          size="small"
          placeholder="数字或字段名，如 2 或 price"
          style="width: 190px"
          @input="generate"
        />
        <template v-else-if="step.kind === 'rand'">
          <span class="compute__text">范围</span>
          <ElInputNumber v-model="step.min" :controls="false" size="small" style="width: 100px" @change="generate" />
          <span class="compute__text">到</span>
          <ElInputNumber v-model="step.max" :controls="false" size="small" style="width: 100px" @change="generate" />
        </template>
        <span v-else class="compute__text">对当前结果直接取整</span>
        <ElButton link type="danger" size="small" @click="removeStep(si)">删除</ElButton>
      </div>
      <ElButton size="small" text type="primary" @click="addStep">+ 添加继续运算</ElButton>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { onMounted, ref, watch } from 'vue'
  import { ElButton, ElInput, ElInputNumber, ElOption, ElSelect } from 'element-plus'
  import CodeEditor from '@/components/business/code-editor.vue'

  interface FieldOption {
    key: string
    label: string
  }

  type StepKind = 'add' | 'sub' | 'mul' | 'div' | 'mod' | 'rand' | 'round' | 'ceil' | 'floor'

  interface ComputeStep {
    kind: StepKind
    operand?: string
    min?: number
    max?: number
  }

  const props = defineProps<{
    modelValue: string
    fields: FieldOption[]
    baseKey?: string
  }>()

  const emit = defineEmits<{ (e: 'update:modelValue', v: string): void }>()

  type Mode = 'direct' | 'calc' | 'condition' | 'round' | 'random' | 'advanced'

  const mode = ref<Mode>('direct')
  const calcA = ref('')
  const calcOp = ref('*')
  const calcB = ref('')
  const condField = ref('')
  const condOp = ref('>')
  const condValue = ref('')
  const condThen = ref('')
  const condElse = ref('')
  const roundField = ref('')
  const roundPre = ref('')
  const roundFactor = ref('')
  const roundMode = ref('ceil')
  const randMin = ref<number | undefined>(1)
  const randMax = ref<number | undefined>(100)
  const adv = ref('')
  const steps = ref<ComputeStep[]>([])

  const unquote = (v: string) => v.trim().replace(/^['"]|['"]$/g, '')

  const OP_KINDS: StepKind[] = ['add', 'sub', 'mul', 'div', 'mod']
  const KIND_SYMBOL: Record<string, string> = {
    add: '+',
    sub: '-',
    mul: '*',
    div: '/',
    mod: '%'
  }
  const SYMBOL_KIND: Record<string, StepKind> = {
    '+': 'add',
    '-': 'sub',
    '*': 'mul',
    '/': 'div',
    '%': 'mod'
  }

  const isOpKind = (kind: StepKind) => OP_KINDS.includes(kind)

  const isStatementBody = (expr: string) =>
    /^(return|if|for|while|switch|try|let|const|var)\b/.test(expr.trimStart())

  const stripOuterCall = (expr: string, fn: string): string | null => {
    const prefix = `Math.${fn}(`
    if (!expr.startsWith(prefix) || !expr.endsWith(')')) return null
    return expr.slice(prefix.length, -1)
  }

  /** 从最外层向内拆出“继续运算”步骤，返回剩余的基础表达式（不改动当前步骤） */
  function peelSteps(raw: string): { base: string; steps: ComputeStep[] } {
    let cur = (raw || '').trim()
    const iife = cur.match(/^\(function\s*\(\)\s*\{\s*([\s\S]*?)\s*\}\)\(\)$/)
    if (iife) cur = iife[1].trim()
    if (!cur || isStatementBody(cur)) {
      return { base: cur, steps: [] }
    }
    const collected: ComputeStep[] = []
    let guard = 0
    while (cur && guard++ < 15) {
      let m = cur.match(/^\((.*)\)\s*\+\s*rand\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\)$/s)
      if (m) {
        collected.push({ kind: 'rand', min: Number(m[2]), max: Number(m[3]) })
        cur = m[1].trim()
        continue
      }
      let peeled = false
      for (const fn of ['round', 'ceil', 'floor']) {
        const body = stripOuterCall(cur, fn)
        if (body !== null) {
          collected.push({ kind: fn as StepKind })
          cur = body.trim()
          peeled = true
          break
        }
      }
      if (peeled) continue
      m = cur.match(/^\((.*)\)\s*([+\-*/%])\s*(row\.[A-Za-z_$][\w$]*|-?[\d.]+)$/s)
      if (m) {
        collected.push({ kind: SYMBOL_KIND[m[2]], operand: m[3] })
        cur = m[1].trim()
        continue
      }
      break
    }
    return { base: cur, steps: collected.reverse() }
  }

  /** 解析“条件判断 + 继续运算/取整”的链式表达式 */
  function parseCondition(expr: string): boolean {
    const contains = expr.match(
      /^(!?)String\(row\.([A-Za-z_$][\w$]*)\s*\?\?\s*''\)\.includes\((.*)\)\s*\?\s*(.+?)\s*:\s*(.+)$/s
    )
    if (contains) {
      const needleMatch = contains[3].match(/^String\(row\.([A-Za-z_$][\w$]*)\s*\?\?\s*''\)$/)
      mode.value = 'condition'
      condField.value = contains[2]
      condOp.value = contains[1] ? 'notContains' : 'contains'
      condValue.value = needleMatch ? `row.${needleMatch[1]}` : unquote(contains[3])
      condThen.value = unquote(contains[4])
      condElse.value = unquote(contains[5])
      return true
    }
    const m = expr.match(/^row\.([A-Za-z_$][\w$]*)\s*(>=|<=|==|!=|>|<)\s*(.+?)\s*\?\s*(.+?)\s*:\s*(.+)$/s)
    if (!m) return false
    mode.value = 'condition'
    condField.value = m[1]
    condOp.value = m[2]
    condValue.value = unquote(m[3])
    condThen.value = unquote(m[4])
    condElse.value = unquote(m[5])
    return true
  }

  function parse(raw: string) {
    if (!raw || !raw.trim()) {
      mode.value = 'direct'
      return
    }
    const peeled = peelSteps(raw)
    steps.value = peeled.steps
    const expr = peeled.base
    if (!expr) {
      mode.value = 'direct'
      return
    }
    let m = expr.match(/^Math\.(round|ceil|floor)\(row\.([A-Za-z_$][\w$]*)(?:\s*([*/])\s*([\d.]+))?\)$/)
    if (m) {
      mode.value = 'round'
      roundMode.value = m[1]
      roundField.value = m[2]
      roundPre.value = m[3] === '/' ? 'div' : m[3] === '*' ? 'mul' : ''
      roundFactor.value = m[4] || ''
      return
    }
    m = expr.match(/^Math\.(round|ceil|floor)\(row\.([A-Za-z_$][\w$]*)\s*([+\-*/%])\s*(?:row\.([A-Za-z_$][\w$]*)|(-?[\d.]+))\)$/)
    if (m) {
      mode.value = 'calc'
      calcA.value = m[2]
      calcOp.value = m[3]
      calcB.value = m[4] || m[5] || ''
      return
    }
    m = expr.match(/^row\.([A-Za-z_$][\w$]*)\s*([+\-*/%])\s*(?:row\.([A-Za-z_$][\w$]*)|(-?[\d.]+))$/)
    if (m) {
      mode.value = 'calc'
      calcA.value = m[1]
      calcOp.value = m[2]
      calcB.value = m[3] || m[4] || ''
      return
    }
    m = expr.match(/^row\.([A-Za-z_$][\w$]*)$/)
    if (m) {
      mode.value = 'direct'
      return
    }
    m = expr.match(/^rand\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\)$/)
    if (m) {
      mode.value = 'random'
      randMin.value = Number(m[1])
      randMax.value = Number(m[2])
      return
    }
    if (parseCondition(expr)) return
    mode.value = 'advanced'
    adv.value = expr
  }

  function literal(v: string): string {
    const t = (v ?? '').trim()
    if (!t) return "''"
    if (/^-?\d+(\.\d+)?$/.test(t)) return t
    if (/^['"].*['"]$/.test(t)) return t
    return `'${t.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`
  }

  const isRowRef = (v: string) => /^row\.[A-Za-z_$][\w$]*$/.test((v ?? '').trim())

  /** 条件里的值：字段引用原样输出，其余按数字/文本处理 */
  function valueExpr(v: string): string {
    const t = (v ?? '').trim()
    if (!t) return "''"
    if (isRowRef(t)) return t
    return literal(t)
  }

  function operand(v: string): string {
    const t = (v ?? '').trim()
    if (!t) return ''
    if (/^-?\d+(\.\d+)?$/.test(t)) return t
    if (t.startsWith('row.')) return t
    if (/^[A-Za-z_$][\w$]*$/.test(t)) return `row.${t}`
    return t
  }

  function baseExpr(): string {
    if (mode.value === 'calc') {
      if (!calcA.value || !calcB.value) return ''
      return `row.${calcA.value} ${calcOp.value} ${operand(calcB.value)}`
    }
    if (mode.value === 'condition') {
      if (!condField.value || (condThen.value === '' && condElse.value === '')) return ''
      const left = `row.${condField.value}`
      let cmp: string
      if (condOp.value === 'contains' || condOp.value === 'notContains') {
        const needle = isRowRef(condValue.value)
          ? `String(${condValue.value.trim()} ?? '')`
          : literal(condValue.value)
        cmp = `String(${left} ?? '').includes(${needle})`
        if (condOp.value === 'notContains') cmp = `!${cmp}`
      } else {
        cmp = `${left} ${condOp.value} ${valueExpr(condValue.value)}`
      }
      return `${cmp} ? ${valueExpr(condThen.value)} : ${valueExpr(condElse.value)}`
    }
    if (mode.value === 'round') {
      if (!roundField.value) return ''
      let base = `row.${roundField.value}`
      if (roundPre.value && roundFactor.value.trim()) {
        base += ` ${roundPre.value === 'div' ? '/' : '*'} ${roundFactor.value.trim()}`
      }
      return `Math.${roundMode.value}(${base})`
    }
    if (mode.value === 'random') {
      const lo = randMin.value
      const hi = randMax.value
      if (lo == null || hi == null || !Number.isFinite(lo) || !Number.isFinite(hi)) return ''
      return `rand(${Math.min(lo, hi)}, ${Math.max(lo, hi)})`
    }
    if (mode.value === 'advanced') {
      const v = adv.value.trim()
      if (!v) return ''
      return steps.value.length && isStatementBody(v) ? `(function () { ${v} })()` : v
    }
    // 直接取值：只有追加了继续运算时才需要显式引用字段
    const key = (props.baseKey || '').trim()
    return steps.value.length && key ? `row.${key}` : ''
  }

  function applySteps(expr: string): string {
    let out = expr
    for (const step of steps.value) {
      if (step.kind === 'rand') {
        const lo = step.min
        const hi = step.max
        if (lo == null || hi == null || !Number.isFinite(lo) || !Number.isFinite(hi)) continue
        out = `(${out}) + rand(${Math.min(lo, hi)}, ${Math.max(lo, hi)})`
      } else if (step.kind === 'round' || step.kind === 'ceil' || step.kind === 'floor') {
        out = `Math.${step.kind}(${out})`
      } else {
        const right = operand(step.operand || '')
        if (!right) continue
        out = `(${out}) ${KIND_SYMBOL[step.kind]} ${right}`
      }
    }
    return out
  }

  function generate() {
    const base = baseExpr()
    emit('update:modelValue', base ? applySteps(base) : '')
  }

  function addStep() {
    steps.value.push({ kind: 'add', operand: '', min: 1, max: 10 })
    generate()
  }

  function removeStep(index: number) {
    steps.value.splice(index, 1)
    generate()
  }

  function onModeChange(next: Mode) {
    // 高级公式只编辑基础表达式，继续运算仍在下方统一追加
    if (next === 'advanced') adv.value = peelSteps(props.modelValue || '').base
    generate()
  }

  function onAdvanced(v: string) {
    adv.value = v
    generate()
  }

  watch(
    () => props.baseKey,
    () => {
      if (mode.value === 'direct' && steps.value.length) generate()
    }
  )

  onMounted(() => parse(props.modelValue))
</script>

<style scoped lang="scss">
  .compute {
    margin-top: 8px;
    padding: 8px 10px;
    border-radius: 6px;
    background: var(--el-fill-color-lighter);

    &__bar {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    &__label {
      font-size: 12px;
      color: var(--el-text-color-regular);
    }

    &__preview {
      font-size: 11px;
      color: var(--el-text-color-secondary);
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    &__warn {
      font-size: 11px;
      color: var(--el-color-warning);
    }

    &__row {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
      margin-top: 8px;
    }

    &__condition .compute__row + .compute__row {
      margin-top: 6px;
    }

    &__text {
      font-size: 12px;
      color: var(--el-text-color-regular);
    }

    &__hint {
      margin-top: 6px;
      font-size: 11px;
      line-height: 1.5;
      color: var(--el-text-color-secondary);
    }

    &__advanced {
      margin-top: 8px;
    }

    &__steps {
      margin-top: 10px;
      padding-top: 8px;
      border-top: 1px dashed var(--el-border-color);
    }

    &__steps-head {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    &__steps-desc {
      font-size: 11px;
      color: var(--el-text-color-secondary);
    }

    &__steps-index {
      width: 16px;
      height: 16px;
      flex-shrink: 0;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      font-size: 11px;
      color: var(--el-text-color-secondary);
      background: var(--el-fill-color);
    }
  }
</style>
