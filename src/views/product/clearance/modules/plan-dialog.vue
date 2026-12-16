<!-- 创建 / 编辑清仓计划：名称、审批人、批量选款 -->
<template>
  <ElDialog
    v-model="visible"
    :title="isEdit ? $t('page.productClearance.editTitle') : $t('page.productClearance.createTitle')"
    width="820px"
    :close-on-click-modal="false"
    append-to-body
    destroy-on-close
  >
    <div v-loading="loading" class="plan-form">
      <ElForm label-position="top">
        <ElFormItem :label="$t('page.productClearance.planName')" required>
          <ElInput
            v-model="form.name"
            maxlength="64"
            show-word-limit
            :placeholder="$t('page.productClearance.planNamePlaceholder')"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.productClearance.planRemark')">
          <ElInput
            v-model="form.remark"
            type="textarea"
            :rows="2"
            maxlength="500"
            show-word-limit
            :placeholder="$t('page.productClearance.planRemarkPlaceholder')"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.productClearance.approvers')" required>
          <ElSelect
            v-model="form.approverUsernames"
            multiple
            filterable
            remote
            reserve-keyword
            :remote-method="searchUsers"
            :loading="userLoading"
            :placeholder="$t('page.productClearance.approversPlaceholder')"
            style="width: 100%"
          >
            <ElOption
              v-for="user in approverOptions"
              :key="user.username"
              :label="userLabel(user)"
              :value="user.username"
            >
              <div class="approver-option">
                <span class="approver-option__name">{{ approverName(user) }}</span>
                <ElTag
                  v-if="user.shopAlias"
                  size="small"
                  type="info"
                  effect="plain"
                  class="approver-option__tag"
                  :title="user.shopAlias"
                >
                  {{ user.shopAlias }}
                </ElTag>
              </div>
            </ElOption>
          </ElSelect>
          <div class="form-hint">{{ $t('page.productClearance.approversHint') }}</div>
        </ElFormItem>
        <ElFormItem :label="$t('page.productClearance.styles')" required>
          <div class="style-select">
            <div class="style-select__head">
              <span class="style-count">
                {{ $t('page.productClearance.selectedStyles', { count: selectedList.length }) }}
              </span>
              <ElButton size="small" type="primary" plain @click="openPicker">
                {{ $t('page.productClearance.chooseStyles') }}
              </ElButton>
            </div>
            <div v-if="selectedList.length" class="style-tags">
              <ElTag
                v-for="item in visibleSelected"
                :key="optionKey(item)"
                closable
                size="small"
                :title="`${item.styleName}（${item.osn} / ${item.color || '-'}）`"
                @close="removeStyle(optionKey(item))"
              >
                {{ item.color ? `${item.color} · ${item.msn || item.osn}` : (item.msn || item.osn) }}
              </ElTag>
              <ElTag v-if="selectedList.length > MAX_VISIBLE_SELECTED" type="info" size="small">
                +{{ selectedList.length - MAX_VISIBLE_SELECTED }}
              </ElTag>
            </div>
            <ElEmpty
              v-else
              :description="$t('page.productClearance.noStyles')"
              :image-size="64"
            />
          </div>
        </ElFormItem>
      </ElForm>

      <ElAlert
        type="info"
        :closable="false"
        show-icon
        class="plan-alert"
        :title="$t('page.productClearance.createHint')"
      />
    </div>

    <template #footer>
      <ElButton @click="visible = false">{{ $t('page.common.cancel') }}</ElButton>
      <ElButton type="primary" :loading="saving" @click="handleSave">
        {{ $t('page.common.save') }}
      </ElButton>
    </template>

    <StylePickerDialog
      v-model:visible="pickerVisible"
      :selected="selectedList"
      :exclude-plan-id="planId"
      @confirm="onPickerConfirm"
    />
  </ElDialog>
</template>

