<template>
  <div class="filter-row">
    <div class="filter-row__line">
      <ElSelect
        v-model="condition.field"
        placeholder="字段"
        size="small"
        style="width: 96px"
        @change="onFieldChange"
      >
        <ElOption v-for="f in filters" :key="f.key" :label="f.label" :value="f.key" />
      </ElSelect>
      <ElSelect v-model="condition.op" size="small" style="width: 72px">
        <ElOption v-for="op in meta?.ops || ['eq']" :key="op" :label="opLabel(op)" :value="op" />
      </ElSelect>
      <ElSelect v-model="condition.mode" size="small" style="width: 92px">
        <ElOption label="固定值" value="fixed" />
        <ElOption label="运行时输入" value="input" />
        <ElOption label="脚本计算" value="script" />
      </ElSelect>
      <ElButton link type="danger" size="small" @click="emit('remove')">移除</ElButton>
    </div>

    <div class="filter-row__value">
      <span v-if="isNullOp" class="filter-row__hint">无需填写筛选值</span>
      <template v-else-if="condition.mode === 'fixed'">
        <template v-if="condition.op === 'between'">
          <ElDatePicker
            v-if="meta?.type === 'date'"
            :model-value="asArray(condition.value)"
            type="daterange"
            value-format="YYYY-MM-DD"
            start-placeholder="开始"
            end-placeholder="结束"
            size="small"
            style="width: 240px"
            @update:model-value="(v: any) => (condition.value = v)"
          />
          <template v-else>
            <ElInputNumber
              v-if="meta?.type === 'number'"
              :model-value="at(condition.value, 0)"
              :controls="false"
              placeholder="最小值"
              size="small"
              style="width: 100px"
              @update:model-value="(v: any) => setAt(condition.value, 0, v)"
            />
            <ElInput v-else v-model="betweenParts.a" placeholder="起始" size="small" style="width: 110px" />
            <span class="filter-row__sep">~</span>
            <ElInputNumber
              v-if="meta?.type === 'number'"
              :model-value="at(condition.value, 1)"
              :controls="false"
              placeholder="最大值"
              size="small"
              style="width: 100px"
              @update:model-value="(v: any) => setAt(condition.value, 1, v)"
            />
            <ElInput v-else v-model="betweenParts.b" placeholder="结束" size="small" style="width: 110px" />
          </template>
        </template>
        <ElDatePicker
          v-else-if="meta?.type === 'date'"
          v-model="condition.value"
          type="date"
          value-format="YYYY-MM-DD"
          size="small"
          style="width: 150px"
        />
        <template v-else-if="meta?.type === 'number'">
          <ElInput
            v-if="listOp"
            v-model="condition.value"
            type="textarea"
            :autosize="{ minRows: 1, maxRows: 4 }"
            placeholder="多个数值用逗号或换行分隔"
            size="small"
          />
          <ElInputNumber
            v-else
            v-model="condition.value"
            :controls="false"
            placeholder="数值"
            size="small"
            style="width: 120px"
          />
        </template>
        <ElInput
          v-else
          v-model="condition.value"
          type="textarea"
          :autosize="{ minRows: 1, maxRows: 5 }"
          :placeholder="valuePlaceholder"
          size="small"
        />
      </template>
      <template v-else-if="condition.mode === 'input'">
        <ElInput
          v-model="condition.inputKey"
          placeholder="运行时参数名，如 osn"
          size="small"
          style="width: 170px"
        />
        <span class="filter-row__hint">参数值同样支持多个（逗号或换行分隔）</span>
      </template>
      <ElInput
        v-else
        v-model="condition.code"
        type="textarea"
        :rows="2"
        placeholder="JS 表达式，可用 params / vars，返回字符串或数组，例如 return params.osnList"
        size="small"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
  import { computed } from 'vue'
  import {
    ElButton,
    ElDatePicker,
    ElInput,
    ElInputNumber,
    ElOption,
    ElSelect
  } from 'element-plus'
  import type { AutomationDatasetFilter } from '@/api/automation'

  const props = defineProps<{
    condition: Record<string, any>
    filters: AutomationDatasetFilter[]
  }>()
  const emit = defineEmits<{ (e: 'remove'): void }>()

  const meta = computed(() => props.filters.find((f) => f.key === props.condition.field))
  const isNullOp = computed(() => ['is_null', 'is_not_null'].includes(props.condition.op))
  const listOp = computed(() => ['in', 'not_in'].includes(props.condition.op))
  const valuePlaceholder = computed(() => {
    if (props.condition.op === 'like') return '关键词，多个用逗号或换行分隔（任一命中）'
    if (props.condition.op === 'not_like') return '关键词，多个用逗号或换行分隔（全部排除）'
    return '筛选值，多个用逗号或换行分隔（任一匹配）'
  })

  const opLabel = (op: string) =>
    ({
      eq: '等于',
      ne: '不等于',
      like: '包含',
      not_like: '不包含',
      in: '属于',
      not_in: '不属于',
      between: '区间',
      gte: '≥',
      lte: '≤',
      gt: '>',
      lt: '<',
      is_null: '为空',
      is_not_null: '不为空'
    })[op] || op

  function onFieldChange() {
    const m = meta.value
    if (m && !m.ops.includes(props.condition.op)) props.condition.op = m.ops[0] || 'eq'
    props.condition.value = ''
  }

  const asArray = (v: any): string[] => (Array.isArray(v) ? v : [])
  const at = (v: any, i: number) => (Array.isArray(v) ? v[i] : undefined)
  function setAt(target: any, i: number, v: any) {
    const arr = Array.isArray(target.value) ? [...target.value] : []
    arr[i] = v
    target.value = arr
  }

  // between 文本输入需要稳定的对象引用，直接改数组
  const betweenCache = new WeakMap<any, { a: any; b: any }>()
  const betweenParts = computed(() => {
    const f = props.condition
    let pair = betweenCache.get(f)
    if (!pair) {
      pair = {
        get a() {
          return Array.isArray(f.value) ? f.value[0] : ''
        },
        set a(v: any) {
          setAt(f, 0, v)
        },
        get b() {
          return Array.isArray(f.value) ? f.value[1] : ''
        },
        set b(v: any) {
          setAt(f, 1, v)
        }
      }
      betweenCache.set(f, pair)
    }
    return pair
  })
</script>

<style scoped lang="scss">
  .filter-row {
    width: 100%;
    padding: 8px;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: 6px;

    &__line {
      display: flex;
      gap: 6px;
      align-items: center;
      flex-wrap: wrap;
    }

    &__value {
      margin-top: 6px;
      display: flex;
      gap: 6px;
      align-items: flex-start;
      flex-wrap: wrap;
    }

    &__sep {
      color: var(--el-text-color-secondary);
      line-height: 24px;
    }

    &__hint {
      color: var(--el-text-color-secondary);
      font-size: 11px;
      line-height: 24px;
    }

    :deep(.el-textarea__inner) {
      font-size: 12px;
      line-height: 1.5;
    }
  }
</style>
