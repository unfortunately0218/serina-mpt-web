<!-- 网站设置 → 应用入口 -->
<template>
  <div v-loading="loading" class="fast-enter-section">
    <ElAlert
      class="tip"
      type="info"
      :closable="false"
      show-icon
      :title="$t('page.cfgFastEnter.applicationsTip')"
    />

    <div class="section-head">
      <p class="section-desc">{{ $t('page.cfgFastEnter.sectionDesc') }}</p>
      <ElButton v-if="canWrite" size="small" @click="addApplication">
        {{ $t('page.cfgFastEnter.addApplication') }}
      </ElButton>
    </div>

    <div v-if="!items.length" class="empty">{{ $t('page.cfgFastEnter.noApplications') }}</div>

    <div v-for="(item, index) in items" :key="item.uid" class="item-card">
      <div class="item-row">
        <ArtIconPicker v-model="item.icon" :color="item.iconColor" :disabled="!canWrite" />

        <div class="item-fields">
          <div class="field-row">
            <ElInput
              v-model="item.name"
              maxlength="12"
              :disabled="!canWrite"
              :placeholder="$t('page.cfgFastEnter.namePlaceholder')"
              class="name-input"
            />
            <ElInput
              v-model="item.description"
              maxlength="30"
              :disabled="!canWrite"
              :placeholder="$t('page.cfgFastEnter.descPlaceholder')"
              class="desc-input"
            />
          </div>
          <div class="field-row">
            <ElSelect v-model="item.targetType" :disabled="!canWrite" class="target-type">
              <ElOption :label="$t('page.cfgFastEnter.targetRoute')" value="route" />
              <ElOption :label="$t('page.cfgFastEnter.targetLink')" value="link" />
            </ElSelect>
            <ElSelect
              v-if="item.targetType === 'route'"
              v-model="item.routeName"
              filterable
              :disabled="!canWrite"
              :placeholder="$t('page.cfgFastEnter.routePlaceholder')"
              class="target-input"
            >
              <ElOptionGroup v-for="group in routeGroups" :key="group.label" :label="group.label">
                <ElOption
                  v-for="option in group.options"
                  :key="option.name"
                  :label="`${option.title} · ${option.path}`"
                  :value="option.name"
                />
              </ElOptionGroup>
            </ElSelect>
            <ElInput
              v-else
              v-model="item.link"
              :disabled="!canWrite"
              placeholder="https://example.com"
              class="target-input"
            />
            <div class="color-field">
              <span>{{ $t('page.cfgFastEnter.iconColor') }}</span>
              <ElColorPicker v-model="item.iconColor" size="small" :disabled="!canWrite" />
              <span>{{ item.iconColor }}</span>
            </div>
          </div>
        </div>

        <div class="item-actions">
          <ElSwitch
            v-model="item.enabled"
            inline-prompt
            :disabled="!canWrite"
            :active-text="$t('page.cfgFastEnter.enableText')"
            :inactive-text="$t('page.cfgFastEnter.disableText')"
          />
          <div v-if="canWrite" class="action-buttons">
            <ElButton text size="small" :disabled="index === 0" @click="move(items, index, -1)">
              {{ $t('page.cfgFastEnter.moveUp') }}
            </ElButton>
            <ElButton
              text
              size="small"
              :disabled="index === items.length - 1"
              @click="move(items, index, 1)"
            >
              {{ $t('page.cfgFastEnter.moveDown') }}
            </ElButton>
            <ElButton text size="small" type="danger" @click="remove(items, index)">
              {{ $t('page.common.delete') }}
            </ElButton>
          </div>
        </div>
      </div>
    </div>

    <div v-if="canWrite" class="footer">
      <ElButton type="primary" size="small" :loading="saving" @click="save">
        {{ $t('page.cfgFastEnter.saveConfig') }}
      </ElButton>
      <ElButton size="small" :loading="saving" @click="resetDefaults">
        {{ $t('page.cfgFastEnter.resetDefaults') }}
      </ElButton>
    </div>
  </div>
