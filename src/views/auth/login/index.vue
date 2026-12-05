<!-- 登录页：Element Plus + Apple 风格 -->
<template>
  <div class="login-page">
    <div class="login-page__ambient" aria-hidden="true">
      <span class="ambient-orb ambient-orb--one" />
      <span class="ambient-orb ambient-orb--two" />
    </div>

    <main class="login-shell">
      <section class="login-brand">
        <div class="login-brand__top">
          <img :src="logoSrc" alt="" class="login-brand__logo" />
          <span class="login-brand__name">{{ siteStore.title }}</span>
        </div>

        <div class="login-brand__copy">
          <p class="login-brand__eyebrow">FASHION · OPERATIONS</p>
          <h1>{{ t('login.leftView.title') }}</h1>
          <p>{{ t('login.leftView.subTitle') }}</p>
        </div>

        <div class="login-brand__art" aria-hidden="true">
          <span class="brand-orb brand-orb--core" />
          <span class="brand-orb brand-orb--ring brand-orb--ring-a" />
          <span class="brand-orb brand-orb--ring brand-orb--ring-b" />
          <span class="brand-orb brand-orb--dot brand-orb--dot-a" />
          <span class="brand-orb brand-orb--dot brand-orb--dot-b" />
        </div>

        <p class="login-brand__footnote">MPT · Product Operations Platform</p>
      </section>

      <section class="login-panel">
        <div class="login-panel__actions">
          <ElDropdown v-if="shouldShowLanguage" trigger="click" @command="changeLanguage">
            <ElButton text circle class="login-icon-btn" aria-label="切换语言">
              <Icon icon="ri:translate-2" width="18" />
            </ElButton>
            <template #dropdown>
              <ElDropdownMenu>
                <ElDropdownItem
                  v-for="item in languageOptions"
                  :key="item.value"
                  :command="item.value"
                  :class="{ 'is-current': locale === item.value }"
                >
                  {{ item.label }}
                </ElDropdownItem>
              </ElDropdownMenu>
            </template>
          </ElDropdown>

          <ElButton
            v-if="shouldShowThemeToggle"
            text
            circle
            class="login-icon-btn"
            :aria-label="isDark ? '切换到浅色外观' : '切换到深色外观'"
            @click="themeAnimation"
          >
            <Icon :icon="isDark ? 'ri:sun-fill' : 'ri:moon-line'" width="18" />
          </ElButton>
        </div>

        <div class="login-panel__body">
          <header class="login-heading">
            <p class="login-heading__eyebrow">WELCOME BACK</p>
            <h2>{{ $t('page.login.title') }}</h2>
            <p>{{ $t('page.login.subTitle') }}</p>
          </header>

          <ElTabs v-model="loginType" class="login-tabs" @tab-change="handleTabChange">
            <ElTabPane :label="$t('page.login.tab.password')" name="password" />
            <ElTabPane
              v-if="capabilities.codeLoginEnabled"
              :label="$t('page.login.tab.code')"
              name="code"
            />
          </ElTabs>

          <ElForm
            ref="formRef"
            :model="formData"
            :rules="rules"
            :key="formKey"
            class="login-form"
            @keyup.enter="handleSubmit"
          >
            <template v-if="loginType === 'password'">
              <ElFormItem prop="username">
                <ElInput
                  v-model.trim="formData.username"
                  size="large"
                  clearable
                  :placeholder="$t('page.login.placeholder.username')"
                >
                  <template #prefix>
                    <Icon icon="ri:user-3-line" width="17" />
                  </template>
                </ElInput>
              </ElFormItem>
              <ElFormItem prop="password">
                <ElInput
                  v-model.trim="formData.password"
                  type="password"
                  size="large"
                  autocomplete="off"
                  show-password
                  :placeholder="$t('page.login.placeholder.password')"
                >
                  <template #prefix>
                    <Icon icon="ri:lock-2-line" width="17" />
                  </template>
                </ElInput>
              </ElFormItem>
            </template>

            <template v-else>
              <ElFormItem prop="contact">
                <ElInput
                  v-model.trim="formData.contact"
                  size="large"
                  clearable
                  :placeholder="$t('page.login.placeholder.contact')"
                >
                  <template #prefix>
                    <Icon icon="ri:mail-line" width="17" />
                  </template>
                </ElInput>
              </ElFormItem>
              <ElFormItem prop="code">
                <div class="code-row">
                  <ElInput
                    v-model.trim="formData.code"
                    size="large"
                    maxlength="8"
                    :placeholder="$t('page.login.placeholder.code')"
                  >
                    <template #prefix>
                      <Icon icon="ri:shield-check-line" width="17" />
                    </template>
                  </ElInput>
                  <ElButton
                    class="code-btn"
                    size="large"
                    :loading="sending"
                    :disabled="counting"
                    @click="sendCode"
                  >
                    {{ counting ? `${countdown}s` : $t('page.login.code.sendBtn') }}
                  </ElButton>
                </div>
              </ElFormItem>
            </template>

            <div class="login-verify-wrap">
              <LoginDragVerify
                ref="dragVerify"
                v-model="isPassing"
                :text="$t('page.login.sliderText')"
                :success-text="$t('page.login.sliderSuccessText')"
              />
              <p v-if="!isPassing && isClickPass" class="login-error">
                {{ $t('page.login.placeholder.slider') }}
              </p>
            </div>

            <ElButton
              class="login-submit"
              type="primary"
              size="large"
              :loading="loading"
              @click="handleSubmit"
            >
              {{ $t('page.login.btnText') }}
            </ElButton>
          </ElForm>
        </div>

        <footer class="login-panel__footer">
          <SiteFooter variant="panel" />
        </footer>
      </section>
    </main>
  </div>
