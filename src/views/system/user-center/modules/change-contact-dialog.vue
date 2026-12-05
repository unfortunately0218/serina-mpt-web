<template>
  <ElDialog
    v-model="visible"
    :title="
      channel === 'phone'
        ? $t('page.systemUserCenter.changePhoneTitle')
        : $t('page.systemUserCenter.changeEmailTitle')
    "
    width="460px"
    :close-on-click-modal="false"
    @closed="onClosed"
  >
    <ElForm label-position="top" class="change-contact" @submit.prevent>
      <ElFormItem
        :label="
          channel === 'phone'
            ? $t('page.systemUserCenter.currentPhone')
            : $t('page.systemUserCenter.currentEmail')
        "
      >
        <span class="dim-value">
          {{ currentMasked || $t('page.systemUserCenter.unbound') }}
        </span>
      </ElFormItem>

      <!-- 已绑定手机号/邮箱：先验证绑定账号，验证通过后才允许发送新联系方式验证码 -->
      <div v-if="security.bound" class="security-block">
        <div class="security-title">
          {{ $t('page.systemUserCenter.boundVerifyTitle') }}
        </div>
        <div class="security-desc">
          {{
            $t('page.systemUserCenter.boundVerifyDesc', {
              channel:
                security.channel === 'email'
                  ? $t('page.systemUserCenter.boundEmail')
                  : $t('page.systemUserCenter.boundPhone'),
              contact: security.maskedContact
            })
          }}
        </div>
        <div class="code-row">
          <ElInput
            v-model="boundCode"
            :placeholder="$t('page.systemUserCenter.verifyCodePlaceholder')"
            maxlength="6"
            :disabled="!!ticket"
          />
          <ElButton
            :disabled="boundCountdown > 0 || !!ticket"
            :loading="boundSending"
            class="code-btn"
            @click="onSendBoundCode"
          >
            {{
              boundCountdown > 0
                ? $t('page.systemUserCenter.resendIn', { seconds: boundCountdown })
                : $t('page.systemUserCenter.sendCode')
            }}
          </ElButton>
        </div>
        <div class="security-actions">
          <ElTag v-if="ticket" type="success" size="small">
            {{ $t('page.systemUserCenter.boundVerified') }}
          </ElTag>
          <ElButton
            v-else
            type="primary"
            link
            :loading="boundVerifying"
            :disabled="!boundVerifyId || boundCode.trim().length < 4"
            @click="onVerifyBoundCode"
          >
            {{ $t('page.systemUserCenter.verifyBound') }}
          </ElButton>
        </div>
      </div>

      <!-- 未绑定任何联系方式时才回退到旧密码 -->
      <ElFormItem
        v-else-if="security.loaded"
        :label="$t('page.systemUserCenter.loginPassword')"
        required
      >
        <ElInput
          v-model="form.password"
          type="password"
          show-password
          :placeholder="$t('page.systemUserCenter.loginPasswordPlaceholder')"
        />
      </ElFormItem>

      <ElFormItem
        :label="
          channel === 'phone'
            ? $t('page.systemUserCenter.newPhone')
            : $t('page.systemUserCenter.newEmail')
        "
        required
      >
        <ElInput v-model="form.contact" :placeholder="contactPlaceholder" />
      </ElFormItem>

      <ElFormItem :label="$t('page.systemUserCenter.newContactVerifyCode')" required>
        <div class="code-row">
          <ElInput
            v-model="form.code"
            :placeholder="$t('page.systemUserCenter.verifyCodePlaceholder')"
            maxlength="6"
          />
          <ElButton
            :disabled="countdown > 0 || sending || !securityReady"
            :loading="sending"
            class="code-btn"
            @click="onSendCode"
          >
            {{
              countdown > 0
                ? $t('page.systemUserCenter.resendIn', { seconds: countdown })
                : $t('page.systemUserCenter.sendCode')
            }}
          </ElButton>
        </div>
      </ElFormItem>
    </ElForm>

    <template #footer>
      <ElButton @click="visible = false">{{ $t('page.common.cancel') }}</ElButton>
      <ElButton type="primary" :loading="submitting" @click="onConfirm">
        {{ $t('page.common.confirm') }}
      </ElButton>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import { ElMessage } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import {
    confirmBoundChannelCode,
    confirmChangeContactCode,
    fetchSecurityChannel,
    sendBoundChannelCode,
    sendChangeContactCode
  } from '@/api/profile'

  const props = defineProps<{
    modelValue: boolean
    channel: 'phone' | 'email'
    currentMasked?: string
  }>()

  const emit = defineEmits<{
    (e: 'update:modelValue', v: boolean): void
    (e: 'success'): void
  }>()

  const { t } = useI18n()

  const visible = computed({
    get: () => props.modelValue,
    set: (v) => emit('update:modelValue', v)
  })

  const form = reactive({
    contact: '',
    password: '',
    code: ''
  })

  const security = reactive({
    loaded: false,
    loading: false,
    bound: false,
    channel: 'phone' as 'phone' | 'email',
    maskedContact: ''
  })

  // 绑定账号验证
  const boundCode = ref('')
  const boundSending = ref(false)
  const boundVerifying = ref(false)
  const boundCountdown = ref(0)
  const boundVerifyId = ref('')
  const ticket = ref('')
  const boundTimer = ref<ReturnType<typeof setInterval> | null>(null)

  // 新联系方式验证
  const sending = ref(false)
  const submitting = ref(false)
  const countdown = ref(0)
  const verifyId = ref('')
  const timer = ref<ReturnType<typeof setInterval> | null>(null)

  const contactPlaceholder = computed(() =>
    props.channel === 'phone'
      ? t('page.systemUserCenter.newPhonePlaceholder')
      : t('page.systemUserCenter.newEmailPlaceholder')
  )

  /** 已绑定时必须先完成绑定账号验证；未绑定时直接可用旧密码 */
  const securityReady = computed(() => (security.bound ? !!ticket.value : security.loaded))

  watch(
    () => props.modelValue,
    (open) => {
      if (open) loadSecurity()
    },
    { immediate: true }
  )

  const loadSecurity = async () => {
    security.loading = true
    security.loaded = false
    try {
      const res = await fetchSecurityChannel()
      security.bound = !!res.bound
      security.channel = (res.channel as 'phone' | 'email') || 'phone'
      security.maskedContact = res.maskedContact || ''
    } catch {
      // 查询失败时按未绑定处理，后端仍会做旧密码兜底校验
      security.bound = false
    } finally {
      security.loaded = true
      security.loading = false
    }
  }

  const startCountdown = (
    target: { value: number },
    timerRef: { value: ReturnType<typeof setInterval> | null },
    seconds: number
  ) => {
    target.value = seconds > 0 ? seconds : 60
    if (timerRef.value) clearInterval(timerRef.value)
    timerRef.value = setInterval(() => {
      target.value -= 1
      if (target.value <= 0) {
        if (timerRef.value) clearInterval(timerRef.value)
        timerRef.value = null
      }
    }, 1000)
  }

  const onSendBoundCode = async () => {
    boundSending.value = true
    try {
      const res = await sendBoundChannelCode()
      boundVerifyId.value = res.verifyId
      security.maskedContact = res.maskedContact || security.maskedContact
      ElMessage.success(t('page.systemUserCenter.codeSent'))
      startCountdown(boundCountdown, boundTimer, res.resendIntervalSeconds)
    } finally {
      boundSending.value = false
    }
  }

  const onVerifyBoundCode = async () => {
    if (!boundVerifyId.value || !boundCode.value.trim()) {
      ElMessage.warning(t('page.systemUserCenter.codeRequired'))
      return
    }
    boundVerifying.value = true
    try {
      ticket.value = await confirmBoundChannelCode(boundVerifyId.value, boundCode.value.trim(), 'change-contact')
      ElMessage.success(t('page.systemUserCenter.boundVerified'))
    } finally {
      boundVerifying.value = false
    }
  }

  const validateContact = () => {
    const v = form.contact.trim()
    if (!v) return t('page.systemUserCenter.contactRequired')
    if (props.channel === 'phone' && !/^1\d{10}$/.test(v))
      return t('page.systemUserCenter.phoneInvalid')
    if (props.channel === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))
      return t('page.systemUserCenter.emailInvalid')
    return ''
  }

  const onSendCode = async () => {
    const err = validateContact()
    if (err) {
      ElMessage.warning(err)
      return
    }
    if (security.bound && !ticket.value) {
      ElMessage.warning(t('page.systemUserCenter.boundVerifyRequired'))
      return
    }
    if (!security.bound && !form.password) {
      ElMessage.warning(t('page.systemUserCenter.passwordRequired'))
      return
    }
    sending.value = true
    try {
      const res = await sendChangeContactCode(
        form.contact.trim(),
        security.bound ? '' : form.password,
        ticket.value || undefined
      )
      verifyId.value = res.verifyId
      ElMessage.success(t('page.systemUserCenter.codeSent'))
      startCountdown(countdown, timer, res.resendIntervalSeconds)
    } finally {
      sending.value = false
    }
  }

  const onConfirm = async () => {
    const err = validateContact()
    if (err) {
      ElMessage.warning(err)
      return
    }
    if (security.bound && !ticket.value) {
      ElMessage.warning(t('page.systemUserCenter.boundVerifyRequired'))
      return
    }
    if (!security.bound && !form.password) {
      ElMessage.warning(t('page.systemUserCenter.passwordRequired'))
      return
    }
    if (!verifyId.value || !form.code.trim()) {
      ElMessage.warning(t('page.systemUserCenter.codeRequired'))
      return
    }
    submitting.value = true
    try {
      await confirmChangeContactCode(verifyId.value, form.code.trim())
      ElMessage.success(t('page.systemUserCenter.contactChanged'))
      visible.value = false
      emit('success')
    } finally {
      submitting.value = false
    }
  }

  const onClosed = () => {
    form.contact = ''
    form.password = ''
    form.code = ''
    verifyId.value = ''
    boundCode.value = ''
    boundVerifyId.value = ''
    ticket.value = ''
    countdown.value = 0
    boundCountdown.value = 0
    security.bound = false
    security.loaded = false
    if (timer.value) clearInterval(timer.value)
    if (boundTimer.value) clearInterval(boundTimer.value)
    timer.value = null
    boundTimer.value = null
  }
</script>

<style lang="scss" scoped>
  .change-contact {
    .dim-value {
      color: var(--el-text-color-secondary);
    }

    .security-block {
      margin-bottom: 18px;
      padding: 12px 14px;
      border: 1px solid var(--art-gray-300);
      border-radius: var(--art-radius-md);
      background: var(--art-gray-100);
    }

    .security-title {
      font-size: 13px;
      font-weight: 500;
      color: var(--art-gray-900);
    }

    .security-desc {
      margin: 4px 0 10px;
      font-size: 12px;
      color: var(--el-text-color-secondary);
      line-height: 1.6;
    }

    .security-actions {
      display: flex;
      justify-content: flex-end;
      margin-top: 8px;
    }

    .code-row {
      display: flex;
      width: 100%;
      gap: 8px;
    }

    .code-btn {
      flex-shrink: 0;
      width: 110px;
    }
  }
</style>