<script setup lang="ts">
  import {
    ElAlert,
    ElButton,
    ElDialog,
    ElEmpty,
    ElForm,
    ElFormItem,
    ElInput,
    ElMessage,
    ElOption,
    ElSelect,
    ElTag
  } from 'element-plus'
  import {
    createClearancePlan,
    fetchClearancePlanDetail,
    updateClearancePlan,
    type ClearancePlan,
    type ClearanceStyleOption
  } from '@/api/clearance'
  import { fetchUserPage } from '@/api/user'
  import StylePickerDialog from './style-picker-dialog.vue'
  import { useI18n } from 'vue-i18n'

  const { t } = useI18n()

  interface ApproverOption {
    username: string
    nickname: string
    shopAlias: string
  }

  const MAX_VISIBLE_SELECTED = 12

  const emit = defineEmits<{
    (e: 'success'): void
  }>()

  const visible = defineModel<boolean>('visible', { default: false })

  const isEdit = ref(false)
  const planId = ref<number>()
  const loading = ref(false)
  const saving = ref(false)
  const pickerVisible = ref(false)
  const userLoading = ref(false)
  const approverOptions = ref<ApproverOption[]>([])
  const form = reactive({
    name: '',
    remark: '',
    approverUsernames: [] as string[]
  })
  const selectedMap = ref<Map<string, ClearanceStyleOption>>(new Map())

  const selectedList = computed(() => Array.from(selectedMap.value.values()))
  const visibleSelected = computed(() => selectedList.value.slice(0, MAX_VISIBLE_SELECTED))

  const approverName = (user: ApproverOption) => user.nickname || user.username
  const userLabel = (user: ApproverOption) =>
    user.shopAlias
      ? `${approverName(user)}（${user.shopAlias}）`
      : `${approverName(user)}（${user.username}）`

  const searchUsers = async (keyword: string) => {
    userLoading.value = true
    try {
      const res = await fetchUserPage({
        pageNum: 1,
        pageSize: 20,
        username: keyword.trim() || undefined,
        enabled: 1
      })
      mergeApproverOptions(
        (res.records || []).map((user) => ({
          username: user.username,
          nickname: user.nickname || '',
          shopAlias: user.shopAlias || ''
        }))
      )
    } finally {
      userLoading.value = false
    }
  }

  const mergeApproverOptions = (users: ApproverOption[]) => {
    const map = new Map(approverOptions.value.map((user) => [user.username, user]))
    users.forEach((user) => {
      const existing = map.get(user.username)
      map.set(user.username, {
        username: user.username,
        nickname: user.nickname || existing?.nickname || '',
        shopAlias: user.shopAlias || existing?.shopAlias || ''
      })
    })
    approverOptions.value = Array.from(map.values())
  }

  const openPicker = () => {
    pickerVisible.value = true
  }

  const optionKey = (style: ClearanceStyleOption) => style.msn || style.osn

  const onPickerConfirm = (styles: ClearanceStyleOption[]) => {
    selectedMap.value = new Map(styles.map((style) => [optionKey(style), style]))
  }

  const removeStyle = (key: string) => {
    const map = new Map(selectedMap.value)
    map.delete(key)
    selectedMap.value = map
  }

  const resetForm = () => {
    isEdit.value = false
    planId.value = undefined
    form.name = ''
    form.remark = ''
    form.approverUsernames = []
    selectedMap.value = new Map()
    approverOptions.value = []
  }

  const open = async (plan?: ClearancePlan) => {
    resetForm()
    visible.value = true
    searchUsers('').catch(() => undefined)
    if (!plan) return
    isEdit.value = true
    planId.value = plan.id
    loading.value = true
    try {
      const detail = await fetchClearancePlanDetail(plan.id)
      form.name = detail.plan.name
      form.remark = detail.plan.remark
      form.approverUsernames = detail.plan.approvers.map((item) => item.username)
      mergeApproverOptions(
        detail.plan.approvers.map((item) => ({
          username: item.username,
          nickname: item.nickname || '',
          shopAlias: item.shopAlias || ''
        }))
      )
      selectedMap.value = new Map(
        detail.styles.map((style) => {
          const option: ClearanceStyleOption = {
            osn: style.osn,
            styleName: style.styleName,
            msn: style.msn,
            color: style.color,
            category: style.category,
            selectable: true,
            reservedPlatforms: [],
            disabledReason: ''
          }
          return [optionKey(option), option]
        })
      )
    } catch {
      visible.value = false
    } finally {
      loading.value = false
    }
  }

  const handleSave = async () => {
    const name = form.name.trim()
    if (!name) {
      ElMessage.warning(t('page.productClearance.planNameRequired'))
      return
    }
    if (!form.approverUsernames.length) {
      ElMessage.warning(t('page.productClearance.approversRequired'))
      return
    }
    if (!selectedList.value.length) {
      ElMessage.warning(t('page.productClearance.stylesRequired'))
      return
    }
    const allHaveMsn = selectedList.value.every((style) => !!style.msn)
    const body = {
      name,
      remark: form.remark.trim(),
      approverUsernames: form.approverUsernames,
      msns: allHaveMsn
        ? selectedList.value.map((style) => style.msn as string)
        : [],
      osns: allHaveMsn ? [] : selectedList.value.map((style) => style.osn)
    }
    saving.value = true
    try {
      if (isEdit.value && planId.value) {
        await updateClearancePlan(planId.value, body)
      } else {
        await createClearancePlan(body)
      }
      ElMessage.success(t('page.productClearance.saveSuccess'))
      visible.value = false
      emit('success')
    } finally {
      saving.value = false
    }
  }

  defineExpose({ open })
</script>

<style lang="scss" scoped>
  .plan-form {
    min-height: 200px;
  }

  .form-hint {
    margin-top: 4px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .style-select {
    width: 100%;
    padding: 10px 12px;
    border: 1px solid var(--el-border-color-light);
    border-radius: var(--art-radius-sm);

    &__head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 8px;
    }

    .style-count {
      font-size: 13px;
      color: var(--el-text-color-regular);
    }
  }

  .style-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    max-height: 96px;
    overflow-y: auto;
  }

  .plan-alert {
    margin-top: 4px;
  }

  .approver-option {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    max-width: 100%;
  }

  .approver-option__name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .approver-option__tag {
    flex: none;
    max-width: 160px;
  }
</style>
