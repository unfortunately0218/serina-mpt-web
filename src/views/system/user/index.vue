<!-- 用户管理页面 -->
<template>
  <div class="user-page art-full-height">
    <!-- 搜索栏 -->
    <UserSearch v-model="searchForm" @search="handleSearch" @reset="handleReset"></UserSearch>

    <ElCard class="art-table-card">
      <!-- 表格头部 -->
      <ArtTableHeader v-model:columns="columnChecks" :loading="loading" @refresh="refreshData">
        <template #left>
          <ElSpace wrap>
            <ElButton
              v-if="hasPermission('system:user:create')"
              type="primary"
              @click="showDialog('add')"
              v-ripple
            >
              {{ $t('page.systemUser.addUser') }}
            </ElButton>
          </ElSpace>
        </template>
      </ArtTableHeader>

      <!-- 表格 -->
      <ArtTable
        :loading="loading"
        :data="data"
        :columns="columns"
        :pagination="pagination"
        @pagination:size-change="handleSizeChange"
        @pagination:current-change="handleCurrentChange"
      >
      </ArtTable>

      <!-- 新增/编辑用户弹窗 -->
      <UserDialog
        v-model="dialogVisible"
        :dialog-type="dialogType"
        :user-data="currentRow"
        @success="onDialogSuccess"
      />

      <!-- 分配角色弹窗 -->
      <UserAssignRolesDialog
        v-model="assignVisible"
        :user-data="currentRow"
        @success="refreshData"
      />

      <!-- 聚水潭店铺管理 -->
      <UserJstShopsDialog
        v-model="jstShopsVisible"
        :user-data="currentRow"
        @success="refreshData"
      />

      <!-- 分配独占 / 保留平台 -->
      <ElDialog
        v-model="grantVisible"
        :title="$t('page.systemUser.assignLockPlatform')"
        width="420px"
        align-center
        destroy-on-close
      >
        <ElForm label-width="90px">
          <ElFormItem :label="$t('page.systemDialog.username')">
            <span>{{ currentRow?.username }}</span>
          </ElFormItem>
          <ElFormItem :label="$t('page.systemUser.lockPlatform')">
            <div class="grant-platform">
              <ElSelect
                v-model="grantForm.platform"
                class="w-full"
                clearable
                :placeholder="$t('page.systemUser.lockPlatformNone')"
              >
                <ElOption v-for="p in grantOptions" :key="p" :label="p" :value="p" />
                <ElOption
                  :label="$t('page.systemUser.lockPlatformCustom')"
                  :value="CUSTOM_PLATFORM"
                />
              </ElSelect>
              <ElInput
                v-if="grantForm.platform === CUSTOM_PLATFORM"
                v-model="grantForm.customPlatform"
                maxlength="32"
                show-word-limit
                :placeholder="$t('page.systemUser.lockPlatformCustomPlaceholder')"
              />
            </div>
          </ElFormItem>
        </ElForm>
        <div class="grant-tip">{{ $t('page.systemUser.lockPlatformTip') }}</div>
        <template #footer>
          <ElButton @click="grantVisible = false">{{ $t('page.common.cancel') }}</ElButton>
          <ElButton type="primary" :loading="grantSaving" @click="saveGrant">
            {{ $t('page.common.confirm') }}
          </ElButton>
        </template>
      </ElDialog>
    </ElCard>
  </div>
</template>

