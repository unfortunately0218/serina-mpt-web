<!-- 邮件配置：发件人邮箱与模板按服务商分页维护 -->
<template>
  <div v-loading="loading">
    <ElTabs v-model="activeTab">
      <ElTabPane :label="$t('page.cfgSes.tabGeneral')" name="general">
        <ElForm
          :model="form"
          label-width="160px"
          class="cfg-form"
          :disabled="!canWrite"
          @submit.prevent
        >
          <ElFormItem :label="$t('page.cfgSes.sendEnabled')">
            <ElSwitch v-model="sendEnabled" />
            <span class="tip">{{ $t('page.cfgSes.sendEnabledTip') }}</span>
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgSes.currentProvider')">
            <ElSelect v-model="form['ses.current_provider']" style="width: 200px">
              <ElOption
                v-for="p in providerOptions"
                :key="p.value"
                :label="p.label"
                :value="p.value"
              />
            </ElSelect>
            <span class="tip">{{ $t('page.cfgSes.senderEmailTip') }}</span>
          </ElFormItem>
        </ElForm>

        <!-- 测试发送 -->
        <div v-if="canWrite" class="test-box">
          <div class="test-title">{{ $t('page.cfgSes.testSend') }}</div>
          <ElInput
            v-model="emailTarget"
            :placeholder="$t('page.cfgSes.emailTargetPlaceholder')"
            style="width: 280px"
          />
          <ElButton type="primary" :loading="testing" @click="onTestEmail">
            {{ $t('page.cfgSes.testSend') }}
          </ElButton>
        </div>
      </ElTabPane>

      <ElTabPane :label="$t('page.cfgSes.tabAliyun')" name="aliyun">
        <ElForm
          :model="form"
          label-width="160px"
          class="cfg-form"
          :disabled="!canWrite"
          @submit.prevent
        >
          <ElFormItem :label="$t('page.cfgSes.senderEmail')">
            <ElInput
              v-model="form['ses.aliyun.email_address']"
              :placeholder="$t('page.cfgSes.senderEmailPlaceholder')"
            />
          </ElFormItem>
          <div class="group-title">
            {{ $t('page.cfgSes.templateGroup') }}
            <span class="tip">{{ $t('page.cfgSes.templateGroupTip') }}</span>
          </div>
          <ElFormItem v-for="tpl in templateTypes" :key="tpl.key" :label="tpl.label">
            <ElInput
              v-model="form[`ses.aliyun.${tpl.key}`]"
              :placeholder="$t('page.cfgSes.templateIdPlaceholder')"
            />
          </ElFormItem>
          <div class="group-title">{{ $t('page.cfgSes.tabAliyun') }}</div>
          <ElFormItem :label="$t('page.cfgSes.accessKeyId')">
            <ElInput v-model="form['ses.aliyun.access_key_id']" :placeholder="secretPlaceholder" />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgSes.accessKeySecret')">
            <ElInput
              v-model="form['ses.aliyun.access_key_secret']"
              :placeholder="secretPlaceholder"
            />
          </ElFormItem>
        </ElForm>
      </ElTabPane>

      <ElTabPane :label="$t('page.cfgSes.tabTencent')" name="tencent">
        <ElAlert
          type="info"
          :closable="false"
          show-icon
          :title="$t('page.cfgSes.tencentAlertTitle')"
          :description="$t('page.cfgSes.tencentAlertDesc')"
          class="tab-alert"
        />
        <ElForm
          :model="form"
          label-width="160px"
          class="cfg-form"
          :disabled="!canWrite"
          @submit.prevent
        >
          <ElFormItem :label="$t('page.cfgSes.senderEmail')">
            <ElInput
              v-model="form['ses.tencent.email_address']"
              :placeholder="$t('page.cfgSes.senderEmailPlaceholder')"
            />
          </ElFormItem>
          <div class="group-title">
            {{ $t('page.cfgSes.templateGroup') }}
            <span class="tip">{{ $t('page.cfgSes.templateGroupTip') }}</span>
          </div>
          <ElFormItem v-for="tpl in templateTypes" :key="tpl.key" :label="tpl.label">
            <ElInput
              v-model="form[`ses.tencent.${tpl.key}`]"
              :placeholder="$t('page.cfgSes.templateIdPlaceholder')"
            />
          </ElFormItem>
          <div class="group-title">{{ $t('page.cfgSes.tabTencent') }}</div>
          <ElFormItem label="SecretId">
            <ElInput v-model="form['ses.tencent.secret_id']" :placeholder="secretPlaceholder" />
          </ElFormItem>
          <ElFormItem label="SecretKey">
            <ElInput v-model="form['ses.tencent.secret_key']" :placeholder="secretPlaceholder" />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgSes.region')">
            <ElSelect v-model="form['ses.tencent.region']" style="width: 220px">
              <ElOption :label="$t('page.cfgSes.regionHongkong')" value="ap-hongkong" />
              <ElOption :label="$t('page.cfgSes.regionGuangzhou')" value="ap-guangzhou" />
            </ElSelect>
            <span class="tip">{{ $t('page.cfgSes.regionTip') }}</span>
          </ElFormItem>
        </ElForm>
      </ElTabPane>

      <ElTabPane :label="$t('page.cfgSes.tabVolcengine')" name="volcengine">
        <ElForm
          :model="form"
          label-width="160px"
          class="cfg-form"
          :disabled="!canWrite"
          @submit.prevent
        >
          <ElFormItem :label="$t('page.cfgSes.senderEmail')">
            <ElInput
              v-model="form['ses.volcengine.email_address']"
              :placeholder="$t('page.cfgSes.senderEmailPlaceholder')"
            />
          </ElFormItem>
          <div class="group-title">
            {{ $t('page.cfgSes.templateGroup') }}
            <span class="tip">{{ $t('page.cfgSes.templateGroupTip') }}</span>
          </div>
          <ElFormItem v-for="tpl in templateTypes" :key="tpl.key" :label="tpl.label">
            <ElInput
              v-model="form[`ses.volcengine.${tpl.key}`]"
              :placeholder="$t('page.cfgSes.templateIdPlaceholder')"
            />
          </ElFormItem>
          <div class="group-title">{{ $t('page.cfgSes.tabVolcengine') }}</div>
          <ElFormItem :label="$t('page.cfgSes.account')">
            <ElInput
              v-model="form['ses.volcengine.account']"
              :placeholder="$t('page.cfgSes.accountPlaceholder')"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgSes.accessKeyId')">
            <ElInput
              v-model="form['ses.volcengine.access_key_id']"
              :placeholder="secretPlaceholder"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgSes.accessKeySecret')">
            <ElInput
              v-model="form['ses.volcengine.access_key_secret']"
              :placeholder="secretPlaceholder"
            />
          </ElFormItem>
        </ElForm>
      </ElTabPane>

      <ElTabPane :label="$t('page.cfgSes.tabSmtp')" name="smtp">
        <ElForm
          :model="form"
          label-width="160px"
          class="cfg-form"
          :disabled="!canWrite"
          @submit.prevent
        >
          <ElFormItem :label="$t('page.cfgSes.smtpFrom')">
            <ElInput
              v-model="form['ses.smtp.from']"
              :placeholder="$t('page.cfgSes.smtpFromPlaceholder')"
            />
          </ElFormItem>
          <div class="group-title">{{ $t('page.cfgSes.tabSmtp') }}</div>
          <ElFormItem :label="$t('page.cfgSes.smtpHost')">
            <ElInput
              v-model="form['ses.smtp.host']"
              :placeholder="$t('page.cfgSes.smtpHostPlaceholder')"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgSes.port')">
            <ElInput
              v-model="form['ses.smtp.port']"
              :placeholder="$t('page.cfgSes.portPlaceholder')"
              style="width: 200px"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgSes.enableSsl')">
            <ElSwitch v-model="smtpSsl" />
            <span class="tip">{{ $t('page.cfgSes.enableSslTip') }}</span>
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgSes.smtpAuth')">
            <ElSwitch v-model="smtpAuth" />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgSes.smtpUsername')">
            <ElInput
              v-model="form['ses.smtp.username']"
              :placeholder="$t('page.cfgSes.smtpUsernamePlaceholder')"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgSes.smtpPassword')">
            <ElInput
              v-model="form['ses.smtp.password']"
              type="password"
              show-password
              :placeholder="secretPlaceholder"
            />
          </ElFormItem>
        </ElForm>
      </ElTabPane>
    </ElTabs>

    <div class="footer">
      <ElButton v-if="canWrite" type="primary" size="small" :loading="saving" @click="save">
        {{ $t('page.cfgSes.saveConfig') }}
      </ElButton>
    </div>
  </div>