</template>

<script setup lang="ts">
  import {
    ElAlert,
    ElButton,
    ElColorPicker,
    ElInput,
    ElMessage,
    ElMessageBox,
    ElOption,
    ElOptionGroup,
    ElSelect,
    ElSwitch
  } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import appConfig from '@/config'
  import { updateConfig } from '@/api/config'
  import { useSiteStore } from '@/store/modules/site'
  import { getFastEnterRouteOptions, type FastEnterRouteOption } from '@/utils/fast-enter-routes'
  import type { FastEnterConfig } from '@/types/config'

  defineOptions({ name: 'FastEnterApplications' })

  const { t } = useI18n()

  const canWrite = inject(
    'systemConfigCanWrite',
    computed(() => true)
  )

  type TargetType = 'route' | 'link'

  interface EditorItem {
    uid: number
    name: string
    description: string
    icon: string
    iconColor: string
    enabled: boolean
    targetType: TargetType
    routeName?: string
    link?: string
  }

  const CONFIG_KEY = 'site.fastEnter'
  const DEFAULT_ICON = 'ri:apps-2-line'
  const DEFAULT_ICON_COLOR = '#377dff'

  const siteStore = useSiteStore()
  const loading = ref(false)
  const saving = ref(false)
  const items = ref<EditorItem[]>([])

  let uidSeed = 0
  const nextUid = () => ++uidSeed

  const routeOptions = getFastEnterRouteOptions()
  const routeGroups = computed(() => {
    const groups = new Map<string, FastEnterRouteOption[]>()
    routeOptions.forEach((option) => {
      const list = groups.get(option.group) || []
      list.push(option)
      groups.set(option.group, list)
    })
    return Array.from(groups, ([label, options]) => ({ label, options }))
  })

  const applyFromStore = () => {
    const source = siteStore.fastEnter ?? appConfig.fastEnter
    items.value = (source?.applications ?? []).map((item) => ({
      uid: nextUid(),
      name: item.name,
      description: item.description ?? '',
      icon: item.icon || DEFAULT_ICON,
      iconColor: item.iconColor || DEFAULT_ICON_COLOR,
      enabled: item.enabled !== false,
      targetType: item.link ? 'link' : 'route',
      routeName: item.routeName ?? '',
      link: item.link ?? ''
    }))
  }

  const load = async () => {
    loading.value = true
    try {
      await siteStore.load(true)
      applyFromStore()
    } catch {
      // 拦截器已提示
    } finally {
      loading.value = false
    }
  }

  const addApplication = () => {
    items.value.push({
      uid: nextUid(),
      name: t('page.cfgFastEnter.newApplication'),
      description: '',
      icon: DEFAULT_ICON,
      iconColor: DEFAULT_ICON_COLOR,
      enabled: true,
      targetType: 'route',
      routeName: '',
      link: ''
    })
  }

  const move = <T,>(list: T[], index: number, delta: number) => {
    const target = index + delta
    if (target < 0 || target >= list.length) return
    const [item] = list.splice(index, 1)
    list.splice(target, 0, item)
  }

  const remove = <T,>(list: T[], index: number) => {
    list.splice(index, 1)
  }

  const isHttpLink = (value: string) => /^https?:\/\//i.test(value.trim())

  const validate = (): string | null => {
    for (const [index, item] of items.value.entries()) {
      const label = item.name.trim() || t('page.cfgFastEnter.defaultAppLabel', { index: index + 1 })
      if (!item.name.trim()) {
        return t('page.cfgFastEnter.validAppName', { index: index + 1 })
      }
      if (item.targetType === 'route' && !item.routeName) {
        return t('page.cfgFastEnter.validAppRoute', { name: label })
      }
      if (item.targetType === 'link' && !isHttpLink(item.link ?? '')) {
        return t('page.cfgFastEnter.validAppLink', { name: label })
      }
    }
    return null
  }

  const buildPayload = (): FastEnterConfig => {
    const source = siteStore.fastEnter ?? appConfig.fastEnter
    return {
      minWidth: source?.minWidth ?? 1200,
      applications: items.value.map((item, index) => ({
        name: item.name.trim(),
        description: item.description.trim(),
        icon: item.icon || DEFAULT_ICON,
        iconColor: item.iconColor || DEFAULT_ICON_COLOR,
        enabled: item.enabled,
        order: index + 1,
        ...(item.targetType === 'link'
          ? { link: (item.link ?? '').trim() }
          : { routeName: item.routeName })
      })),
      quickLinks: (source?.quickLinks ?? []).map((item, index) => ({
        name: item.name,
        ...(item.icon ? { icon: item.icon } : {}),
        ...(item.iconColor ? { iconColor: item.iconColor } : {}),
        enabled: item.enabled !== false,
        order: index + 1,
        ...(item.link ? { link: item.link } : { routeName: item.routeName })
      }))
    }
  }

  const save = async () => {
    const error = validate()
    if (error) {
      ElMessage.warning(error)
      return
    }

    saving.value = true
    try {
      await updateConfig({
        configKey: CONFIG_KEY,
        configValue: JSON.stringify(buildPayload())
      })
      ElMessage.success(t('page.cfgFastEnter.msgAppSaved'))
      await siteStore.load(true)
      applyFromStore()
    } catch {
      // 拦截器已提示
    } finally {
      saving.value = false
    }
  }

  const resetDefaults = async () => {
    try {
      await ElMessageBox.confirm(
        t('page.cfgFastEnter.resetConfirm'),
        t('page.cfgFastEnter.resetTitle'),
        {
          type: 'warning',
          confirmButtonText: t('page.cfgFastEnter.resetDefaults'),
          cancelButtonText: t('page.common.cancel')
        }
      )
    } catch {
      return
    }

    saving.value = true
    try {
      await updateConfig({ configKey: CONFIG_KEY, configValue: '' })
      ElMessage.success(t('page.cfgFastEnter.resetDone'))
      await siteStore.load(true)
      applyFromStore()
    } catch {
      // 拦截器已提示
    } finally {
      saving.value = false
    }
  }

  onMounted(load)
