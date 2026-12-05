<!-- 快速入口设置：顶部栏快速入口面板的应用与链接 -->
<template>
  <div v-loading="loading" class="fast-enter-settings">
    <ElAlert
      class="tip"
      type="info"
      :closable="false"
      show-icon
      :title="$t('page.cfgFastEnter.settingsTip')"
    />

    <!-- 应用入口 -->
    <section class="section">
      <div class="section-head">
        <div>
          <h3 class="section-title">{{ $t('page.cfgFastEnter.applicationsTitle') }}</h3>
          <p class="section-desc">{{ $t('page.cfgFastEnter.applicationsDesc') }}</p>
        </div>
        <ElButton size="small" @click="addApplication">
          {{ $t('page.cfgFastEnter.addApplication') }}
        </ElButton>
      </div>

      <div v-if="!form.applications.length" class="empty">
        {{ $t('page.cfgFastEnter.noApplications') }}
      </div>

      <div v-for="(item, index) in form.applications" :key="item.uid" class="item-card">
        <div class="item-row">
          <ArtIconPicker v-model="item.icon" :color="item.iconColor" />

          <div class="item-fields">
            <div class="field-row">
              <ElInput
                v-model="item.name"
                maxlength="12"
                :placeholder="$t('page.cfgFastEnter.namePlaceholder')"
                class="name-input"
              />
              <ElInput
                v-model="item.description"
                maxlength="30"
                :placeholder="$t('page.cfgFastEnter.descPlaceholder')"
                class="desc-input"
              />
            </div>
            <div class="field-row">
              <ElSelect v-model="item.targetType" class="target-type">
                <ElOption :label="$t('page.cfgFastEnter.targetRoute')" value="route" />
                <ElOption :label="$t('page.cfgFastEnter.targetLink')" value="link" />
              </ElSelect>
              <ElSelect
                v-if="item.targetType === 'route'"
                v-model="item.routeName"
                filterable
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
                placeholder="https://example.com"
                class="target-input"
              />
              <div class="color-field">
                <span>{{ $t('page.cfgFastEnter.iconColor') }}</span>
                <ElColorPicker v-model="item.iconColor" size="small" />
                <span>{{ item.iconColor }}</span>
              </div>
            </div>
          </div>

          <div class="item-actions">
            <ElSwitch
              v-model="item.enabled"
              inline-prompt
              :active-text="$t('page.cfgFastEnter.enableText')"
              :inactive-text="$t('page.cfgFastEnter.disableText')"
            />
            <div class="action-buttons">
              <ElButton
                text
                size="small"
                :disabled="index === 0"
                @click="move(form.applications, index, -1)"
              >
                {{ $t('page.cfgFastEnter.moveUp') }}
              </ElButton>
              <ElButton
                text
                size="small"
                :disabled="index === form.applications.length - 1"
                @click="move(form.applications, index, 1)"
              >
                {{ $t('page.cfgFastEnter.moveDown') }}
              </ElButton>
              <ElButton text size="small" type="danger" @click="remove(form.applications, index)">
                {{ $t('page.common.delete') }}
              </ElButton>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 快速链接 -->
    <section class="section">
      <div class="section-head">
        <div>
          <h3 class="section-title">{{ $t('page.cfgFastEnter.quickLinksTitle') }}</h3>
          <p class="section-desc">{{ $t('page.cfgFastEnter.quickLinksDesc') }}</p>
        </div>
        <ElButton size="small" @click="addQuickLink">
          {{ $t('page.cfgFastEnter.addQuickLink') }}
        </ElButton>
      </div>

      <div v-if="!form.quickLinks.length" class="empty">
        {{ $t('page.cfgFastEnter.noQuickLinks') }}
      </div>

      <div v-for="(item, index) in form.quickLinks" :key="item.uid" class="item-card">
        <div class="item-row">
          <ArtIconPicker v-model="item.icon" :color="item.iconColor" />

          <div class="item-fields">
            <div class="field-row">
              <ElInput
                v-model="item.name"
                maxlength="12"
                :placeholder="$t('page.cfgFastEnter.namePlaceholder')"
                class="name-input"
              />
              <ElSelect v-model="item.targetType" class="target-type">
                <ElOption :label="$t('page.cfgFastEnter.targetRoute')" value="route" />
                <ElOption :label="$t('page.cfgFastEnter.targetLink')" value="link" />
              </ElSelect>
              <ElSelect
                v-if="item.targetType === 'route'"
                v-model="item.routeName"
                filterable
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
                placeholder="https://example.com"
                class="target-input"
              />
              <div class="color-field">
                <span>{{ $t('page.cfgFastEnter.iconColor') }}</span>
                <ElColorPicker v-model="item.iconColor" size="small" />
                <span>{{ item.iconColor }}</span>
              </div>
            </div>
          </div>

          <div class="item-actions">
            <ElSwitch
              v-model="item.enabled"
              inline-prompt
              :active-text="$t('page.cfgFastEnter.enableText')"
              :inactive-text="$t('page.cfgFastEnter.disableText')"
            />
            <div class="action-buttons">
              <ElButton
                text
                size="small"
                :disabled="index === 0"
                @click="move(form.quickLinks, index, -1)"
              >
                {{ $t('page.cfgFastEnter.moveUp') }}
              </ElButton>
              <ElButton
                text
                size="small"
                :disabled="index === form.quickLinks.length - 1"
                @click="move(form.quickLinks, index, 1)"
              >
                {{ $t('page.cfgFastEnter.moveDown') }}
              </ElButton>
              <ElButton text size="small" type="danger" @click="remove(form.quickLinks, index)">
                {{ $t('page.common.delete') }}
              </ElButton>
            </div>
          </div>
        </div>
      </div>
    </section>

    <div class="footer">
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

  defineOptions({ name: 'FastEnterSettings' })

  const { t } = useI18n()

  type TargetType = 'route' | 'link'

  interface EditorApplication {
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

  interface EditorQuickLink {
    uid: number
    name: string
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

  const form = ref<{ applications: EditorApplication[]; quickLinks: EditorQuickLink[] }>({
    applications: [],
    quickLinks: []
  })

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
    form.value = {
      applications: (source?.applications ?? []).map((item) => ({
        uid: nextUid(),
        name: item.name,
        description: item.description ?? '',
        icon: item.icon || DEFAULT_ICON,
        iconColor: item.iconColor || DEFAULT_ICON_COLOR,
        enabled: item.enabled !== false,
        targetType: item.link ? 'link' : 'route',
        routeName: item.routeName ?? '',
        link: item.link ?? ''
      })),
      quickLinks: (source?.quickLinks ?? []).map((item) => ({
        uid: nextUid(),
        name: item.name,
        icon: item.icon || DEFAULT_ICON,
        iconColor: item.iconColor || DEFAULT_ICON_COLOR,
        enabled: item.enabled !== false,
        targetType: item.link ? 'link' : 'route',
        routeName: item.routeName ?? '',
        link: item.link ?? ''
      }))
    }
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
    form.value.applications.push({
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

  const addQuickLink = () => {
    form.value.quickLinks.push({
      uid: nextUid(),
      name: t('page.cfgFastEnter.newQuickLink'),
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
    for (const [index, item] of form.value.applications.entries()) {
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
    for (const [index, item] of form.value.quickLinks.entries()) {
      const label =
        item.name.trim() || t('page.cfgFastEnter.defaultQuickLinkLabel', { index: index + 1 })
      if (!item.name.trim()) {
        return t('page.cfgFastEnter.validQuickLinkName', { index: index + 1 })
      }
      if (item.targetType === 'route' && !item.routeName) {
        return t('page.cfgFastEnter.validQuickLinkRoute', { name: label })
      }
      if (item.targetType === 'link' && !isHttpLink(item.link ?? '')) {
        return t('page.cfgFastEnter.validQuickLinkLink', { name: label })
      }
    }
    return null
  }

  const buildPayload = (): FastEnterConfig => ({
    minWidth: siteStore.fastEnter?.minWidth ?? appConfig.fastEnter?.minWidth ?? 1200,
    applications: form.value.applications.map((item, index) => ({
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
    quickLinks: form.value.quickLinks.map((item, index) => ({
      name: item.name.trim(),
      icon: item.icon || DEFAULT_ICON,
      iconColor: item.iconColor || DEFAULT_ICON_COLOR,
      enabled: item.enabled,
      order: index + 1,
      ...(item.targetType === 'link'
        ? { link: (item.link ?? '').trim() }
        : { routeName: item.routeName })
    }))
  })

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
      ElMessage.success(t('page.cfgFastEnter.msgSettingsSaved'))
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

<style lang="scss" scoped src="./fast-enter-settings.scss"></style>
