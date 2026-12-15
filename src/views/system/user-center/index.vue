<!-- 个人中心页面：基本资料 + 账号安全（密码/手机/邮箱）+ 登录记录 -->
<template>
  <div class="user-center">
    <div class="uc-layout">
      <!-- 左侧：个人名片 + 安全概览 -->
      <aside class="uc-side">
        <section class="art-card-sm uc-profile">
          <div class="uc-profile__cover">
            <img src="@imgs/user/bg.webp" alt="" />
            <span class="uc-profile__status" :class="{ off: !accountEnabled }">
              <i class="dot"></i>
              {{
                accountEnabled
                  ? $t('page.systemUserCenter.accountNormal')
                  : $t('page.systemUserCenter.accountDisabled')
              }}
            </span>
            <span v-if="usedDays > 0" class="uc-profile__days">
              {{ $t('page.systemUserCenter.usedDays', { days: usedDays }) }}
            </span>
          </div>

          <div class="uc-profile__body">
            <div class="avatar-wrap" @click="openCrop">
              <CompressedImg v-if="hasAvatar" class="avatar-img" :src="avatarUrl" alt="avatar" />
              <div v-else class="avatar-placeholder">
                <ElIcon class="text-gray-500 text-3xl"><User /></ElIcon>
              </div>
              <div class="avatar-mask">
                <ArtSvgIcon icon="ri:camera-line" />
                <span>{{ $t('page.systemUserCenter.changeAvatar') }}</span>
              </div>
            </div>

            <h2 class="uc-profile__name">{{ displayName }}</h2>
            <p class="uc-profile__account">@{{ userInfo.userName }}</p>

            <div class="uc-profile__roles">
              <ElTag v-for="r in roleTags" :key="r" size="small" effect="light" round>
                {{ r }}
              </ElTag>
            </div>

            <div class="uc-profile__contacts">
              <div class="contact-row">
                <ArtSvgIcon icon="ri:mail-line" />
                <span :class="{ empty: !userInfo.email }">
                  {{ maskEmail(userInfo.email) || $t('page.systemUserCenter.emailUnbound') }}
                </span>
              </div>
              <div class="contact-row">
                <ArtSvgIcon icon="ri:smartphone-line" />
                <span :class="{ empty: !userInfo.phone }">
                  {{ maskPhone(userInfo.phone) || $t('page.systemUserCenter.phoneUnbound') }}
                </span>
              </div>
            </div>

            <div class="uc-profile__meta">
              <div class="meta-item">
                <span>{{ $t('page.systemUserCenter.userId') }}</span>
                <b>{{ userInfo.userId ? `#${userInfo.userId}` : '-' }}</b>
              </div>
              <div class="meta-item">
                <span>{{ $t('page.systemUserCenter.registerTime') }}</span>
                <b>{{ formatDate(userInfo.createTime) }}</b>
              </div>
            </div>
          </div>
        </section>

        <section class="art-card-sm uc-card uc-overview">
          <div class="uc-card__head">
            <div>
              <h3>{{ $t('page.systemUserCenter.securityOverview') }}</h3>
              <p>{{ $t('page.systemUserCenter.securityOverviewDesc') }}</p>
            </div>
          </div>

          <div class="uc-overview__main">
            <ElProgress
              type="dashboard"
              :percentage="securityScore"
              :width="106"
              :stroke-width="9"
              :color="securityMeta.color"
            />
            <div class="uc-overview__info">
              <strong :style="{ color: securityMeta.color }">{{ securityMeta.label }}</strong>
              <span>
                {{
                  $t('page.systemUserCenter.securityEnabledCount', {
                    ok: securityOkCount,
                    total: securityItems.length
                  })
                }}
              </span>
              <small>{{ securityHint }}</small>
            </div>
          </div>

          <ul class="uc-overview__list">
            <li v-for="item in securityItems" :key="item.key">
              <ArtSvgIcon
                :icon="item.ok ? 'ri:checkbox-circle-fill' : 'ri:circle-line'"
                :class="item.ok ? 'is-ok' : 'is-todo'"
              />
              <span>{{ item.label }}</span>
              <em :class="item.ok ? 'is-ok' : 'is-todo'">
                {{
                  item.ok
                    ? $t('page.systemUserCenter.statusOn')
                    : $t('page.systemUserCenter.statusOff')
                }}
              </em>
            </li>
          </ul>

          <div class="uc-overview__profile">
            <div class="profile-head">
              <span>{{ $t('page.systemUserCenter.profileComplete') }}</span>
              <b>{{ profilePercent }}%</b>
            </div>
            <ElProgress :percentage="profilePercent" :show-text="false" :stroke-width="6" />
            <p>
              {{
                $t(
                  profilePending.length
                    ? 'page.systemUserCenter.profileDonePending'
                    : 'page.systemUserCenter.profileDone',
                  {
                    done: profileDone,
                    total: profileItems.length,
                    items: profilePending.join($t('page.systemUserCenter.listSeparator'))
                  }
                )
              }}
            </p>
          </div>
        </section>
      </aside>

      <!-- 右侧：基本资料 / 账号安全 / 最近登录 -->
      <main class="uc-main">
        <section class="art-card-sm uc-card">
          <div class="uc-card__head">
            <div>
              <h3>{{ $t('page.systemUserCenter.basicInfo') }}</h3>
              <p>{{ $t('page.systemUserCenter.basicInfoDesc') }}</p>
            </div>
          </div>

          <div class="setting-list">
            <div class="setting-row">
              <div class="setting-label">
                <span>{{ $t('page.systemUserCenter.nickname') }}</span>
                <small>{{ $t('page.systemUserCenter.nicknameDesc') }}</small>
              </div>
              <div class="setting-control">
                <template v-if="nicknameEditing">
                  <ElInput
                    ref="nicknameInputRef"
                    v-model="nicknameDraft"
                    :placeholder="$t('page.systemUserCenter.nicknamePlaceholder')"
                    maxlength="50"
                    show-word-limit
                    class="setting-input"
                    @keyup.enter="saveNickname"
                    @keyup.esc="cancelNicknameEdit"
                  />
                  <ElButton
                    type="primary"
                    :loading="nicknameSaving"
                    :disabled="!nicknameDirty || !nicknameDraft.trim()"
                    @click="saveNickname"
                  >
                    {{ $t('page.common.save') }}
                  </ElButton>
                  <ElButton text @click="cancelNicknameEdit">
                    {{ $t('page.common.cancel') }}
                  </ElButton>
                </template>
                <template v-else>
                  <span class="setting-value">
                    {{ userInfo.nickname || $t('page.systemUserCenter.notSet') }}
                  </span>
                  <ElButton plain size="small" @click="startNicknameEdit">
                    {{ $t('page.systemUserCenter.editAction') }}
                  </ElButton>
                </template>
              </div>
            </div>

            <div class="setting-row">
              <div class="setting-label">
                <span>{{ $t('page.systemUserCenter.username') }}</span>
                <small>{{ $t('page.systemUserCenter.usernameDesc') }}</small>
              </div>
              <div class="setting-control">
                <span class="setting-value">{{ userInfo.userName || '-' }}</span>
              </div>
            </div>

            <div class="setting-row">
              <div class="setting-label">
                <span>{{ $t('page.systemUserCenter.role') }}</span>
                <small>{{ $t('page.systemUserCenter.roleDesc') }}</small>
              </div>
              <div class="setting-control">
                <ElTag v-for="r in roleTags" :key="r" size="small" effect="plain" round>
                  {{ r }}
                </ElTag>
                <span v-if="!roleTags.length" class="setting-value">-</span>
              </div>
            </div>

            <div class="setting-row">
              <div class="setting-label">
                <span>{{ $t('page.systemUserCenter.lastUpdated') }}</span>
                <small>{{ $t('page.systemUserCenter.lastUpdatedDesc') }}</small>
              </div>
              <div class="setting-control">
                <span class="setting-value">{{ formatDateTime(userInfo.updateTime) }}</span>
              </div>
            </div>
          </div>
        </section>

        <section class="art-card-sm uc-card">
          <div class="uc-card__head">
            <div>
              <h3>{{ $t('page.systemUserCenter.menuDisplay') }}</h3>
              <p>{{ $t('page.systemUserCenter.menuDisplayDesc') }}</p>
            </div>
          </div>

          <div class="setting-list">
            <div class="setting-row">
              <div class="setting-label">
                <span>{{ $t('page.systemUserCenter.menuSidebarLabel') }}</span>
                <small>{{ $t('page.systemUserCenter.menuSidebarDesc') }}</small>
              </div>
              <div class="setting-control">
                <span class="setting-value">
                  {{
                    hiddenMenuCount
                      ? $t('page.systemUserCenter.menuHiddenCount', { count: hiddenMenuCount })
                      : $t('page.systemUserCenter.menuAllVisible')
                  }}
                </span>
                <ElButton plain size="small" @click="openMenuVisibility">
                  {{ $t('page.systemUserCenter.manageMenus') }}
                </ElButton>
              </div>
            </div>
          </div>
        </section>

        <section class="art-card-sm uc-card">
          <div class="uc-card__head">
            <div>
              <h3>{{ $t('page.systemUserCenter.accountSecurity') }}</h3>
              <p>{{ $t('page.systemUserCenter.accountSecurityDesc') }}</p>
            </div>
            <span class="uc-card__hint">
              {{
                $t('page.systemUserCenter.securityItemsCount', {
                  ok: securityOkCount,
                  total: securityItems.length
                })
              }}
            </span>
          </div>

          <ul class="security-list">
            <li class="security-item">
              <div class="security-icon is-lock">
                <ArtSvgIcon icon="ri:lock-password-line" />
              </div>
              <div class="security-info">
                <div class="security-title">
                  {{ $t('page.systemUserCenter.loginPassword') }}
                  <span class="state-tag is-ok">{{ $t('page.systemUserCenter.passwordSet') }}</span>
                </div>
                <p>{{ $t('page.systemUserCenter.passwordDesc') }}</p>
              </div>
              <ElButton plain size="small" @click="passwordVisible = true">
                {{ $t('page.systemUserCenter.changePassword') }}
              </ElButton>
            </li>

            <li class="security-item">
              <div class="security-icon is-phone">
                <ArtSvgIcon icon="ri:smartphone-line" />
              </div>
              <div class="security-info">
                <div class="security-title">
                  {{ $t('page.systemUserCenter.phone') }}
                  <span class="state-tag" :class="userInfo.phone ? 'is-ok' : 'is-warn'">
                    {{
                      userInfo.phone
                        ? $t('page.systemUserCenter.bound')
                        : $t('page.systemUserCenter.unbound')
                    }}
                  </span>
                </div>
                <p>
                  {{
                    userInfo.phone
                      ? maskPhone(userInfo.phone)
                      : $t('page.systemUserCenter.phoneDesc')
                  }}
                </p>
              </div>
              <ElButton plain size="small" @click="openContact('phone')">
                {{
                  userInfo.phone
                    ? $t('page.systemUserCenter.rebind')
                    : $t('page.systemUserCenter.bind')
                }}
              </ElButton>
            </li>

            <li class="security-item">
              <div class="security-icon is-email">
                <ArtSvgIcon icon="ri:mail-line" />
              </div>
              <div class="security-info">
                <div class="security-title">
                  {{ $t('page.systemUserCenter.email') }}
                  <span class="state-tag" :class="userInfo.email ? 'is-ok' : 'is-warn'">
                    {{
                      userInfo.email
                        ? $t('page.systemUserCenter.bound')
                        : $t('page.systemUserCenter.unbound')
                    }}
                  </span>
                </div>
                <p>
                  {{
                    userInfo.email
                      ? maskEmail(userInfo.email)
                      : $t('page.systemUserCenter.emailDesc')
                  }}
                </p>
              </div>
              <ElButton plain size="small" @click="openContact('email')">
                {{
                  userInfo.email
                    ? $t('page.systemUserCenter.rebind')
                    : $t('page.systemUserCenter.bind')
                }}
              </ElButton>
            </li>
          </ul>
        </section>

        <section class="art-card-sm uc-card">
          <div class="uc-card__head">
            <div>
              <h3>{{ $t('page.systemUserCenter.recentLogin') }}</h3>
              <p>{{ $t('page.systemUserCenter.recentLoginDesc') }}</p>
            </div>
            <ElButton text size="small" :loading="loginLoading" @click="loadLoginRecords">
              <ArtSvgIcon icon="ri:refresh-line" class="mr-1" />
              {{ $t('page.common.refresh') }}
            </ElButton>
          </div>

          <div v-loading="loginLoading" class="login-list">
            <div v-if="!loginRecords.length && !loginLoading" class="login-empty">
              <ArtSvgIcon icon="ri:history-line" />
              <span>{{ $t('page.systemUserCenter.noLoginRecords') }}</span>
            </div>

            <div v-for="(row, idx) in loginRecords" :key="row.id ?? idx" class="login-item">
              <i class="login-dot" :class="row.status === 1 ? 'is-ok' : 'is-fail'"></i>
              <div class="login-main">
                <div class="login-title">
                  {{ row.action }}
                  <ElTag
                    :type="row.status === 1 ? 'success' : 'danger'"
                    size="small"
                    effect="plain"
                  >
                    {{
                      row.status === 1
                        ? $t('page.systemUserCenter.success')
                        : $t('page.systemUserCenter.failed')
                    }}
                  </ElTag>
                </div>
                <div class="login-sub">
                  <span>{{ parseDevice(row.userAgent) }}</span>
                  <span class="sep">·</span>
                  <span>IP {{ row.ip || '-' }}</span>
                </div>
              </div>
              <span class="login-time">{{ formatDateTime(row.createTime) }}</span>
            </div>
          </div>
        </section>
      </main>
    </div>

    <ElDialog
      v-model="menuDialogVisible"
      :title="$t('page.systemUserCenter.menuVisibilityTitle')"
      width="620px"
      append-to-body
      destroy-on-close
    >
      <p class="menu-visibility-tip">
        {{ $t('page.systemUserCenter.menuVisibilityHint') }}
      </p>
      <div v-loading="menuLoading" class="menu-visibility-list">
        <div v-if="!menuLoading && !flatMenuOptions.length" class="menu-visibility-empty">
          {{ $t('page.systemUserCenter.menuVisibilityEmpty') }}
        </div>
        <div
          v-for="item in flatMenuOptions"
          :key="item.node.id"
          class="menu-visibility-row"
          :style="{ paddingLeft: `${10 + item.level * 22}px` }"
          :class="{ 'is-disabled': item.ancestorHidden }"
        >
          <ElSwitch
            :model-value="!(item.ancestorHidden || isDraftMenuHidden(item.node.path))"
            :disabled="item.ancestorHidden"
            size="small"
            @change="(value) => toggleMenuPath(item.node.path, Boolean(value))"
          />
          <div class="menu-visibility-text">
            <span>{{ item.node.name }}</span>
            <small>{{ item.node.path }}</small>
          </div>
        </div>
      </div>
      <template #footer>
        <div class="menu-visibility-footer">
          <ElButton text :disabled="menuSaving" @click="resetMenuVisibility">
            {{ $t('page.systemUserCenter.menuShowAll') }}
          </ElButton>
          <div>
            <ElButton :disabled="menuSaving" @click="menuDialogVisible = false">
              {{ $t('page.common.cancel') }}
            </ElButton>
            <ElButton type="primary" :loading="menuSaving" @click="saveMenuVisibility">
              {{ $t('page.common.save') }}
            </ElButton>
          </div>
        </div>
      </template>
    </ElDialog>

    <AvatarCropDialog
      v-model="avatarDialogVisible"
      :has-avatar="!!avatarUrl"
      @success="onAvatarSuccess"
    />
    <ChangeContactDialog
      v-model="contactVisible"
      :channel="contactChannel"
      :current-masked="currentContactMasked"
      @success="refreshUser"
    />
    <ChangePasswordDialog v-model="passwordVisible" @success="refreshUser" />
  </div>
