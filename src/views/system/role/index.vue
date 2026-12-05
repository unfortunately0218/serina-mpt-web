<!-- 角色管理页面 -->
<template>
  <div class="art-full-height">
    <RoleSearch v-model="searchForm" @search="handleSearch" @reset="handleReset"></RoleSearch>

    <ElCard class="art-table-card" style="margin-top: 12px">
      <ArtTableHeader v-model:columns="columnChecks" :loading="loading" @refresh="refreshData">
        <template #left>
          <ElSpace wrap>
            <ElButton
              v-if="hasPermission('system:role:create')"
              type="primary"
              @click="showDialog('add')"
              v-ripple
            >
              {{ $t('page.systemRole.addRole') }}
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
    </ElCard>

    <!-- 角色编辑弹窗 -->
    <RoleEditDialog
      v-model="dialogVisible"
      :dialog-type="dialogType"
      :role-data="currentRow"
      @success="onDialogSuccess"
    />

    <!-- 权限分配弹窗 -->
    <RolePermissionDialog
      v-model="permDialogVisible"
      :role-id="currentRow?.id"
      :role-name="currentRow?.roleName"
      @success="onPermSuccess"
    />
  </div>
</template>

<script setup lang="ts">
  import { ButtonMoreItem } from '@/components/core/forms/art-button-more/index.vue'
  import ArtButtonMore from '@/components/core/forms/art-button-more/index.vue'
  import { useTable } from '@/hooks/core/useTable'
  import { useUserStore } from '@/store/modules/user'
  import { usePermission } from '@/hooks/core/usePermission'
  import { fetchRolePage, deleteRole } from '@/api/role'
  import RoleSearch from './modules/role-search.vue'
  import RoleEditDialog from './modules/role-edit-dialog.vue'
  import RolePermissionDialog from './modules/role-permission-dialog.vue'
  import { ElMessageBox } from 'element-plus'
  import { useI18n } from 'vue-i18n'

  defineOptions({ name: 'Role' })

  const { t } = useI18n()

  const userStore = useUserStore()
  const { hasPermission } = usePermission()
  /** 当前登录用户的身份等级，只能操作等级更大的角色 */
  const currentLevel = computed(() => userStore.info.roleLevel ?? 9999)
  const isOperable = (row: RoleItem) => row.roleLevel > currentLevel.value

  type RoleItem = Api.SystemManage.RoleItem

  interface SearchForm {
    roleName?: string
    roleCode?: string
  }

  const searchForm = ref<SearchForm>({})

  const dialogVisible = ref(false)
  const dialogType = ref<'add' | 'edit'>('add')
  const currentRow = ref<RoleItem>()
  const permDialogVisible = ref(false)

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
      apiFn: fetchRolePage,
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
        { prop: 'roleName', label: t('page.systemRole.roleName'), minWidth: 140 },
        { prop: 'roleCode', label: t('page.systemRole.roleCode'), minWidth: 180 },
        { prop: 'roleLevel', label: t('page.systemRole.roleLevel'), width: 110 },
        {
          prop: 'description',
          label: t('page.systemRole.description'),
          minWidth: 200,
          showOverflowTooltip: true,
          formatter: (row: RoleItem) => row.description || '-'
        },
        {
          prop: 'operation',
          label: t('page.common.action'),
          width: 90,
          fixed: 'right',
          formatter: (row: RoleItem) => {
            const operable = isOperable(row)
            return h(ArtButtonMore, {
              list: [
                {
                  key: 'edit',
                  label: t('page.common.edit'),
                  icon: 'ri:edit-2-line',
                  auth: 'system:role:edit',
                  disabled: !operable
                },
                {
                  key: 'permission',
                  label: t('page.systemRole.permission'),
                  icon: 'ri:shield-keyhole-line',
                  auth: 'system:role:assign-permission',
                  disabled: !operable
                },
                {
                  key: 'delete',
                  label: t('page.common.delete'),
                  icon: 'ri:delete-bin-4-line',
                  color: '#f56c6c',
                  auth: 'system:role:delete',
                  disabled: !operable
                }
              ],
              onClick: (item: ButtonMoreItem) => buttonMoreClick(item, row)
            })
          }
        }
      ]
    }
  })

  const showDialog = (type: 'add' | 'edit', row?: RoleItem) => {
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

  const handleSearch = (params: SearchForm) => {
    replaceSearchParams(params)
    getData()
  }

  const handleReset = () => {
    resetSearchParams()
  }

  const buttonMoreClick = (item: ButtonMoreItem, row: RoleItem) => {
    if (item.key === 'edit') {
      showDialog('edit', row)
    } else if (item.key === 'permission') {
      currentRow.value = row
      permDialogVisible.value = true
    } else if (item.key === 'delete') {
      deleteRow(row)
    }
  }

  const onPermSuccess = () => {
    refreshUpdate()
  }

  const deleteRow = (row: RoleItem) => {
    ElMessageBox.confirm(
      t('page.systemRole.deleteConfirm', { roleName: row.roleName }),
      t('page.systemRole.deleteTitle'),
      {
        confirmButtonText: t('page.common.confirm'),
        cancelButtonText: t('page.common.cancel'),
        type: 'warning'
      }
    )
      .then(async () => {
        // 有关联用户时后端返回错误 msg，由 http 层统一提示
        await deleteRole(row.id)
        refreshRemove()
      })
      .catch(() => {})
  }
</script>
