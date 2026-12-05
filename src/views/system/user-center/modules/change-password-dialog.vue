<template>
  <ElDialog
    v-model="visible"
    :title="$t('page.systemUserCenter.changePasswordTitle')"
    width="460px"
    :close-on-click-modal="false"
    @closed="onClosed"
  >
    <ElAlert
      type="info"
      :closable="false"
      show-icon
      :title="$t('page.systemUserCenter.passwordTip')"
      class="pwd-tip"
    />

    <ElForm ref="formRef" :model="form" :rules="rules" label-position="top" @submit.prevent>
      <!-- 已绑定手机号/邮箱：先验证绑定账号，通过后无需旧密码 -->
      <div v-if="security.bound" class="security-block">
        <div class="security-title">{{ $t('page.systemUserCenter.boundVerifyTitle') }}</div>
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

      <ElFormItem
        v-else-if="security.loaded"
        :label="$t('page.systemUserCenter.currentPassword')"
        prop="oldPassword"
      >
        <ElInput
          v-model="form.oldPassword"
          type="password"
          show-password
          :placeholder="$t('page.systemUserCenter.loginPasswordPlaceholder')"
        />
      </ElFormItem>

      <ElFormItem :label="$t('page.systemUserCenter.newPassword')" prop="newPassword">
        <ElInput
          v-model="form.newPassword"
          type="password"
          show-password
          :placeholder="$t('page.systemUserCenter.newPasswordPlaceholder')"
        />
        <div v-if="form.newPassword" class="strength">
          <span
            v-for="i in 3"
            :key="i"
            class="strength__bar"
            :class="[{ on: strength.score >= i }, `level-${strength.score}`]"
          ></span>
          <span class="strength__label" :class="`level-${strength.score}`">
            {{ strength.label }}
          </span>
        </div>
      </ElFormItem>

      <ElFormItem :label="$t('page.systemUserCenter.confirmPassword')" prop="confirmPassword">
        <ElInput
          v-model="form.confirmPassword"
          type="password"
          show-password
          :placeholder="$t('page.systemUserCenter.confirmPasswordPlaceholder')"
          @keyup.enter="onSubmit"
        />
      </ElFormItem>
    </ElForm>

    <template #footer>
      <ElButton @click="visible = false">{{ $t('page.common.cancel') }}</ElButton>
      <ElButton type="primary" :loading="submitting" @click="onSubmit">
        {{ $t('page.systemUserCenter.confirmChange') }}
      </ElButton>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import { ElMessage } from 'element-plus'
  import type { FormInstance, FormRules } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import { changePassword, confirmBoundChannelCode, fetchSecurityChannel, sendBoundChannelCode } from '@/api/profile'

  const props = defineProps<{
    modelValue: boolean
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

  const formRef = ref<FormInstance>()
  const form = reactive({
    oldPassword: '',
    newPassword: '',
    confirmPassword: ''
  })
  const submitting = ref(false)

  const security = reactive({
    loaded: false,
    bound: false,
    channel: 'phone' as 'phone' | 'email',
    maskedContact: ''
  })
  const boundCode = ref('')
  const boundSending = ref(false)
  const boundVerifying = ref(false)
  const boundCountdown = ref(0)
  const boundVerifyId = ref('')
  const ticket = ref('')
  const boundTimer = ref<ReturnType<typeof setInterval> | null>(null)

  watch(
    () => props.modelValue,
    (open) => {
      if (open) loadSecurity()
    },
    { immediate: true }
  )

  const loadSecurity = async () => {
    security.loaded = false
    try {
      const res = await fetchSecurityChannel()
      security.bound = !!res.bound
      security.channel = (res.channel as 'phone' | 'email') || 'phone'
      security.maskedContact = res.maskedContact || ''
    } catch {
      security.bound = false
    } finally {
      security.loaded = true
    }
  }

  const startBoundCountdown = (seconds: number) => {
    boundCountdown.value = seconds > 0 ? seconds : 60
    if (boundTimer.value) clearInterval(boundTimer.value)
    boundTimer.value = setInterval(() => {
      boundCountdown.value -= 1
      if (boundCountdown.value <= 0) {
        if (boundTimer.value) clearInterval(boundTimer.value)
        boundTimer.value = null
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
      startBoundCountdown(res.resendIntervalSeconds)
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
      ticket.value = await confirmBoundChannelCode(boundVerifyId.value, boundCode.value.trim(), 'password')
      ElMessage.success(t('page.systemUserCenter.boundVerified'))
    } finally {
      boundVerifying.value = false
    }
  }

  const validateConfirm = (
    _rule: unknown,
    value: string,
    callback: (e?: string | Error) => void
  ) => {
    if (!value) return callback(new Error(t('page.systemUserCenter.confirmPasswordRequired')))
    if (value !== form.newPassword)
      return callback(new Error(t('page.systemUserCenter.passwordMismatch')))
    callback()
  }

  const rules = computed<FormRules>(() => ({
    oldPassword: security.bound
      ? []
      : [
          {
            required: true,
            message: t('page.systemUserCenter.currentPasswordRequired'),
            trigger: 'blur'
          }
        ],
    newPassword: [
      { required: true, message: t('page.systemUserCenter.newPasswordRequired'), trigger: 'blur' },
      { min: 6, max: 30, message: t('page.systemUserCenter.passwordLength'), trigger: 'blur' }
    ],
    confirmPassword: [{ validator: validateConfirm, trigger: 'blur' }]
  }))

  /** 密码强度：长度 ≥8、含字母、含数字/符号 */
  const strength = computed(() => {
    const v = form.newPassword
    let score = 0
    if (v.length >= 6) score++
    if (v.length >= 10) score++
    if (/[a-zA-Z]/.test(v) && /\d/.test(v)) score++
    const label =
      score <= 1
        ? t('page.systemUserCenter.strengthWeak')
        : score === 2
          ? t('page.systemUserCenter.strengthMedium')
          : t('page.systemUserCenter.strengthStrong')
    return { score, label }
  })

  const onSubmit = async () => {
    if (!formRef.value) return
    const valid = await formRef.value.validate().catch(() => false)
    if (!valid) return
    if (security.bound && !ticket.value) {
      ElMessage.warning(t('page.systemUserCenter.boundVerifyRequired'))
      return
    }

    submitting.value = true
    try {
      await changePassword(
        security.bound ? '' : form.oldPassword,
        form.newPassword,
        ticket.value || undefined
      )
      ElMessage.success(t('page.systemUserCenter.passwordChanged'))
      emit('success')
      visible.value = false
    } finally {
      submitting.value = false
    }
  }

  const onClosed = () => {
    formRef.value?.resetFields()
    form.oldPassword = ''
    form.newPassword = ''
    form.confirmPassword = ''
    boundCode.value = ''
    boundVerifyId.value = ''
    ticket.value = ''
    boundCountdown.value = 0
    security.bound = false
    security.loaded = false
    if (boundTimer.value) clearInterval(boundTimer.value)
    boundTimer.value = null
  }
</script>

<style lang="scss" scoped>
  .pwd-tip {
    margin-bottom: 18px;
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

  .strength {
    display: flex;
    align-items: center;
    gap: 4px;
    width: 100%;
    margin-top: 8px;

    &__bar {
      height: 4px;
      flex: 1;
      border-radius: var(--art-radius-2xs);
      background: var(--el-border-color-lighter);
      transition: background-color 0.2s;

      &.level-1.on {
        background: var(--el-color-danger);
      }

      &.level-2.on {
        background: var(--el-color-warning);
      }

      &.level-3.on {
        background: var(--el-color-success);
      }

      &.level-0.on {
        background: var(--el-color-danger);
      }
    }

    &__label {
      width: 24px;
      flex-shrink: 0;
      font-size: 12px;
      text-align: right;

      &.level-0,
      &.level-1 {
        color: var(--el-color-danger);
      }

      &.level-2 {
        color: var(--el-color-warning);
      }

      &.level-3 {
        color: var(--el-color-success);
      }
    }
  }
</style>
