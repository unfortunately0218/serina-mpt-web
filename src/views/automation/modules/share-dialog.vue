<template>
  <ElDialog v-model="visible" :title="title" width="520px" append-to-body destroy-on-close>
    <ElForm label-width="92px" @submit.prevent>
      <ElFormItem label="分享对象" required>
        <ElSelect
          v-model="toUsers"
          multiple
          filterable
          remote
          reserve-keyword
          :remote-method="searchUsers"
          :loading="usersLoading"
          placeholder="搜索用户名或昵称，选择一个或多个接收人"
          no-data-text="没有匹配的账号"
          style="width: 100%"
        >
          <ElOption
            v-for="u in userOptions"
            :key="u.username"
            :label="u.nickname ? `${u.username}（${u.nickname}）` : u.username"
            :value="u.username"
          />
        </ElSelect>
        <div class="share-hint">只显示已启用且不是本人的账号；搜索不到时请确认对方账号状态。</div>
      </ElFormItem>
      <ElFormItem label="留言">
        <ElInput v-model="message" placeholder="附言会展示在对方的通知里" maxlength="200" show-word-limit />
      </ElFormItem>
      <ElAlert
        type="info"
        :closable="false"
        show-icon
        title="对方会在通知栏收到提示，确认后才会录入自己的脚本库；定时任务分享默认停用，需对方自行启用。"
      />
    </ElForm>
    <template #footer>
      <ElButton @click="visible = false">取消</ElButton>
      <ElButton type="primary" :loading="loading" @click="submit">发送分享</ElButton>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import { computed, ref, watch } from 'vue'
  import { ElAlert, ElButton, ElDialog, ElForm, ElFormItem, ElInput, ElMessage, ElOption, ElSelect } from 'element-plus'
  import { fetchShareUsers, shareAutomation, type AutomationShareUser } from '@/api/automation'

  const props = defineProps<{
    modelValue: boolean
    shareType: 'SCRIPT' | 'SCHEDULE'
    scriptId: number
    scheduleId?: number
    targetName: string
  }>()

  const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void; (e: 'shared'): void }>()

  const visible = computed({
    get: () => props.modelValue,
    set: (v) => emit('update:modelValue', v)
  })
  const title = computed(() => `分享${props.shareType === 'SCHEDULE' ? '定时任务' : '脚本'} · ${props.targetName}`)

  const toUsers = ref<string[]>([])
  const message = ref('')
  const loading = ref(false)
  const userOptions = ref<AutomationShareUser[]>([])
  const usersLoading = ref(false)
  let searchSeq = 0

  async function searchUsers(keyword: string) {
    const seq = ++searchSeq
    usersLoading.value = true
    try {
      const list = await fetchShareUsers(keyword?.trim() || undefined)
      if (seq === searchSeq) userOptions.value = list
    } catch {
      if (seq === searchSeq) userOptions.value = []
    } finally {
      if (seq === searchSeq) usersLoading.value = false
    }
  }

  watch(
    () => props.modelValue,
    (open) => {
      if (open) {
        toUsers.value = []
        message.value = ''
        userOptions.value = []
        searchUsers('')
      }
    }
  )

  async function submit() {
    if (!toUsers.value.length) {
      ElMessage.warning('请至少选择一个接收人')
      return
    }
    loading.value = true
    try {
      await shareAutomation({
        scriptId: props.scriptId,
        shareType: props.shareType,
        scheduleId: props.scheduleId,
        toUsers: toUsers.value,
        message: message.value
      })
      emit('shared')
      visible.value = false
    } finally {
      loading.value = false
    }
  }
</script>

<style scoped lang="scss">
  .share-hint {
    margin-top: 4px;
    font-size: 12px;
    line-height: 1.5;
    color: var(--el-text-color-secondary);
  }
</style>
