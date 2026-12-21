<!-- 网站设置：基本信息、应用入口、快速链接 -->
<template>
  <ElTabs v-model="siteTab" class="site-sub-tabs">
    <ElTabPane :label="$t('page.cfgSite.tabBasic')" name="basic">
      <div v-loading="loading">
        <ElForm
          :model="form"
          label-width="120px"
          class="site-form"
          :disabled="!canWrite"
          @submit.prevent
        >
          <ElFormItem :label="$t('page.cfgSite.title')">
            <ElInput
              v-model="form.title"
              maxlength="30"
              show-word-limit
              :placeholder="$t('page.cfgSite.titlePlaceholder')"
            />
          </ElFormItem>

          <ElFormItem :label="$t('page.cfgSite.logo')">
            <div class="logo-field">
              <div class="logo-preview">
                <img v-if="logoPreview" :src="logoPreview" alt="logo" />
                <img v-else src="@imgs/common/logo.png" :alt="$t('page.cfgSite.defaultLogoAlt')" />
              </div>
              <div class="logo-actions">
                <div v-if="canWrite">
                  <ElButton :loading="uploading" @click="pickLogo">
                    {{ $t('page.cfgSite.uploadLogo') }}
                  </ElButton>
                  <ElButton v-if="siteStore.logoUrl" @click="resetLogo">
                    {{ $t('page.cfgSite.restoreDefault') }}
                  </ElButton>
                </div>
                <div class="tip">{{ $t('page.cfgSite.logoHint') }}</div>
              </div>
              <input
                ref="fileInput"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                class="hidden-file"
                @change="onPick"
              />
            </div>
          </ElFormItem>

          <ElFormItem :label="$t('page.cfgSite.icp')">
            <ElInput v-model="form.icp" :placeholder="$t('page.cfgSite.icpPlaceholder')" />
          </ElFormItem>

          <ElFormItem :label="$t('page.cfgSite.policeRecord')">
            <ElInput
              v-model="form.policeRecord"
              :placeholder="$t('page.cfgSite.policeRecordPlaceholder')"
            />
          </ElFormItem>

          <ElFormItem :label="$t('page.cfgSite.author')">
            <ElInput
              v-model="form.author"
              maxlength="30"
              :placeholder="$t('page.cfgSite.authorPlaceholder')"
            />
          </ElFormItem>

          <ElFormItem :label="$t('page.cfgSite.copyrightZh')">
            <ElInput
              v-model="form.copyrightZh"
              type="textarea"
              :rows="2"
              maxlength="200"
              show-word-limit
              :placeholder="$t('page.cfgSite.copyrightPlaceholder')"
            />
          </ElFormItem>

          <ElFormItem :label="$t('page.cfgSite.copyrightEn')">
            <ElInput
              v-model="form.copyrightEn"
              type="textarea"
              :rows="2"
              maxlength="200"
              show-word-limit
              :placeholder="$t('page.cfgSite.copyrightPlaceholder')"
            />
          </ElFormItem>
        </ElForm>

        <div class="footer">
          <ElButton v-if="canWrite" type="primary" size="small" :loading="saving" @click="save">
            {{ $t('page.cfgSite.saveConfig') }}
          </ElButton>
        </div>
      </div>
    </ElTabPane>

    <ElTabPane :label="$t('page.cfgSite.tabApplications')" name="applications">
      <FastEnterApplications />
    </ElTabPane>

    <ElTabPane :label="$t('page.cfgSite.tabQuickLinks')" name="quick-links">
      <FastEnterQuickLinks />
    </ElTabPane>
  </ElTabs>
</template>

