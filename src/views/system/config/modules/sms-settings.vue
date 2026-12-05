<!-- 短信配置：签名与模板按服务商分页维护 -->
<template>
  <div v-loading="loading">
    <ElTabs v-model="activeTab">
      <ElTabPane :label="$t('page.cfgSms.tabGeneral')" name="general">
        <ElForm
          :model="form"
          label-width="160px"
          class="cfg-form"
          :disabled="!canWrite"
          @submit.prevent
        >
          <ElFormItem :label="$t('page.cfgSms.sendEnabled')">
            <ElSwitch v-model="sendEnabled" />
            <span class="tip">{{ $t('page.cfgSms.sendEnabledTip') }}</span>
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgSms.currentProvider')">
            <ElSelect v-model="form['sms.current_provider']" style="width: 200px">
              <ElOption
                v-for="p in providerOptions"
                :key="p.value"
                :label="p.label"
                :value="p.value"
              />
            </ElSelect>
            <span class="tip">{{ $t('page.cfgSms.signatureTip') }}</span>
          </ElFormItem>
        </ElForm>

        <!-- 测试发送 -->
        <div v-if="canWrite" class="test-box">
          <div class="test-title">{{ $t('page.cfgSms.testSend') }}</div>
          <ElInput
            v-model="smsTarget"
            :placeholder="$t('page.cfgSms.targetPlaceholder')"
            maxlength="11"
            style="width: 240px"
          />
          <ElButton type="primary" :loading="testing" @click="onTestSms">
            {{ $t('page.cfgSms.testSend') }}
          </ElButton>
        </div>
      </ElTabPane>

      <ElTabPane :label="$t('page.cfgSms.tabAliyun')" name="aliyun">
        <ElForm
          :model="form"
          label-width="160px"
          class="cfg-form"
          :disabled="!canWrite"
          @submit.prevent
        >
          <ElFormItem :label="$t('page.cfgSms.signature')">
            <ElInput
              v-model="form['sms.aliyun.sign_name']"
              :placeholder="$t('page.cfgSms.signaturePlaceholder')"
            />
          </ElFormItem>
          <div class="group-title">
            {{ $t('page.cfgSms.templateGroup') }}
            <span class="tip">{{ $t('page.cfgSms.templateGroupTip') }}</span>
          </div>
          <ElFormItem v-for="tpl in templateTypes" :key="tpl.key" :label="tpl.label">
            <ElInput
              v-model="form[`sms.aliyun.${tpl.key}`]"
              :placeholder="$t('page.cfgSms.templateIdPlaceholder')"
            />
          </ElFormItem>
          <div class="group-title">{{ $t('page.cfgSms.tabAliyun') }}</div>
          <ElFormItem :label="$t('page.cfgSms.accessKeyId')">
            <ElInput v-model="form['sms.aliyun.access_key_id']" :placeholder="secretPlaceholder" />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgSms.accessKeySecret')">
            <ElInput
              v-model="form['sms.aliyun.access_key_secret']"
              :placeholder="secretPlaceholder"
            />
          </ElFormItem>
        </ElForm>
      </ElTabPane>

      <ElTabPane :label="$t('page.cfgSms.tabTencent')" name="tencent">
        <ElForm
          :model="form"
          label-width="160px"
          class="cfg-form"
          :disabled="!canWrite"
          @submit.prevent
        >
          <ElFormItem :label="$t('page.cfgSms.signature')">
            <ElInput
              v-model="form['sms.tencent.sign_name']"
              :placeholder="$t('page.cfgSms.signaturePlaceholder')"
            />
          </ElFormItem>
          <div class="group-title">
            {{ $t('page.cfgSms.templateGroup') }}
            <span class="tip">{{ $t('page.cfgSms.templateGroupTip') }}</span>
          </div>
          <ElFormItem v-for="tpl in templateTypes" :key="tpl.key" :label="tpl.label">
            <ElInput
              v-model="form[`sms.tencent.${tpl.key}`]"
              :placeholder="$t('page.cfgSms.templateIdPlaceholder')"
            />
          </ElFormItem>
          <div class="group-title">{{ $t('page.cfgSms.tabTencent') }}</div>
          <ElFormItem label="SecretId">
            <ElInput v-model="form['sms.tencent.secret_id']" :placeholder="secretPlaceholder" />
          </ElFormItem>
          <ElFormItem label="SecretKey">
            <ElInput v-model="form['sms.tencent.secret_key']" :placeholder="secretPlaceholder" />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgSms.sdkAppId')">
            <ElInput
              v-model="form['sms.tencent.sdk_app_id']"
              :placeholder="$t('page.cfgSms.sdkAppIdPlaceholder')"
            />
          </ElFormItem>
        </ElForm>
      </ElTabPane>

      <ElTabPane :label="$t('page.cfgSms.tabVolcengine')" name="volcengine">
        <ElForm
          :model="form"
          label-width="160px"
          class="cfg-form"
          :disabled="!canWrite"
          @submit.prevent
        >
          <ElFormItem :label="$t('page.cfgSms.signature')">
            <ElInput
              v-model="form['sms.volcengine.sign_name']"
              :placeholder="$t('page.cfgSms.signaturePlaceholder')"
            />
          </ElFormItem>
          <div class="group-title">
            {{ $t('page.cfgSms.templateGroup') }}
            <span class="tip">{{ $t('page.cfgSms.templateGroupTip') }}</span>
          </div>
          <ElFormItem v-for="tpl in templateTypes" :key="tpl.key" :label="tpl.label">
            <ElInput
              v-model="form[`sms.volcengine.${tpl.key}`]"
              :placeholder="$t('page.cfgSms.templateIdPlaceholder')"
            />
          </ElFormItem>
          <div class="group-title">{{ $t('page.cfgSms.tabVolcengine') }}</div>
          <ElFormItem :label="$t('page.cfgSms.volcAccount')">
            <ElInput
              v-model="form['sms.volcengine.account']"
              :placeholder="$t('page.cfgSms.volcAccountPlaceholder')"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgSms.accessKeyId')">
            <ElInput
              v-model="form['sms.volcengine.access_key_id']"
              :placeholder="secretPlaceholder"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgSms.accessKeySecret')">
            <ElInput
              v-model="form['sms.volcengine.access_key_secret']"
              :placeholder="secretPlaceholder"
            />
          </ElFormItem>
        </ElForm>
      </ElTabPane>
    </ElTabs>

    <div class="footer">
      <ElButton v-if="canWrite" type="primary" size="small" :loading="saving" @click="save">
        {{ $t('page.cfgSms.saveConfig') }}
      </ElButton>
    </div>
  </div>