</template>

<script setup lang="ts">
  import {
    ElAlert,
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
  import { testEmail } from '@/api/notify'

  defineOptions({ name: 'SesSettings' })

  const { t } = useI18n()

  const canWrite = inject(
    'systemConfigCanWrite',
    computed(() => true)
  )

  const PREFIX = 'ses.'
  /** 只有凭证类字段脱敏；发件人与模板明文保存、明文回显 */
  const SENSITIVE_KEYS = [
    'ses.aliyun.access_key_id',
    'ses.aliyun.access_key_secret',
    'ses.tencent.secret_id',
    'ses.tencent.secret_key',
    'ses.volcengine.access_key_id',
    'ses.volcengine.access_key_secret',
    'ses.smtp.password'
  ]

  const activeTab = ref('general')
  const loading = ref(false)
  const saving = ref(false)
  const form = ref<Record<string, string>>({})
  const original = ref<Record<string, string>>({})
  const secretPlaceholder = computed(() => t('page.cfgSes.secretPlaceholder'))

  const smtpSsl = ref(true)
  const smtpAuth = ref(true)

  /** 正式发送开关：true=真实下发 / false=仅日志 */
  const sendEnabled = ref(true)
  const emailTarget = ref('')
  const testing = ref(false)

  const providerOptions = computed(() => [
    { label: t('page.cfgSes.providerSmtp'), value: 'smtp' },
    { label: t('page.cfgSes.providerAliyun'), value: 'aliyun' },
    { label: t('page.cfgSes.providerTencent'), value: 'tencent' },
    { label: t('page.cfgSes.providerVolcengine'), value: 'volcengine' }
  ])

  /** 5 类业务模板，页签内按服务商前缀拼接完整配置键 */
  const templateTypes = computed(() => [
    { key: 'template.login', label: t('page.cfgSes.templateLogin') },
    { key: 'template.register', label: t('page.cfgSes.templateRegister') },
    { key: 'template.change_password', label: t('page.cfgSes.templateChangePassword') },
    { key: 'template.change_phone_number', label: t('page.cfgSes.templateChangePhone') },
    { key: 'template.change_email', label: t('page.cfgSes.templateChangeEmail') }
  ])

  const load = async () => {
    loading.value = true
    try {
      const list = await fetchConfigList()
      const items = list.filter((i) => i.configKey.startsWith(PREFIX))
      const values: Record<string, string> = {}
      for (const item of items) values[item.configKey] = item.configValue ?? ''
      if (!values['ses.tencent.region']) values['ses.tencent.region'] = 'ap-hongkong'
      form.value = { ...values }
      original.value = { ...values }
      smtpSsl.value = (values['ses.smtp.ssl'] ?? 'true') !== 'false'
      smtpAuth.value = (values['ses.smtp.auth'] ?? 'true') !== 'false'
      sendEnabled.value = (values['ses.enabled'] ?? 'true') !== 'false'
    } catch {
      // 拦截器已提示
    } finally {
      loading.value = false
    }
  }

  const onTestEmail = async () => {
    const target = emailTarget.value.trim()
    if (!/^\S+@\S+\.\S+$/.test(target)) {
      ElMessage.warning(t('page.cfgSes.invalidEmail'))
      return
    }
    testing.value = true
    try {
      const res = await testEmail(target)
      ElMessage.success(res || t('page.cfgSes.sent'))
    } catch (e) {
      ElMessage.error((e as any)?.message || t('page.cfgSes.sendFailed'))
    } finally {
      testing.value = false
    }
  }

  const save = async () => {
    saving.value = true
    try {
      // 开关类配置写入 form，走统一 diff/脱敏逻辑
      form.value['ses.smtp.ssl'] = String(smtpSsl.value)
      form.value['ses.smtp.auth'] = String(smtpAuth.value)
      form.value['ses.enabled'] = String(sendEnabled.value)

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
        ElMessage.info(t('page.cfgSes.noChanges'))
        return
      }
      if (updates.length === 1) await updateConfig(updates[0])
      else await batchUpdateConfig(updates)
      ElMessage.success(t('page.cfgSes.saved'))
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

  .tab-alert {
    max-width: 640px;
    margin-bottom: 16px;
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