</template>

<script setup lang="ts">
  import { useI18n } from 'vue-i18n'
  import { useUserStore } from '@/store/modules/user'
  import { useMenuStore } from '@/store/modules/menu'
  import { fetchGetUserInfo, fetchUpdateProfile } from '@/api/auth'
  import {
    fetchLoginRecords,
    fetchMenuOptions,
    updateMenuVisibility,
    type LoginRecord,
    type UserMenuOptionNode
  } from '@/api/profile'
  import { resolveAssetUrl } from '@/utils/asset'
  import { ElIcon, ElMessage } from 'element-plus'
  import { User } from '@element-plus/icons-vue'
  import AvatarCropDialog from './modules/avatar-crop-dialog.vue'
  import ChangeContactDialog from './modules/change-contact-dialog.vue'
  import ChangePasswordDialog from './modules/change-password-dialog.vue'
  import CompressedImg from '@/components/business/compressed-img.vue'

  defineOptions({ name: 'UserCenter' })

  const { t } = useI18n()

  const ROLE_LABELS = computed<Record<string, string>>(() => ({
    ROLE_ADMIN: t('page.systemUserCenter.roleAdmin'),
    ROLE_USER: t('page.systemUserCenter.roleUser')
  }))

  const userStore = useUserStore()
  const userInfo = computed(() => userStore.getUserInfo)

  const avatarUrl = computed(() => resolveAssetUrl(userInfo.value?.avatar) || '')
  const hasAvatar = computed(() => !!avatarUrl.value)
  const displayName = computed(
    () => userInfo.value?.nickname?.trim() || userInfo.value?.userName || '-'
  )
  const roleTags = computed(() =>
    (userInfo.value?.roles || []).map((r) => ROLE_LABELS.value[r] || r.replace(/^ROLE_/, ''))
  )
  const accountEnabled = computed(() => userInfo.value?.enabled !== 0)

  const nicknameEditing = ref(false)
  const nicknameDraft = ref('')
  const nicknameSaving = ref(false)
  const nicknameInputRef = ref<{ focus: () => void }>()
  const nicknameDirty = computed(() => nicknameDraft.value !== (userInfo.value?.nickname || ''))

  const avatarDialogVisible = ref(false)
  const contactVisible = ref(false)
  const passwordVisible = ref(false)
  const contactChannel = ref<'phone' | 'email'>('phone')

  const loginRecords = ref<LoginRecord[]>([])
  const loginLoading = ref(false)

  // ---- 个人菜单显示设置 ----
  interface FlatMenuItem {
    node: UserMenuOptionNode
    level: number
    ancestorHidden: boolean
  }

  const menuDialogVisible = ref(false)
  const menuLoading = ref(false)
  const menuSaving = ref(false)
  const menuDialogTree = ref<UserMenuOptionNode[]>([])
  const hiddenMenuDraft = ref<string[]>([])
  const hiddenMenuCount = computed(() => userInfo.value?.hiddenMenuPaths?.length ?? 0)

  const flatMenuOptions = computed<FlatMenuItem[]>(() => {
    const hidden = new Set(hiddenMenuDraft.value)
    const flatten = (
      nodes: UserMenuOptionNode[],
      level = 0,
      parentPaths: string[] = [],
      ancestorHidden = false
    ): FlatMenuItem[] =>
      nodes.flatMap((node) => {
        const duplicatePath = parentPaths.includes(node.path)
        const selfHidden = ancestorHidden || hidden.has(node.path)
        const row = duplicatePath ? [] : [{ node, level, ancestorHidden }]
        return [
          ...row,
          ...flatten(node.children ?? [], level + 1, [...parentPaths, node.path], selfHidden)
        ]
      })
    return flatten(menuDialogTree.value)
  })

  const isDraftMenuHidden = (path: string) => hiddenMenuDraft.value.includes(path)

  const toggleMenuPath = (path: string, visible: boolean) => {
    if (visible) {
      hiddenMenuDraft.value = hiddenMenuDraft.value.filter((item) => item !== path)
    } else if (!hiddenMenuDraft.value.includes(path)) {
      hiddenMenuDraft.value = [...hiddenMenuDraft.value, path]
    }
  }

  const resetMenuVisibility = () => {
    hiddenMenuDraft.value = []
  }

  const openMenuVisibility = async () => {
    menuDialogVisible.value = true
    menuLoading.value = true
    try {
      const data = await fetchMenuOptions()
      menuDialogTree.value = data.items ?? []
      hiddenMenuDraft.value = [...(data.hiddenPaths ?? [])]
    } finally {
      menuLoading.value = false
    }
  }

  const saveMenuVisibility = async () => {
    menuSaving.value = true
    try {
      await updateMenuVisibility(hiddenMenuDraft.value)
      const hidden = [...hiddenMenuDraft.value]
      userStore.info.hiddenMenuPaths = hidden
      useMenuStore().applyHiddenMenuPaths(hidden)
      ElMessage.success(t('page.systemUserCenter.menuSaveSuccess'))
      menuDialogVisible.value = false
    } finally {
      menuSaving.value = false
    }
  }

  const currentContactMasked = computed(() =>
    contactChannel.value === 'phone'
      ? maskPhone(userInfo.value?.phone)
      : maskEmail(userInfo.value?.email)
  )

  /** 手机脱敏：138****1234 */
  const maskPhone = (p?: string) => {
    const v = (p || '').trim()
    if (!v) return ''
    if (/^\d{11}$/.test(v)) return `${v.slice(0, 3)}****${v.slice(7)}`
    return v
  }

  /** 邮箱脱敏：首字符 + *** + @域名 */
  const maskEmail = (e?: string) => {
    const v = (e || '').trim()
    if (!v) return ''
    const at = v.indexOf('@')
    if (at <= 1) return v
    return `${v[0]}***@${v.slice(at + 1)}`
  }

  const formatDateTime = (v?: string | null) => (v ? v.replace('T', ' ').slice(0, 19) : '-')
  const formatDate = (v?: string | null) => (v ? v.replace('T', ' ').slice(0, 10) : '-')

  /** 注册使用天数（当天记为 1 天） */
  const usedDays = computed(() => {
    const raw = userInfo.value?.createTime
    if (!raw) return 0
    const start = new Date(raw.replace(' ', 'T')).getTime()
    if (Number.isNaN(start)) return 0
    return Math.max(1, Math.floor((Date.now() - start) / 86400000) + 1)
  })

  // ---- 安全概览 ----
  const securityItems = computed(() => [
    { key: 'password', label: t('page.systemUserCenter.loginPassword'), ok: true },
    { key: 'phone', label: t('page.systemUserCenter.phoneBinding'), ok: !!userInfo.value?.phone },
    { key: 'email', label: t('page.systemUserCenter.emailBinding'), ok: !!userInfo.value?.email }
  ])
  const securityOkCount = computed(() => securityItems.value.filter((i) => i.ok).length)
  const securityScore = computed(() =>
    Math.round((securityOkCount.value / securityItems.value.length) * 100)
  )
  const securityMeta = computed(() => {
    if (securityScore.value >= 100)
      return { label: t('page.systemUserCenter.securityStrong'), color: '#22c55e' }
    if (securityScore.value >= 60)
      return { label: t('page.systemUserCenter.securityGood'), color: '#eab308' }
    return { label: t('page.systemUserCenter.securityWeak'), color: '#ef4444' }
  })
  const securityHint = computed(() => {
    if (securityItems.value.every((i) => i.ok)) return t('page.systemUserCenter.securityHintAll')
    return t('page.systemUserCenter.securityHintTodo', {
      items: securityItems.value
        .filter((i) => !i.ok)
        .map((i) => i.label)
        .join(t('page.systemUserCenter.listSeparator'))
    })
  })

  const profileItems = computed(() => [
    { label: t('page.systemUserCenter.profileAvatar'), ok: hasAvatar.value },
    { label: t('page.systemUserCenter.nickname'), ok: !!userInfo.value?.nickname?.trim() },
    { label: t('page.systemUserCenter.shortPhone'), ok: !!userInfo.value?.phone },
    { label: t('page.systemUserCenter.email'), ok: !!userInfo.value?.email }
  ])
  const profileDone = computed(() => profileItems.value.filter((i) => i.ok).length)
  const profilePercent = computed(() =>
    Math.round((profileDone.value / profileItems.value.length) * 100)
  )
  const profilePending = computed(() => profileItems.value.filter((i) => !i.ok).map((i) => i.label))

  const refreshUser = async () => {
    const info = await fetchGetUserInfo()
    userStore.setUserInfo(info)
    nicknameDraft.value = info.nickname ?? ''
  }

  const loadLoginRecords = async () => {
    loginLoading.value = true
    try {
      loginRecords.value = await fetchLoginRecords(8)
    } catch {
      loginRecords.value = []
    } finally {
      loginLoading.value = false
    }
  }

  /** 从 UA 粗略解析浏览器与系统 */
  const parseDevice = (ua?: string | null) => {
    if (!ua) return t('page.systemUserCenter.unknownDevice')
    const browser = /Edg\//.test(ua)
      ? 'Edge'
      : /Chrome\//.test(ua)
        ? 'Chrome'
        : /Firefox\//.test(ua)
          ? 'Firefox'
          : /Safari\//.test(ua)
            ? 'Safari'
            : t('page.systemUserCenter.browser')
    const os = /iPhone|iPad|iPod/.test(ua)
      ? 'iOS'
      : /Android/.test(ua)
        ? 'Android'
        : /Windows/.test(ua)
          ? 'Windows'
          : /Mac OS X/.test(ua)
            ? 'macOS'
            : /Linux/.test(ua)
              ? 'Linux'
              : ''
    return os ? `${browser} · ${os}` : browser
  }

  const openCrop = () => {
    avatarDialogVisible.value = true
  }

  const onAvatarSuccess = async () => {
    await refreshUser()
  }

  const openContact = (ch: 'phone' | 'email') => {
    contactChannel.value = ch
    contactVisible.value = true
  }

  const startNicknameEdit = () => {
    nicknameDraft.value = userInfo.value?.nickname || ''
    nicknameEditing.value = true
    nextTick(() => nicknameInputRef.value?.focus())
  }

  const cancelNicknameEdit = () => {
    nicknameEditing.value = false
    nicknameDraft.value = userInfo.value?.nickname || ''
  }

  const saveNickname = async () => {
    if (nicknameSaving.value || !nicknameDirty.value || !nicknameDraft.value.trim()) return
    nicknameSaving.value = true
    try {
      await fetchUpdateProfile({ nickname: nicknameDraft.value.trim() })
      ElMessage.success(t('page.systemUserCenter.nicknameSaved'))
      nicknameEditing.value = false
      await refreshUser()
    } finally {
      nicknameSaving.value = false
    }
  }

  onMounted(() => {
    refreshUser()
    loadLoginRecords()
  })