</script>

<style lang="scss" scoped>
  .fast-enter-section {
    max-width: 1080px;
  }

  .tip {
    margin-bottom: 16px;
  }

  .section-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    margin-bottom: 10px;
  }

  .section-desc {
    margin: 0;
    color: var(--el-text-color-secondary);
    font-size: 12px;
  }

  .empty {
    padding: 24px;
    color: var(--el-text-color-secondary);
    font-size: 13px;
    text-align: center;
    background: var(--default-box-color);
    border: 1px dashed var(--art-card-border);
    border-radius: var(--art-radius-md);
  }

  .item-card {
    margin-bottom: 10px;
    padding: 12px 14px;
    background: var(--default-box-color);
    border: 1px solid var(--art-card-border);
    border-radius: var(--art-radius-md);
  }

  .item-row {
    display: flex;
    gap: 12px;
    align-items: flex-start;
  }

  .item-fields {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 10px;
    min-width: 0;
  }

  .field-row {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    align-items: center;
  }

  .name-input {
    width: 150px;
  }

  .desc-input {
    flex: 1;
    min-width: 200px;
  }

  .target-type {
    width: 110px;
  }

  .target-input {
    flex: 1;
    min-width: 220px;
  }

  .color-field {
    display: flex;
    gap: 6px;
    align-items: center;
    color: var(--el-text-color-secondary);
    font-size: 12px;
  }

  .item-actions {
    display: flex;
    flex-direction: column;
    gap: 8px;
    align-items: flex-end;
  }

  .action-buttons {
    display: flex;
    align-items: center;

    :deep(.el-button + .el-button) {
      margin-left: 2px;
    }
  }

  .footer {
    display: flex;
    gap: 8px;
    margin-top: 16px;
  }
</style>
