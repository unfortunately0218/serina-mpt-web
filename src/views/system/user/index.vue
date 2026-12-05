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
  import UserSearch from './modules/user-search.vue'
  import UserDialog from './modules/user-dialog.vue'
  import UserAssignRolesDialog from './modules/user-assign-roles-dialog.vue'
  import { ElTag, ElSwitch, ElMessageBox } from 'element-plus'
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
</script>
