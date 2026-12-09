<template>
  <ElDrawer v-model="visible" title="收到的分享" size="520px" append-to-body @open="load">
    <div v-loading="loading" class="inbox">
      <ElEmpty v-if="!loading && !items.length" description="暂无待确认的分享" />
      <div v-for="item in items" :key="item.id" class="inbox__item">
        <div class="inbox__head">
          <ElTag :type="item.shareType === 'SCHEDULE' ? 'warning' : 'primary'" effect="light" size="small">
            {{ item.shareType === 'SCHEDULE' ? '定时任务' : '脚本' }}
          </ElTag>
          <strong class="inbox__name">{{ item.scriptName }}</strong>
          <ElTag :type="statusType(item.status)" effect="light" size="small">
            <span class="status-dot" />
            {{ statusText(item.status) }}
          </ElTag>
        </div>
        <div class="inbox__meta">
          来自 {{ item.fromUser }} · {{ item.createTime || '' }}
        </div>
        <div v-if="item.message" class="inbox__message">“{{ item.message }}”</div>
        <div v-if="item.scheduleJson" class="inbox__json">
          <pre>{{ pretty(item.scheduleJson) }}</pre>
        </div>
        <div v-if="item.status === 'PENDING'" class="inbox__actions">
          <ElButton
            size="small"
            type="primary"
            :loading="acting === item.id"
            :disabled="!canAccept(item)"
            :title="canAccept(item) ? '' : '无对应管理权限，无法接收该分享'"
            @click="accept(item)"
          >
            接受并录入我的库
          </ElButton>
          <ElButton size="small" :disabled="acting === item.id" @click="reject(item)">拒绝</ElButton>
        </div>
      </div>
    </div>
  </ElDrawer>
</template>

<script setup lang="ts">
  import { computed, ref } from 'vue'
  import { ElButton, ElDrawer, ElEmpty, ElTag } from 'element-plus'
  import { acceptShare, fetchShareInbox, rejectShare, type AutomationShareItem } from '@/api/automation'
  import { usePermission } from '@/hooks/core/usePermission'

  const { hasPermission } = usePermission()

  const canAccept = (item: AutomationShareItem) =>
    hasPermission('automation:script:manage') &&
    (item.shareType !== 'SCHEDULE' || hasPermission('automation:schedule:manage'))

  const props = defineProps<{ modelValue: boolean }>()
  const emit = defineEmits<{
    (e: 'update:modelValue', v: boolean): void
    (e: 'accepted', share: AutomationShareItem): void
  }>()

  const visible = computed({
    get: () => props.modelValue,
    set: (v) => emit('update:modelValue', v)
  })

  const loading = ref(false)
  const acting = ref<number | null>(null)
  const items = ref<AutomationShareItem[]>([])

  const statusText = (s: string) => ({ PENDING: '待确认', ACCEPTED: '已接收', REJECTED: '已拒绝' })[s] || s
  const statusType = (s: string) =>
    ({ PENDING: 'warning', ACCEPTED: 'success', REJECTED: 'info' } as const)[s] || 'info'

  const pretty = (json: string) => {
    try {
      return JSON.stringify(JSON.parse(json), null, 2)
    } catch {
      return json
    }
  }

  async function load() {
    loading.value = true
    try {
      items.value = await fetchShareInbox()
    } finally {
      loading.value = false
    }
  }

  async function accept(item: AutomationShareItem) {
    if (!canAccept(item)) return
    acting.value = item.id
    try {
      await acceptShare(item.id)
      emit('accepted', item)
      await load()
    } finally {
      acting.value = null
    }
  }

  async function reject(item: AutomationShareItem) {
    acting.value = item.id
    try {
      await rejectShare(item.id)
      await load()
    } finally {
      acting.value = null
    }
  }

  defineExpose({ load })
</script>

<style scoped lang="scss">
  .inbox__item {
    padding: 14px;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: 10px;

    & + & {
      margin-top: 12px;
    }

    &:hover {
      border-color: var(--el-color-primary-light-7);
    }
  }

  .inbox__head {
    display: flex;
    align-items: center;
    gap: 8px;

    .inbox__name {
      flex: 1;
      min-width: 0;
      font-size: 14px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  .status-dot {
    display: inline-block;
    width: 6px;
    height: 6px;
    margin-right: 5px;
    border-radius: 50%;
    background: currentcolor;
    vertical-align: 1px;
  }

  .inbox__meta {
    margin-top: 6px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .inbox__message {
    margin-top: 8px;
    font-size: 13px;
    color: var(--el-text-color-regular);
  }

  .inbox__json pre {
    margin: 8px 0 0;
    padding: 8px 10px;
    max-height: 120px;
    overflow: auto;
    background: var(--el-fill-color-light);
    border-radius: 6px;
    font-size: 12px;
    white-space: pre-wrap;
  }

  .inbox__actions {
    margin-top: 10px;
  }
</style>
