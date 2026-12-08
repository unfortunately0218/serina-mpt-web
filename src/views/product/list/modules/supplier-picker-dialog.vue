<template>
  <ElDialog
    v-model="visible"
    :title="$t('page.productList.supplierPickerTitle')"
    width="min(1100px, 94vw)"
    append-to-body
    destroy-on-close
    align-center
    class="supplier-picker-dialog"
  >
    <template #header>
      <div class="picker-head">
        <span class="picker-head__title">
          {{ $t('page.productList.supplierPickerTitle') }}
        </span>
        <ElInput
          v-model="keyword"
          clearable
          :placeholder="$t('page.productList.supplierSearchPlaceholder')"
          class="picker-head__search"
        >
          <template #prefix>
            <Icon icon="ri:search-line" width="15" />
          </template>
        </ElInput>
      </div>
    </template>

    <div class="supplier-picker">
      <div class="picker-toolbar">
        <ElCheckbox
          :model-value="allSelected"
          :indeterminate="partiallySelected"
          @change="toggleSelectAll"
        >
          {{ $t('page.productList.supplierSelectAll') }}
        </ElCheckbox>
        <ElButton link type="primary" size="small" @click="invertVisible">
          {{ $t('page.productList.supplierInvert') }}
        </ElButton>
        <ElButton link size="small" class="picker-toolbar__clear" @click="draft = []">
          {{ $t('page.productList.supplierClear') }}
        </ElButton>
        <span class="picker-toolbar__divider" />
        <ElCheckbox :model-value="unsetSelected" @change="toggleUnset">
          {{ $t('page.productList.supplierUnset') }}
        </ElCheckbox>
      </div>

      <div class="picker-body">
        <div ref="listRef" class="picker-list">
          <ElCheckboxGroup v-model="draft" class="picker-group">
            <template v-for="group in groups" :key="group.letter">
              <div class="picker-group__head" :data-letter="group.letter">
                {{ group.letter }}
              </div>
              <div class="picker-group__body">
                <ElCheckbox
                  v-for="item in group.items"
                  :key="item.name"
                  :label="item.name"
                  class="picker-item"
                  :title="itemTitle(item)"
                >
                  <span class="picker-item__name">{{ item.name }}</span>
                  <span v-if="item.codes.length" class="picker-item__codes">
                    {{ item.codes.join(' / ') }}
                  </span>
                </ElCheckbox>
              </div>
            </template>
          </ElCheckboxGroup>

          <ElEmpty
            v-if="!groups.length"
            :description="$t('page.productList.supplierEmpty')"
            :image-size="72"
          />
        </div>

        <div class="picker-rail">
          <button
            v-for="letter in LETTERS"
            :key="letter"
            type="button"
            class="picker-rail__btn"
            :class="{ 'is-disabled': !availableLetters.has(letter) }"
            :disabled="!availableLetters.has(letter)"
            @click="scrollTo(letter)"
          >
            {{ letter }}
          </button>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="picker-footer">
        <ElButton @click="visible = false">{{ $t('page.common.cancel') }}</ElButton>
        <ElButton type="primary" @click="confirm">{{ $t('page.common.confirm') }}</ElButton>
      </div>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import { Icon } from '@iconify/vue'
  import { ElButton, ElCheckbox, ElCheckboxGroup, ElDialog, ElEmpty, ElInput } from 'element-plus'
  import { SUPPLIER_UNSET as UNSET, type ProductSupplierOption } from '@/api/product'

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

  const visibleNames = computed(() => filteredOptions.value.map((item) => item.name))
  const selectedVisibleCount = computed(
    () => visibleNames.value.filter((name) => draft.value.includes(name)).length
  )
  const allSelected = computed(
    () => visibleNames.value.length > 0 && selectedVisibleCount.value === visibleNames.value.length
  )
  const partiallySelected = computed(
    () => selectedVisibleCount.value > 0 && !allSelected.value
  )
  const unsetSelected = computed(() => draft.value.includes(UNSET))

  const toggleSelectAll = (checked: boolean | string | number) => {
    const selected = new Set(draft.value)
    visibleNames.value.forEach((name) => {
      if (checked) selected.add(name)
      else selected.delete(name)
    })
    draft.value = [...selected]
  }

  const invertVisible = () => {
    const selected = new Set(draft.value)
    visibleNames.value.forEach((name) => {
      if (selected.has(name)) selected.delete(name)
      else selected.add(name)
    })
    draft.value = [...selected]
  }

  const toggleUnset = (checked: boolean | string | number) => {
    const selected = draft.value.filter((name) => name !== UNSET)
    draft.value = checked ? [...selected, UNSET] : selected
  }

  const itemTitle = (item: ProductSupplierOption) =>
    item.codes.length ? `${item.name}（${item.codes.join(' / ')}）` : item.name

  const scrollTo = (letter: string) => {
    if (!availableLetters.value.has(letter)) return
    listRef.value
      ?.querySelector<HTMLElement>(`[data-letter="${letter}"]`)
      ?.scrollIntoView({ block: 'start' })
  }

  const confirm = () => {
    emit('update:modelValue', [...draft.value])
    visible.value = false
  }

  watch(keyword, () => {
    if (listRef.value) listRef.value.scrollTop = 0
  })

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
  .picker-head {
    display: flex;
    align-items: center;
    gap: 16px;
    padding-right: 28px;
  }

  .picker-head__title {
    font-size: 15px;
    font-weight: 600;
    color: var(--shell-text);
    letter-spacing: -0.01em;
  }

  .picker-head__search {
    width: 260px;
    max-width: 42%;
    margin-left: auto;
  }

  .supplier-picker {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .picker-toolbar {
    display: flex;
    align-items: center;
    gap: 16px;
    min-height: 28px;

    :deep(.el-checkbox) {
      height: 24px;
      margin-right: 0;
      font-size: 13px;
    }

    :deep(.el-button) {
      font-size: 13px;
    }
  }

  .picker-toolbar__clear {
    color: var(--el-text-color-regular);
  }

  .picker-toolbar__divider {
    width: 1px;
    height: 14px;
    background: var(--shell-border);
  }

  .picker-body {
    display: flex;
    gap: 10px;
  }

  .picker-list {
    position: relative;
    flex: 1;
    height: clamp(340px, 56vh, 560px);
    padding: 2px 10px 8px 4px;
    overflow-y: auto;
    border: 1px solid var(--shell-border);
    border-radius: 12px;
  }

  .picker-group {
    display: block;
  }

  .picker-group__head {
    padding: 10px 4px 4px;
    font-size: 12px;
    font-weight: 600;
    color: var(--shell-text-secondary);
    letter-spacing: 0.02em;

    &:first-child {
      padding-top: 2px;
    }
  }

  .picker-group__body {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 0 14px;
  }

  .picker-item {
    display: flex;
    align-items: center;
    min-width: 0;
    height: 30px;
    margin-right: 0;
    border-radius: 7px;

    &:hover {
      background: var(--shell-hover);
    }

    :deep(.el-checkbox__label) {
      display: flex;
      align-items: baseline;
      gap: 6px;
      min-width: 0;
      padding-left: 8px;
      font-size: 13px;
      color: var(--shell-text);
    }

    :deep(.el-checkbox__input) {
      flex-shrink: 0;
    }
  }

  .picker-item__name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .picker-item__codes {
    flex-shrink: 1;
    overflow: hidden;
    font-size: 11.5px;
    color: var(--el-text-color-placeholder);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .picker-rail {
    display: flex;
    flex: 0 0 20px;
    flex-direction: column;
    align-items: center;
    height: clamp(340px, 56vh, 560px);
    padding: 2px 0;
    overflow: hidden;
  }

  .picker-rail__btn {
    flex: 0 0 auto;
    width: 20px;
    height: 16px;
    padding: 0;
    font-size: 11px;
    line-height: 16px;
    color: var(--shell-text-secondary);
    background: transparent;
    border: 0;
    border-radius: 5px;
    cursor: pointer;
    transition: background 0.12s ease;

    &:hover {
      color: var(--shell-text);
      background: var(--shell-hover);
    }

    &.is-disabled {
      color: var(--el-text-color-disabled);
      cursor: default;
      background: transparent;
    }
  }

  .picker-footer {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }

  @media (width <= 900px) {
    .picker-group__body {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  @media (width <= 680px) {
    .picker-head__search {
      width: 180px;
    }

    .picker-group__body {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .picker-rail {
      display: none;
    }
  }
</style>