<script setup lang="ts">
  import ArtButtonMore from '@/components/core/forms/art-button-more/index.vue'
  import type { ButtonMoreItem } from '@/components/core/forms/art-button-more/index.vue'
  import { useTable } from '@/hooks/core/useTable'
  import { useUserStore } from '@/store/modules/user'
  import { usePermission } from '@/hooks/core/usePermission'
  import { fetchUserPage, deleteUser, updateUserStatus, resetUserPassword } from '@/api/user'
  import {
    fetchProductLockGrants,
    fetchProductLockGrantOptions,
    saveProductLockGrant
  } from '@/api/product'
  import UserSearch from './modules/user-search.vue'
  import UserDialog from './modules/user-dialog.vue'
  import UserAssignRolesDialog from './modules/user-assign-roles-dialog.vue'
  import UserJstShopsDialog from './modules/user-jst-shops-dialog.vue'
  import { ElTag, ElSwitch, ElMessageBox, ElTooltip } from 'element-plus'
  import { useI18n } from 'vue-i18n'

  defineOptions({ name: 'User' })

  const { t } = useI18n()

  const userStore = useUserStore()
  const { hasPermission } = usePermission()
  /** 当前登录用户的身份等级，只能操作等级更大的用户 */
  const currentLevel = computed(() => userStore.info.roleLevel ?? 9999)
  const isOperable = (row: UserPageItem) => row.roleLevel > currentLevel.value

  type UserPageItem = Api.SystemManage.UserPageItem

  interface SearchForm {
    username?: string
    phone?: string
    enabled?: number
  }

  const searchForm = ref<SearchForm>({})

  const dialogVisible = ref(false)
  const dialogType = ref<'add' | 'edit'>('add')
  const assignVisible = ref(false)
  const jstShopsVisible = ref(false)
  const currentRow = ref<UserPageItem>()

  const {
    columns,
    columnChecks,
    data,
    loading,
    pagination,
    getData,
    replaceSearchParams,
    resetSearchParams,
    handleSizeChange,
    handleCurrentChange,
    refreshData,
    refreshCreate,
    refreshUpdate,
    refreshRemove
  } = useTable({
    core: {
      apiFn: fetchUserPage,
      apiParams: {
        pageNum: 1,
        pageSize: 20
      },
      paginationKey: {
        current: 'pageNum',
        size: 'pageSize'
      },
      columnsFactory: () => [
        { type: 'index', width: 60, label: t('table.column.index') },
        { prop: 'username', label: t('page.systemDialog.username'), minWidth: 120 },
        { prop: 'nickname', label: t('page.systemDialog.nickname'), minWidth: 120 },
        { prop: 'phone', label: t('page.systemDialog.phone'), minWidth: 120 },
        {
          prop: 'email',
          label: t('page.systemDialog.email'),
          minWidth: 180,
          showOverflowTooltip: true
        },
        {
          prop: 'roles',
          label: t('page.systemUser.roleWithCode'),
          minWidth: 180,
          formatter: (row: UserPageItem) => {
            if (!row.roles || row.roles.length === 0) return '-'
            return h(
              'div',
              {},
              row.roles.map((code) =>
                h(ElTag, { key: code, type: 'info', class: 'mr-1 mb-0.5' }, () => code)
              )
            )
          }
        },
        {
          prop: 'roleLevel',
          label: t('page.systemUser.roleLevel'),
          width: 110
        },
        {
          prop: 'shopAlias',
          label: t('page.systemUser.shopAlias'),
          width: 150,
          formatter: (row: UserPageItem) => {
            const alias = (row.shopAlias || '').trim()
            const shops = row.boundShops?.length
              ? row.boundShops
              : [t('page.systemUser.jstShopEmptySelected')]
            return h(
              ElTooltip,
              { placement: 'top' },
              {
                default: () =>
                  alias
                    ? h(ElTag, { type: 'info', effect: 'plain', class: 'shop-alias-tag' }, () => alias)
                    : h('span', { class: 'text-gray-400' }, '-'),
                content: () =>
                  h(
                    'div',
                    {},
                    shops.map((shop) => h('div', { key: shop }, shop))
                  )
              }
            )
          }
        },
        {
          prop: 'lockPlatform',
          label: t('page.systemUser.lockPlatform'),
          width: 130,
          formatter: (row: UserPageItem) => {
            const platform = grantMap.value[row.username] || (row as any).lockPlatform
            if (!platform)
              return h('span', { class: 'text-gray-400' }, t('page.productList.lockNone'))
            return h(ElTag, { type: 'warning', effect: 'plain' }, () => platform)
          }
        },
        {
          prop: 'enabled',
          label: t('page.systemUser.enabledStatus'),
          width: 100,
          formatter: (row: UserPageItem) =>
            h(ElSwitch, {
              modelValue: row.enabled === 1,
              disabled: !isOperable(row) || !hasPermission('system:user:edit'),
              beforeChange: () => handleStatusBeforeChange(row)
            })
        },
        { prop: 'createTime', label: t('page.common.createdAt'), width: 180 },
        {
          prop: 'operation',
          label: t('page.common.action'),
          width: 90,
          fixed: 'right',
          formatter: (row: UserPageItem) => {
            const operable = isOperable(row)
            return h(ArtButtonMore, {
              list: [
                {
                  key: 'edit',
                  label: t('page.common.edit'),
                  icon: 'ri:edit-2-line',
                  auth: 'system:user:edit',
                  disabled: !operable
                },
                {
                  key: 'assign',
                  label: t('page.systemUser.assignRoles'),
                  icon: 'ri:user-shared-line',
                  auth: 'system:user:assign-role',
                  disabled: !operable
                },
                {
                  key: 'grantPlatform',
                  label: t('page.systemUser.assignLockPlatform'),
                  icon: 'ri:store-3-line',
                  auth: 'system:user:assign-role',
                  disabled: !operable
                },
                {
                  key: 'manageJstShops',
                  label: t('page.systemUser.manageJstShops'),
                  icon: 'ri:store-2-line',
                  auth: 'system:user:assign-role',
                  disabled: !operable
                },
                {
                  key: 'resetPwd',
                  label: t('page.systemUser.resetPassword'),
                  icon: 'ri:lock-2-line',
                  auth: 'system:user:reset-password',
                  disabled: !operable
                },
                {
                  key: 'delete',
                  label: t('page.common.delete'),
                  icon: 'ri:delete-bin-4-line',
                  color: '#f56c6c',
                  auth: 'system:user:delete',
                  disabled: !operable
                }
              ],
              onClick: (item: ButtonMoreItem) => handleOperation(item, row)
            })
          }
        }
      ]
    }
  })

  const handleSearch = (params: SearchForm) => {
    replaceSearchParams(params)
    getData()
  }

  const handleReset = () => {
    resetSearchParams()
  }

  const showDialog = (type: 'add' | 'edit', row?: UserPageItem) => {
    dialogType.value = type
    currentRow.value = row
    dialogVisible.value = true
  }

  const onDialogSuccess = () => {
    if (dialogType.value === 'add') {
      refreshCreate()
    } else {
      refreshUpdate()
    }
  }

  const handleOperation = (item: ButtonMoreItem, row: UserPageItem) => {
    switch (item.key) {
      case 'edit':
        showDialog('edit', row)
        break
      case 'assign':
        currentRow.value = row
        assignVisible.value = true
        break
      case 'grantPlatform':
        openGrant(row)
        break
      case 'manageJstShops':
        currentRow.value = row
        jstShopsVisible.value = true
        break
      case 'resetPwd':
        handleResetPassword(row)
        break
      case 'delete':
        handleDelete(row)
        break
    }
  }

  /** 启停切换：切换前调用接口，失败则回滚 */
  const handleStatusBeforeChange = async (row: UserPageItem): Promise<boolean> => {
    const next = row.enabled === 1 ? 0 : 1
    try {
      await updateUserStatus(row.id, next)
      row.enabled = next
      return true
    } catch {
      return false
    }
  }

  /** 重置密码 */
  const handleResetPassword = (row: UserPageItem) => {
    ElMessageBox.prompt(
      t('page.systemUser.resetPasswordPrompt', { username: row.username }),
      t('page.systemUser.resetPasswordTitle'),
      {
        confirmButtonText: t('page.common.confirm'),
        cancelButtonText: t('page.common.cancel'),
        inputPattern: /^\S{6,30}$/,
        inputErrorMessage: t('page.systemUser.passwordLength')
      }
    )
      .then(({ value }) => resetUserPassword(row.id, value))
      .catch(() => {})
  }

  /** 删除用户 */
  const handleDelete = (row: UserPageItem) => {
    ElMessageBox.confirm(
      t('page.systemUser.deleteConfirm', { username: row.username }),
      t('page.systemUser.deleteTitle'),
      {
        confirmButtonText: t('page.common.confirm'),
        cancelButtonText: t('page.common.cancel'),
        type: 'warning'
      }
    )
      .then(async () => {
        await deleteUser(row.id)
        refreshRemove()
      })
      .catch(() => {})
  }

  // ====================== 独占 / 保留平台授权 ======================

  /** username -> 被授权平台 */
  const grantMap = ref<Record<string, string>>({})
  const grantVisible = ref(false)
  const grantSaving = ref(false)
  const grantOptions = ref<string[]>([])
  const CUSTOM_PLATFORM = '__custom__'
  const grantForm = reactive<{ platform: string | null; customPlatform: string }>({
    platform: null,
    customPlatform: ''
  })

  const loadGrants = async () => {
    try {
      const list = await fetchProductLockGrants()
      const map: Record<string, string> = {}
      ;(list || []).forEach((item) => {
        if (item.username) map[item.username] = item.platform
      })
      grantMap.value = map
      // 同步到行数据，保证表格单元格立即刷新
      data.value.forEach((row) => {
        ;(row as any).lockPlatform = map[row.username] || ''
      })
    } catch {
      // 授权信息加载失败不影响用户列表
    }
  }

  const openGrant = async (row: UserPageItem) => {
    currentRow.value = row
    grantVisible.value = true
    if (!grantOptions.value.length) {
      try {
        grantOptions.value = (await fetchProductLockGrantOptions()) || []
      } catch {
        grantOptions.value = []
      }
    }
    const saved = (grantMap.value[row.username] || '').trim()
    if (saved && !grantOptions.value.includes(saved)) {
      grantForm.platform = CUSTOM_PLATFORM
      grantForm.customPlatform = saved
    } else {
      grantForm.platform = saved || null
      grantForm.customPlatform = ''
    }
  }

  const saveGrant = async () => {
    if (!currentRow.value) return
    const isCustom = grantForm.platform === CUSTOM_PLATFORM
    const platform = isCustom
      ? grantForm.customPlatform.trim()
      : (grantForm.platform || '').trim()
    if (isCustom && !platform) {
      ElMessage.warning(t('page.systemUser.lockPlatformCustomRequired'))
      return
    }
    grantSaving.value = true
    try {
      await saveProductLockGrant({
        username: currentRow.value.username,
        platform: platform || null
      })
      ElMessage.success(t('page.systemUser.grantLockPlatformDone'))
      grantVisible.value = false
      await loadGrants()
    } catch (e: any) {
      ElMessage.error(e?.message || t('page.systemUser.grantLockPlatformFailed'))
    } finally {
      grantSaving.value = false
    }
  }

  onMounted(loadGrants)
</script>

<style lang="scss" scoped>
  .grant-platform {
    display: flex;
    flex-direction: column;
    gap: 8px;
    width: 100%;
  }

  :deep(.shop-alias-tag) {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