<script setup lang="ts">
  import { ElButton, ElForm, ElFormItem, ElInput, ElMessage, ElTabPane, ElTabs } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import { batchUpdateConfig, updateConfig, uploadSiteLogo } from '@/api/config'
  import { useSiteStore } from '@/store/modules/site'
  import { resolveAssetUrl } from '@/utils/asset'
  import FastEnterApplications from './fast-enter-applications.vue'
  import FastEnterQuickLinks from './fast-enter-quick-links.vue'

  defineOptions({ name: 'SiteSettings' })

  const { t } = useI18n()

  const siteStore = useSiteStore()
  const siteTab = ref('basic')

  const canWrite = inject(
    'systemConfigCanWrite',
    computed(() => true)
  )

  const loading = ref(false)
  const saving = ref(false)
  const uploading = ref(false)
  const fileInput = ref<HTMLInputElement>()

  const form = ref({
    title: '',
    icp: '',
    policeRecord: '',
    author: '',
    copyrightZh: '',
    copyrightEn: ''
  })
  const original = ref({
    title: '',
    icp: '',
    policeRecord: '',
    author: '',
    copyrightZh: '',
    copyrightEn: ''
  })

  const logoPreview = computed(() => resolveAssetUrl(siteStore.logoUrl))

  const load = async () => {
    loading.value = true
    try {
      await siteStore.load(true)
      form.value = {
        title: siteStore.title,
        icp: siteStore.icp,
        policeRecord: siteStore.policeRecord,
        author: siteStore.author,
        copyrightZh: siteStore.copyrightZh,
        copyrightEn: siteStore.copyrightEn
      }
      original.value = { ...form.value }
    } catch {
      // 拦截器已提示
    } finally {
      loading.value = false
    }
  }

  const save = async () => {
    const updates: { configKey: string; configValue: string }[] = []
    if (form.value.title !== original.value.title) {
      updates.push({ configKey: 'site.title', configValue: form.value.title.trim() })
    }
    if (form.value.icp !== original.value.icp) {
      updates.push({ configKey: 'site.icp', configValue: form.value.icp.trim() })
    }
    if (form.value.policeRecord !== original.value.policeRecord) {
      updates.push({ configKey: 'site.policeRecord', configValue: form.value.policeRecord.trim() })
    }
    if (form.value.author !== original.value.author) {
      updates.push({ configKey: 'site.author', configValue: form.value.author.trim() })
    }
    if (form.value.copyrightZh !== original.value.copyrightZh) {
      updates.push({ configKey: 'site.copyrightZh', configValue: form.value.copyrightZh.trim() })
    }
    if (form.value.copyrightEn !== original.value.copyrightEn) {
      updates.push({ configKey: 'site.copyrightEn', configValue: form.value.copyrightEn.trim() })
    }
    if (updates.length === 0) {
      ElMessage.info(t('page.cfgSite.noChanges'))
      return
    }

    saving.value = true
    try {
      if (updates.length === 1) await updateConfig(updates[0])
      else await batchUpdateConfig(updates)
      ElMessage.success(t('page.cfgSite.saved'))
      await load()
    } catch {
      // 拦截器已提示
    } finally {
      saving.value = false
    }
  }

  const pickLogo = () => fileInput.value?.click()

  const onPick = async (event: Event) => {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    if (file.size > 2 * 1024 * 1024) {
      ElMessage.error(t('page.cfgSite.logoSizeExceeded'))
      return
    }

    uploading.value = true
    try {
      await uploadSiteLogo(file, file.name)
      ElMessage.success(t('page.cfgSite.logoUpdated'))
      await siteStore.load(true)
    } catch {
      // 拦截器已提示
    } finally {
      uploading.value = false
    }
  }

  const resetLogo = async () => {
    uploading.value = true
    try {
      await updateConfig({ configKey: 'site.logo', configValue: '' })
      ElMessage.success(t('page.cfgSite.logoReset'))
      await siteStore.load(true)
    } catch {
      // 拦截器已提示
    } finally {
      uploading.value = false
    }
  }

  onMounted(load)
</script>

<style lang="scss" scoped>
  .site-sub-tabs {
    :deep(.el-tabs__header) {
      margin-bottom: 16px;
    }
  }

  .site-form {
    max-width: 640px;
  }

  .logo-field {
    display: flex;
    gap: 16px;
    align-items: flex-start;
  }

  .logo-preview {
    width: 64px;
    height: 64px;
    padding: 6px;
    overflow: hidden;
    background: var(--default-box-color);
    border: 1px solid var(--art-card-border);
    border-radius: var(--art-radius-md);

    img {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
  }

  .logo-actions {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .tip {
    color: var(--el-text-color-secondary);
    font-size: 12px;
  }

  .hidden-file {
    display: none;
  }

  .footer {
    margin-top: 8px;
  }
</style>
