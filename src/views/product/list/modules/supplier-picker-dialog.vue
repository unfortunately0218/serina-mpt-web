<template>
  <ElDialog
    v-model="visible"
    :title="$t('page.productList.supplierPickerTitle')"
    width="760px"
    append-to-body
    destroy-on-close
    class="supplier-picker-dialog"
  >
    <div class="supplier-picker">
      <div class="supplier-picker__letters">
        <button
          v-for="letter in LETTERS"
          :key="letter"
          type="button"
          class="letter-btn"
          :class="{ 'is-disabled': !availableLetters.has(letter) }"
          :disabled="!availableLetters.has(letter)"
          @click="scrollTo(letter)"
        >
          {{ letter }}
        </button>
      </div>

      <div class="supplier-picker__main">
        <ElInput
          v-model="keyword"
          clearable
          :placeholder="$t('page.productList.supplierSearchPlaceholder')"
          class="supplier-picker__search"
        />

        <div ref="listRef" class="supplier-picker__list">
          <ElCheckboxGroup v-model="draft" class="supplier-picker__group">
            <template v-for="group in groups" :key="group.letter">
              <div class="supplier-group__head" :data-letter="group.letter">
                {{ group.letter }}
              </div>
              <div class="supplier-group__body">
                <div v-for="item in group.items" :key="item.name" class="supplier-item">
                  <ElCheckbox :label="item.name">
                    <span class="supplier-item__name">{{ item.name }}</span>
                    <span v-if="item.codes.length" class="supplier-item__codes">
                      {{ item.codes.join(' / ') }}
                    </span>
                  </ElCheckbox>
                </div>
              </div>
            </template>
          </ElCheckboxGroup>

          <ElEmpty
            v-if="!groups.length"
            :description="$t('page.productList.supplierEmpty')"
            :image-size="72"
          />
        </div>
      </div>
    </div>

    <template #footer>
      <div class="supplier-picker__footer">
        <span class="supplier-picker__count">
          {{ $t('page.productList.supplierSelected', { count: draft.length }) }}
        </span>
        <div>
          <ElButton :disabled="!draft.length" @click="draft = []">
            {{ $t('page.productList.supplierClear') }}
          </ElButton>
          <ElButton @click="visible = false">{{ $t('page.common.cancel') }}</ElButton>
          <ElButton type="primary" @click="confirm">
            {{ $t('page.common.confirm') }}
          </ElButton>
        </div>
      </div>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import { ElButton, ElCheckbox, ElCheckboxGroup, ElDialog, ElEmpty, ElInput } from 'element-plus'
  import type { ProductSupplierOption } from '@/api/product'

  const props = defineProps<{
    visible: boolean
    modelValue: string[]
    options: ProductSupplierOption[]
  }>()

  const emit = defineEmits<{
    (e: 'update:visible', v: boolean): void
    (e: 'update:modelValue', v: string[]): void
  }>()

  const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', '#']
  const visible = computed({
    get: () => props.visible,
    set: (v: boolean) => emit('update:visible', v)
  })

  const draft = ref<string[]>([])
  const keyword = ref('')
  const listRef = ref<HTMLElement>()

  const normalizedOptions = computed(() =>
    props.options.map((item) => ({
      ...item,
      initial: LETTERS.includes(item.initial) ? item.initial : '#',
      codes: item.codes || []
    }))
  )

  const filteredOptions = computed(() => {
    const query = keyword.value.trim().toLowerCase()
    if (!query) return normalizedOptions.value
    return normalizedOptions.value.filter(
      (item) =>
        item.name.toLowerCase().includes(query) ||
        item.codes.some((code) => code.toLowerCase().includes(query))
    )
  })

  const groups = computed(() => {
    const map = new Map<string, ProductSupplierOption[]>()
    filteredOptions.value.forEach((item) => {
      const list = map.get(item.initial) || []
      list.push(item)
      map.set(item.initial, list)
    })
    return LETTERS.filter((letter) => map.has(letter)).map((letter) => ({
      letter,
      items: map.get(letter) || []
    }))
  })

  const availableLetters = computed(() => new Set(groups.value.map((group) => group.letter)))

  const scrollTo = (letter: string) => {
    if (!availableLetters.value.has(letter)) return
    listRef.value
      ?.querySelector<HTMLElement>(`[data-letter="${letter}"]`)
      ?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }

  const confirm = () => {
    emit('update:modelValue', [...draft.value])
    visible.value = false
  }

  watch(
    () => props.visible,
    (open) => {
      if (!open) return
      draft.value = [...(props.modelValue || [])]
      keyword.value = ''
      nextTick(() => {
        if (listRef.value) listRef.value.scrollTop = 0
      })
    }
  )
</script>

<style lang="scss" scoped>
  .supplier-picker {
    display: flex;
    gap: 14px;
    height: 460px;
  }

  .supplier-picker__letters {
    display: grid;
    flex: 0 0 58px;
    grid-template-columns: repeat(2, 1fr);
    align-content: start;
    gap: 2px 4px;
    padding: 4px 4px 4px 0;
    border-right: 1px solid var(--el-border-color-lighter);
  }

  .letter-btn {
    height: 22px;
    padding: 0;
    font-size: 12px;
    line-height: 22px;
    color: var(--el-color-primary);
    background: transparent;
    border: 0;
    border-radius: 3px;
    cursor: pointer;

    &:hover {
      background: var(--el-fill-color-light);
    }

    &.is-disabled {
      color: var(--el-text-color-disabled);
      cursor: default;
      background: transparent;
    }
  }

  .supplier-picker__main {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
  }

  .supplier-picker__search {
    margin-bottom: 8px;
  }

  .supplier-picker__list {
    flex: 1;
    overflow-y: auto;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: 6px;
  }

  .supplier-picker__group {
    display: block;
  }

  .supplier-group__head {
    position: sticky;
    top: 0;
    z-index: 1;
    padding: 4px 12px;
    font-size: 12px;
    font-weight: 600;
    color: var(--el-text-color-secondary);
    background: var(--el-fill-color-light);
  }

  .supplier-group__body {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
    gap: 0 8px;
    padding: 2px 8px 4px;
  }

  .supplier-item {
    padding: 3px 4px;
    border-radius: 4px;

    &:hover {
      background: var(--el-fill-color-lighter);
    }
  }

  .supplier-item__name {
    color: var(--el-text-color-primary);
    white-space: normal;
    word-break: break-word;
  }

  .supplier-item__codes {
    display: block;
    margin-left: 0;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .supplier-item :deep(.el-checkbox) {
    height: auto;
    min-height: 22px;
    align-items: flex-start;
  }

  .supplier-item :deep(.el-checkbox__label) {
    display: block;
    padding-top: 1px;
    line-height: 1.4;
    white-space: normal;
  }

  .supplier-picker__footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .supplier-picker__count {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
</style>