</script>

<style lang="scss" scoped>
  .user-center {
    width: 100%;
  }

  .uc-layout {
    display: flex;
    align-items: flex-start;
    gap: 18px;
    margin-top: 10px;
  }

  .uc-side {
    display: flex;
    flex-shrink: 0;
    flex-direction: column;
    gap: 16px;
    width: 340px;
  }

  .uc-main {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 16px;
    min-width: 0;
  }

  .uc-card {
    overflow: hidden;

    &__head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 18px 22px;
      border-bottom: 1px solid var(--el-border-color-lighter);

      h3 {
        margin: 0;
        font-size: 16px;
        font-weight: 600;
        color: var(--el-text-color-primary);
      }

      p {
        margin: 4px 0 0;
        font-size: 12px;
        color: var(--el-text-color-secondary);
      }
    }

    &__hint {
      flex-shrink: 0;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }
  }

  /* ---------- 左：个人名片 ---------- */
  .uc-profile {
    overflow: hidden;

    &__cover {
      position: relative;
      height: 100px;

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }

      &::after {
        position: absolute;
        inset: 0;
        content: '';
        background: linear-gradient(180deg, rgba(15, 23, 42, 0.05), rgba(15, 23, 42, 0.35));
      }
    }

    &__status,
    &__days {
      position: absolute;
      z-index: 1;
      top: 12px;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 3px 10px;
      font-size: 12px;
      color: var(--default-box-color);
      background: rgba(15, 23, 42, 0.35);
      border-radius: var(--art-radius-pill);
      backdrop-filter: blur(4px);
    }

    &__status {
      left: 14px;

      .dot {
        width: 6px;
        height: 6px;
        background: var(--el-color-success);
        border-radius: 50%;
      }

      &.off .dot {
        background: var(--el-color-danger);
      }
    }

    &__days {
      right: 14px;
    }

    &__body {
      padding: 0 24px 22px;
      text-align: center;
    }

    &__name {
      margin: 14px 0 0;
      font-size: 20px;
      font-weight: 600;
      color: var(--el-text-color-primary);
    }

    &__account {
      margin: 4px 0 0;
      font-size: 13px;
      color: var(--el-text-color-secondary);
    }

    &__roles {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 6px;
      margin-top: 12px;
    }

    &__contacts {
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding: 16px 0;
      margin-top: 16px;
      text-align: left;
      border-top: 1px solid var(--el-border-color-lighter);
      border-bottom: 1px solid var(--el-border-color-lighter);
    }

    &__meta {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      margin-top: 16px;
    }
  }

  .contact-row {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 13px;
    color: var(--el-text-color-regular);

    .art-svg-icon {
      font-size: 16px;
      color: var(--el-text-color-secondary);
    }

    .empty {
      color: var(--el-text-color-placeholder);
    }
  }

  .meta-item {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 10px 12px;
    text-align: left;
    background: var(--el-fill-color-lighter);
    border-radius: var(--art-radius-lg);

    span {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    b {
      font-size: 13px;
      font-weight: 600;
      color: var(--el-text-color-primary);
    }
  }

  .avatar-wrap {
    position: relative;
    z-index: 10;
    width: 88px;
    height: 88px;
    margin: -44px auto 0;
    overflow: hidden;
    border: 3px solid var(--default-box-color);
    border-radius: 50%;
    cursor: pointer;

    .avatar-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .avatar-placeholder {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      height: 100%;
      color: var(--el-text-color-secondary);
      background: var(--el-fill-color);
    }

    .avatar-mask {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 2px;
      font-size: 11px;
      color: var(--default-box-color);
      background: rgba(0, 0, 0, 0.45);
      opacity: 0;
      transition: opacity 0.2s;
    }

    &:hover .avatar-mask {
      opacity: 1;
    }
  }

  /* ---------- 左：安全概览 ---------- */
  .uc-overview {
    &__main {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 18px 22px 14px;
    }

    &__info {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;

      strong {
        font-size: 18px;
        font-weight: 600;
      }

      span {
        font-size: 12px;
        color: var(--el-text-color-regular);
      }

      small {
        font-size: 12px;
        color: var(--el-text-color-secondary);
      }
    }

    &__list {
      padding: 0 22px;

      li {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 6px 0;
        font-size: 13px;
        color: var(--el-text-color-regular);

        span {
          flex: 1;
        }

        em {
          font-size: 12px;
          font-style: normal;
        }

        .is-ok {
          color: var(--el-color-success);
        }

        .is-todo {
          color: var(--el-text-color-placeholder);
        }

        .art-svg-icon {
          font-size: 15px;
        }
      }
    }

    &__profile {
      padding: 14px 22px 20px;
      margin-top: 12px;
      border-top: 1px dashed var(--el-border-color-lighter);

      .profile-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 8px;
        font-size: 13px;
        color: var(--el-text-color-regular);

        b {
          font-size: 14px;
          color: var(--el-text-color-primary);
        }
      }

      p {
        margin: 8px 0 0;
        font-size: 12px;
        color: var(--el-text-color-secondary);
      }
    }
  }

  /* ---------- 右：设置行 ---------- */
  .setting-list {
    padding: 4px 22px 18px;
  }

  .setting-row {
    display: flex;
    align-items: center;
    gap: 20px;
    padding: 16px 0;

    & + .setting-row {
      border-top: 1px solid var(--el-border-color-lighter);
    }
  }

  .setting-label {
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
    gap: 2px;
    width: 180px;

    span {
      font-size: 14px;
      color: var(--el-text-color-primary);
    }

    small {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }
  }

  .setting-control {
    display: flex;
    flex: 1;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }

  .setting-input {
    max-width: 320px;
  }

  .setting-value {
    font-size: 14px;
    color: var(--el-text-color-regular);
  }

  /* ---------- 右：账号安全 ---------- */
  .security-list {
    padding: 0 22px;
  }

  .security-item {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 18px 0;

    & + .security-item {
      border-top: 1px solid var(--el-border-color-lighter);
    }
  }

  .security-icon {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 42px;
    height: 42px;
    font-size: 20px;
    border-radius: var(--art-radius-xl);

    &.is-lock {
      color: var(--el-color-primary);
      background: var(--el-color-primary-light-9);
    }

    &.is-phone {
      color: var(--el-color-success);
      background: var(--el-color-success-light-9);
    }

    &.is-email {
      color: var(--el-color-warning);
      background: var(--el-color-warning-light-9);
    }
  }

  .security-info {
    flex: 1;
    min-width: 0;

    p {
      margin: 4px 0 0;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }
  }

  .security-title {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
    font-weight: 500;
    color: var(--el-text-color-primary);
  }

  .state-tag {
    padding: 0 8px;
    font-size: 11px;
    font-weight: 400;
    line-height: 18px;
    border-radius: var(--art-radius-pill);

    &.is-ok {
      color: var(--el-color-success);
      background: var(--el-color-success-light-9);
    }

    &.is-warn {
      color: var(--el-color-warning);
      background: var(--el-color-warning-light-9);
    }
  }

  /* ---------- 右：最近登录 ---------- */
  .login-list {
    min-height: 80px;
    padding: 6px 22px 12px;
  }

  .login-item {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 14px 0;

    & + .login-item {
      border-top: 1px solid var(--el-border-color-lighter);
    }
  }

  .login-dot {
    flex-shrink: 0;
    width: 8px;
    height: 8px;
    border-radius: 50%;

    &.is-ok {
      background: var(--el-color-success);
      box-shadow: 0 0 0 4px var(--el-color-success-light-9);
    }

    &.is-fail {
      background: var(--el-color-danger);
      box-shadow: 0 0 0 4px var(--el-color-danger-light-9);
    }
  }

  .login-main {
    flex: 1;
    min-width: 0;
  }

  .login-title {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
    color: var(--el-text-color-primary);
  }

  .login-sub {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin-top: 4px;
    font-size: 12px;
    color: var(--el-text-color-secondary);

    .sep {
      color: var(--el-border-color);
    }
  }

  .login-time {
    flex-shrink: 0;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .login-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    padding: 26px 0;
    font-size: 13px;
    color: var(--el-text-color-placeholder);

    .art-svg-icon {
      font-size: 26px;
    }
  }

  .menu-visibility-tip {
    margin: 0 0 12px;
    font-size: 13px;
    line-height: 1.7;
    color: var(--el-text-color-secondary);
  }

  .menu-visibility-list {
    max-height: 58vh;
    padding: 6px 0;
    overflow: auto;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: var(--art-radius-md);
  }

  .menu-visibility-row {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 42px;
    padding-right: 12px;
    border-bottom: 1px solid var(--el-border-color-lighter);

    &:last-child {
      border-bottom: none;
    }

    &.is-disabled {
      opacity: 0.45;
    }
  }

  .menu-visibility-text {
    display: flex;
    flex: 1;
    align-items: center;
    gap: 10px;
    min-width: 0;
    font-size: 13px;
    color: var(--el-text-color-primary);

    small {
      overflow: hidden;
      text-overflow: ellipsis;
      font-size: 11px;
      color: var(--el-text-color-placeholder);
      white-space: nowrap;
    }
  }

  .menu-visibility-empty {
    padding: 30px 12px;
    font-size: 13px;
    color: var(--el-text-color-placeholder);
    text-align: center;
  }

  .menu-visibility-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  @media (max-width: 1100px) {
    .uc-layout {
      flex-direction: column;
    }

    .uc-side {
      width: 100%;
    }
  }

  @media (max-width: 720px) {
    .setting-row,
    .security-item {
      flex-direction: column;
      align-items: flex-start;
      gap: 10px;
    }

    .setting-label {
      width: 100%;
    }

    .login-time {
      display: none;
    }
  }
</style>