</template>

<script setup lang="ts">
  import { Icon } from '@iconify/vue'
  import { useUserStore } from '@/store/modules/user'
  import { useSiteStore } from '@/store/modules/site'
  import { useI18n } from 'vue-i18n'
  import { HttpError } from '@/utils/http/error'
  import {
    fetchLoginByPassword,
    createLoginCipher,
    fetchSendLoginCode,
    fetchLoginByCode,
    fetchLoginCapabilities
  } from '@/api/auth'
  import {
    ElNotification,
    ElMessage,
    ElTabs,
    ElTabPane,
    type FormInstance,
    type FormRules
  } from 'element-plus'
  import { useSettingStore } from '@/store/modules/setting'
  import { useHeaderBar } from '@/hooks/core/useHeaderBar'
  import { resolveAssetUrl } from '@/utils/asset'
  import { themeAnimation } from '@/utils/ui/animation'
  import { languageOptions } from '@/locales'
  import defaultLogo from '@imgs/common/logo.png'
  import LoginDragVerify from '@/components/core/views/login/LoginDragVerify.vue'
  import SiteFooter from '@/components/core/others/site-footer/index.vue'
  import type { LanguageEnum } from '@/enums/appEnum'

  defineOptions({ name: 'Login' })

  const settingStore = useSettingStore()
  const { isDark } = storeToRefs(settingStore)
  const { t, locale } = useI18n()
  const { shouldShowLanguage, shouldShowThemeToggle } = useHeaderBar()
  const formKey = ref(0)

  // 监听语言切换，重置表单
  watch(locale, () => {
    formKey.value++
  })

  const dragVerify = ref<{ reset: () => void }>()

  const userStore = useUserStore()
  const router = useRouter()
  const route = useRoute()
  const isPassing = ref(false)
  const isClickPass = ref(false)

  const siteStore = useSiteStore()
  const formRef = ref<FormInstance>()
  const logoSrc = computed(() => resolveAssetUrl(siteStore.logoUrl) || defaultLogo)

  type LoginType = 'password' | 'code'
  const loginType = ref<LoginType>('password')

  // 登录能力开关：后台未配置短信/邮件时不显示验证码登录
  const capabilities = ref<Api.Auth.LoginCapabilities>({
    codeLoginEnabled: false,
    smsEnabled: false,
    emailEnabled: false
  })

  const formData = reactive({
    username: '',
    password: '',
    contact: '',
    code: ''
  })

  // 验证码流程状态
  let cipher: Api.Auth.LoginCipher | null = null
  const verifyId = ref('')
  const counting = ref(false)
  const countdown = ref(0)
  const sending = ref(false)
  let countdownTimer: ReturnType<typeof setInterval> | null = null

  const validateContact = (_rule: unknown, value: string, callback: (error?: Error) => void) => {
    if (!value) {
      callback(new Error(t('page.login.code.contactRequired')))
      return
    }
    // 一个输入框自动识别：手机号或邮箱任一合法即可
    const isPhone = /^1[3-9]\d{9}$/.test(value)
    const isEmail = /^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+$/.test(value)
    if (!isPhone && !isEmail) callback(new Error(t('page.login.code.contactInvalid')))
    else callback()
  }

  const rules = computed<FormRules>(() => ({
    username: [{ required: true, message: t('page.login.placeholder.username'), trigger: 'blur' }],
    password: [{ required: true, message: t('page.login.placeholder.password'), trigger: 'blur' }],
    contact: [{ validator: validateContact, trigger: 'blur' }],
    code: [{ required: true, message: t('page.login.code.codeRequired'), trigger: 'blur' }]
  }))

  const loading = ref(false)

  const startCountdown = (seconds: number) => {
    if (countdownTimer) clearInterval(countdownTimer)
    countdown.value = seconds
    counting.value = true
    countdownTimer = setInterval(() => {
      countdown.value--
      if (countdown.value <= 0) {
        counting.value = false
        if (countdownTimer) clearInterval(countdownTimer)
      }
    }, 1000)
  }

  const resetCodeFlow = () => {
    cipher = null
    verifyId.value = ''
    formData.code = ''
    if (countdownTimer) clearInterval(countdownTimer)
    counting.value = false
    countdown.value = 0
  }

  const handleTabChange = () => {
    resetCodeFlow()
    isClickPass.value = false
  }

  const changeLanguage = (lang: LanguageEnum) => {
    if (locale.value === lang) return
    locale.value = lang
    userStore.setLanguage(lang)
  }

  // 初始化：拉取登录能力开关，未配置短信/邮件渠道则不显示验证码登录入口
  fetchLoginCapabilities()
    .then((res) => {
      if (res) {
        capabilities.value = res
        if (!res.codeLoginEnabled && loginType.value !== 'password') {
          loginType.value = 'password'
        }
      }
    })
    .catch(() => {})

  // 确保登录页也能拿到后台配置的站点标题、Logo 与备案号
  onMounted(() => {
    siteStore.load()
  })

  // 发送验证码
  const sendCode = async () => {
    if (!formRef.value) return
    try {
      await formRef.value.validateField('contact')
    } catch {
      return
    }
    // 同样需要先通过拖拽验证
    if (!isPassing.value) {
      isClickPass.value = true
      return
    }

    sending.value = true
    try {
      const c = await createLoginCipher()
      cipher = c
      const res = await fetchSendLoginCode(c, formData.contact)
      if (res) {
        verifyId.value = res.verifyId
        startCountdown(res.resendIntervalSeconds || 60)
        if (res.devCode) {
          formData.code = res.devCode
          ElNotification({
            title: t('page.login.code.devTitle'),
            message: t('page.login.code.devMessage'),
            type: 'info',
            duration: 3000
          })
        }
      }
    } catch (error) {
      cipher = null
      verifyId.value = ''
      if (!(error instanceof HttpError)) {
        console.error('[Login] send code error:', error)
      }
    } finally {
      sending.value = false
    }
  }

  // 登录
  const handleSubmit = async () => {
    if (!formRef.value) return

    try {
      // 表单验证
      await formRef.value.validate()

      // 拖拽验证
      if (!isPassing.value) {
        isClickPass.value = true
        return
      }

      loading.value = true

      let token: Api.Auth.LoginToken | null | undefined
      if (loginType.value === 'password') {
        // 密码登录请求（RSA + AES 加密）
        token = await fetchLoginByPassword(formData.username, formData.password)
      } else {
        // 验证码登录
        if (!verifyId.value || !cipher) {
          ElMessage.warning(t('page.login.code.pleaseSendFirst'))
          return
        }
        token = await fetchLoginByCode(cipher, verifyId.value, formData.code)
      }

      if (!token?.accessToken) {
        throw new Error('Login failed - no token received')
      }

      // 保存令牌和登录状态
      userStore.setToken(token.accessToken, token.refreshToken)
      userStore.setLoginStatus(true)

      // 登录成功提示
      showLoginSuccessNotice()

      // 跳转
      const redirect = route.query.redirect as string
      router.push(redirect || '/')
    } catch (error) {
      if (!(error instanceof HttpError)) {
        console.error('[Login] Unexpected error:', error)
      }
    } finally {
      loading.value = false
      resetDragVerify()
    }
  }

  // 重置拖拽验证
  const resetDragVerify = () => {
    dragVerify.value?.reset()
  }

  // 登录成功提示
  const showLoginSuccessNotice = () => {
    setTimeout(() => {
      ElNotification({
        title: t('page.login.success.title'),
        type: 'success',
        duration: 2500,
        zIndex: 10000,
        message: `${t('page.login.success.message')}, ${siteStore.title}!`
      })
    }, 1000)
  }
</script>

<style scoped lang="scss" src="./index.scss"></style>