</template>

<script setup lang="ts">
  import {
    ElButton,
    ElForm,
    ElFormItem,
    ElInput,
    ElMessage,
    ElOption,
    ElSelect,
    ElSwitch,
    ElTabPane,
    ElTabs
  } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import { batchUpdateConfig, fetchConfigList, updateConfig } from '@/api/config'
  import { testSms } from '@/api/notify'

  defineOptions({ name: 'SmsSettings' })

  const { t } = useI18n()

  const canWrite = inject(
    'systemConfigCanWrite',
    computed(() => true)
  )

  const PREFIX = 'sms.'
  /** 只有凭证类字段脱敏；签名与模板明文保存、明文回显 */
  const SENSITIVE_KEYS = [
    'sms.aliyun.access_key_id',
    'sms.aliyun.access_key_secret',
    'sms.tencent.secret_id',
    'sms.tencent.secret_key',
    'sms.volcengine.access_key_id',
    'sms.volcengine.access_key_secret'
  ]

  const activeTab = ref('general')
  const loading = ref(false)
  const saving = ref(false)
  const form = ref<Record<string, string>>({})
  const original = ref<Record<string, string>>({})
  const secretPlaceholder = computed(() => t('page.cfgSms.secretPlaceholder'))

  /** 正式发送开关：true=真实下发 / false=仅日志 */
  const sendEnabled = ref(true)
  const smsTarget = ref('')
  const testing = ref(false)

  const providerOptions = computed(() => [
    { label: t('page.cfgSms.providerAliyun'), value: 'aliyun' },
    { label: t('page.cfgSms.providerTencent'), value: 'tencent' },
    { label: t('page.cfgSms.providerVolcengine'), value: 'volcengine' }
  ])

  /** 5 类业务模板，页签内按服务商前缀拼接完整配置键 */
  const templateTypes = computed(() => [
    { key: 'template.login', label: t('page.cfgSms.templateLogin') },
    { key: 'template.register', label: t('page.cfgSms.templateRegister') },
    { key: 'template.change_password', label: t('page.cfgSms.templateChangePassword') },
    { key: 'template.change_phone_number', label: t('page.cfgSms.templateChangePhone') },
    { key: 'template.change_email', label: t('page.cfgSms.templateChangeEmail') }
  ])

  const load = async () => {
    loading.value = true
    try {
      const list = await fetchConfigList()
      const items = list.filter((i) => i.configKey.startsWith(PREFIX))
      const values: Record<string, string> = {}
      for (const item of items) values[item.configKey] = item.configValue ?? ''
      form.value = { ...values }
      original.value = { ...values }
      sendEnabled.value = (values['sms.enabled'] ?? 'true') !== 'false'
    } catch {
      // 拦截器已提示
    } finally {
      loading.value = false
    }
  }

  const onTestSms = async () => {
    const target = smsTarget.value.trim()
    if (!/^1\d{10}$/.test(target)) {
      ElMessage.warning(t('page.cfgSms.invalidPhone'))
      return
    }
    testing.value = true
    try {
      const res = await testSms(target)
      ElMessage.success(res || t('page.cfgSms.sent'))
    } catch (e) {
      ElMessage.error((e as any)?.message || t('page.cfgSms.sendFailed'))
    } finally {
      testing.value = false
    }
  }

  const save = async () => {
    saving.value = true
    try {
      form.value['sms.enabled'] = String(sendEnabled.value)
      const updates: { configKey: string; configValue: string }[] = []
      for (const [key, value] of Object.entries(form.value)) {
        const oldVal = original.value[key] ?? ''
        if (value === oldVal) continue
        if (SENSITIVE_KEYS.includes(key)) {
          if (value.includes('****')) continue
        }
        updates.push({ configKey: key, configValue: value })
      }
      if (updates.length === 0) {
        ElMessage.info(t('page.cfgSms.noChanges'))
        return
      }
      if (updates.length === 1) await updateConfig(updates[0])
      else await batchUpdateConfig(updates)
      ElMessage.success(t('page.cfgSms.saved'))
      await load()
    } catch {
      // 拦截器已提示
    } finally {
      saving.value = false
    }
  }

  onMounted(load)
</script>

<style lang="scss" scoped>
  .cfg-form {
    max-width: 640px;
  }

  .group-title {
    margin: 8px 0 4px;
    padding-bottom: 6px;
    border-bottom: 1px solid var(--el-border-color-lighter);
    font-weight: 600;
    color: var(--el-text-color-regular);
  }

  .tip {
    margin-left: 12px;
    color: var(--el-text-color-secondary);
    font-size: 12px;
  }

  .test-box {
    display: flex;
    align-items: center;
    gap: 8px;
    max-width: 640px;
    padding: 12px 0;
  }

  .test-title {
    font-weight: 600;
  }

  .footer {
    margin-top: 8px;
  }
</style>
