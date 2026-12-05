<!-- 爱库存（aikucun）系统配置 -->
<template>
  <div v-loading="loading">
    <div class="top-bar">
      <ElButton size="small" :loading="testing" @click="testConnection">
        {{ $t('page.cfgAikucun.testConnection') }}
      </ElButton>
    </div>

    <ElTabs v-model="activeTab">
      <!-- 通用 -->
      <ElTabPane :label="$t('page.cfgAikucun.tabGeneral')" name="general">
        <ElForm
          :model="form"
          label-width="160px"
          class="cfg-form"
          :disabled="!canWrite"
          @submit.prevent
        >
          <ElFormItem :label="$t('page.cfgAikucun.enabled')">
            <ElSwitch
              v-model="form['aikucun.enabled']"
              active-value="true"
              inactive-value="false"
            />
            <span class="tip">{{ $t('page.cfgAikucun.enabledTip') }}</span>
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgAikucun.env')">
            <ElSelect v-model="form['aikucun.env']" style="width: 200px">
              <ElOption :label="$t('page.cfgAikucun.envSandbox')" value="sandbox" />
              <ElOption :label="$t('page.cfgAikucun.envProd')" value="prod" />
            </ElSelect>
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgAikucun.appType')">
            <ElSelect v-model="form['aikucun.app_type']" style="width: 200px">
              <ElOption :label="$t('page.cfgAikucun.appTypeSelf')" value="self" />
              <ElOption :label="$t('page.cfgAikucun.appTypeIsv')" value="isv" />
            </ElSelect>
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgAikucun.shopCode')">
            <ElInput
              v-model="form['aikucun.shop_code']"
              :placeholder="$t('page.cfgAikucun.shopCodePlaceholder')"
            />
          </ElFormItem>
        </ElForm>
      </ElTabPane>

      <!-- 凭证 -->
      <ElTabPane :label="$t('page.cfgAikucun.tabCredential')" name="credential">
        <ElForm
          :model="form"
          label-width="160px"
          class="cfg-form"
          :disabled="!canWrite"
          @submit.prevent
        >
          <ElFormItem label="AppID">
            <ElInput
              v-model="form['aikucun.app_id']"
              :placeholder="$t('page.cfgAikucun.appIdPlaceholder')"
            />
          </ElFormItem>
          <ElFormItem label="AppSecret">
            <ElInput
              v-model="form['aikucun.app_secret']"
              type="textarea"
              :rows="3"
              :placeholder="secretPlaceholder"
            />
          </ElFormItem>

          <template v-if="form['aikucun.app_type'] === 'isv'">
            <ElDivider>{{ $t('page.cfgAikucun.isvCredentials') }}</ElDivider>
            <ElFormItem label="access_token">
              <ElInput
                v-model="form['aikucun.access_token']"
                type="textarea"
                :rows="2"
                :placeholder="secretPlaceholder"
              />
            </ElFormItem>
            <ElFormItem label="refresh_token">
              <ElInput
                v-model="form['aikucun.refresh_token']"
                type="textarea"
                :rows="2"
                :placeholder="secretPlaceholder"
              />
            </ElFormItem>
            <ElFormItem :label="$t('page.cfgAikucun.tokenExpireTime')">
              <ElInput
                v-model="form['aikucun.token_expire_time']"
                :placeholder="$t('page.cfgAikucun.tokenExpirePlaceholder')"
              />
            </ElFormItem>
            <ElFormItem :label="$t('page.cfgAikucun.exchangeToken')">
              <ElButton v-if="canWrite" size="small" :loading="exchanging" @click="exchangeToken">
                {{ $t('page.cfgAikucun.exchangeTokenButton') }}
              </ElButton>
              <span class="tip">{{ $t('page.cfgAikucun.exchangeTokenTip') }}</span>
            </ElFormItem>
          </template>
        </ElForm>
      </ElTabPane>

      <!-- 默认发布项 -->
      <ElTabPane :label="$t('page.cfgAikucun.tabDefaults')" name="defaults">
        <ElForm
          :model="form"
          label-width="160px"
          class="cfg-form"
          :disabled="!canWrite"
          @submit.prevent
        >
          <ElFormItem :label="$t('page.cfgAikucun.defaultBrandId')">
            <ElInput
              v-model="form['aikucun.default_brand_id']"
              :placeholder="$t('page.cfgAikucun.defaultBrandPlaceholder')"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgAikucun.defaultCategoryCode')">
            <ElInput
              v-model="form['aikucun.default_category_code']"
              :placeholder="$t('page.cfgAikucun.defaultCategoryPlaceholder')"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgAikucun.defaultProductTypeCode')">
            <ElInput
              v-model="form['aikucun.default_product_type_code']"
              :placeholder="$t('page.cfgAikucun.defaultBrandPlaceholder')"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgAikucun.defaultGender')">
            <ElInput
              v-model="form['aikucun.default_gender']"
              :placeholder="$t('page.cfgAikucun.defaultGenderPlaceholder')"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgAikucun.defaultUnit')">
            <ElInput
              v-model="form['aikucun.default_unit']"
              :placeholder="$t('page.cfgAikucun.defaultUnitPlaceholder')"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgAikucun.defaultOriginCountry')">
            <ElInput
              v-model="form['aikucun.default_origin_country']"
              :placeholder="$t('page.cfgAikucun.defaultOriginPlaceholder')"
            />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgAikucun.sevenDayReturn')">
            <ElSelect v-model="form['aikucun.seven_day_return']" style="width: 200px">
              <ElOption :label="$t('page.cfgAikucun.return0')" value="0" />
              <ElOption :label="$t('page.cfgAikucun.return1')" value="1" />
              <ElOption :label="$t('page.cfgAikucun.return2')" value="2" />
              <ElOption :label="$t('page.cfgAikucun.return3')" value="3" />
            </ElSelect>
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgAikucun.exchangeGoods')">
            <ElSwitch
              v-model="form['aikucun.exchange_goods']"
              active-value="true"
              inactive-value="false"
            />
          </ElFormItem>
        </ElForm>
      </ElTabPane>

      <!-- 价格策略 -->
      <ElTabPane :label="$t('page.cfgAikucun.tabPrice')" name="price">
        <ElForm
          :model="form"
          label-width="160px"
          class="cfg-form"
          :disabled="!canWrite"
          @submit.prevent
        >
          <ElFormItem :label="$t('page.cfgAikucun.supplyRatio')">
            <ElInputNumber v-model="ratio.supplyRatio" :min="0" :step="0.01" :precision="4" />
            <span class="tip">{{ $t('page.cfgAikucun.supplyRatioTip') }}</span>
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgAikucun.crossedRatio')">
            <ElInputNumber v-model="ratio.crossedRatio" :min="0" :step="0.01" :precision="4" />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgAikucun.lowRatio')">
            <ElInputNumber v-model="ratio.lowRatio" :min="0" :step="0.01" :precision="4" />
          </ElFormItem>
          <ElFormItem :label="$t('page.cfgAikucun.crossedUseMarket')">
            <ElSwitch
              v-model="form['aikucun.crossed_use_market']"
              active-value="true"
              inactive-value="false"
            />
            <span class="tip">{{ $t('page.cfgAikucun.crossedUseMarketTip') }}</span>
          </ElFormItem>
        </ElForm>
      </ElTabPane>

      <!-- 违禁词 -->
      <ElTabPane :label="$t('page.cfgAikucun.tabForbidden')" name="forbidden">
        <div class="fw-toolbar">
          <ElInput
            v-model="fwKeyword"
            :placeholder="$t('page.cfgAikucun.searchForbiddenPlaceholder')"
            clearable
            style="width: 220px"
            @keyup.enter="searchForbidden"
            @clear="searchForbidden"
          />
          <ElButton size="small" @click="searchForbidden">
            {{ $t('page.common.search') }}
          </ElButton>
          <ElButton v-if="canWrite" size="small" type="primary" @click="openForbiddenCreate">
            {{ $t('page.cfgAikucun.addForbidden') }}
          </ElButton>
          <ElButton v-if="canWrite" size="small" @click="batchVisible = !batchVisible">
            {{
              batchVisible ? $t('page.cfgAikucun.collapseBatch') : $t('page.cfgAikucun.batchImport')
            }}
          </ElButton>
          <span class="tip">
            {{ $t('page.cfgAikucun.forbiddenTip') }}
          </span>
        </div>

        <div v-if="editVisible" class="fw-panel">
          <div class="fw-panel__title">
            {{
              editingId ? $t('page.cfgAikucun.editForbidden') : $t('page.cfgAikucun.addForbidden')
            }}
          </div>
          <ElForm :model="forbiddenForm" label-width="70px" class="fw-form" @submit.prevent>
            <ElFormItem :label="$t('page.cfgAikucun.word')" required>
              <ElInput
                v-model="forbiddenForm.word"
                maxlength="64"
                show-word-limit
                :placeholder="$t('page.cfgAikucun.wordPlaceholder')"
                style="width: 260px"
              />
            </ElFormItem>
            <ElFormItem :label="$t('page.cfgAikucun.category')">
              <ElInput
                v-model="forbiddenForm.category"
                maxlength="32"
                :placeholder="$t('page.cfgAikucun.categoryPlaceholder')"
                style="width: 260px"
              />
            </ElFormItem>
            <ElFormItem :label="$t('page.common.remark')">
              <ElInput
                v-model="forbiddenForm.remark"
                maxlength="255"
                :placeholder="$t('page.cfgAikucun.remarkPlaceholder')"
                style="width: 360px"
              />
            </ElFormItem>
            <ElFormItem :label="$t('page.common.enabled')">
              <ElSwitch v-model="forbiddenForm.enabled" />
            </ElFormItem>
            <ElFormItem>
              <ElButton
                size="small"
                type="primary"
                :loading="forbiddenSaving"
                @click="saveForbidden"
              >
                {{ $t('page.common.save') }}
              </ElButton>
              <ElButton size="small" @click="editVisible = false">
                {{ $t('page.common.cancel') }}
              </ElButton>
            </ElFormItem>
          </ElForm>
        </div>

        <div v-if="batchVisible" class="fw-panel">
          <div class="fw-panel__title">{{ $t('page.cfgAikucun.batchTitle') }}</div>
          <ElForm :model="batchForm" label-width="70px" class="fw-form" @submit.prevent>
            <ElFormItem :label="$t('page.cfgAikucun.word')" required>
              <ElInput
                v-model="batchForm.words"
                type="textarea"
                :rows="6"
                :placeholder="$t('page.cfgAikucun.batchWordsPlaceholder')"
                style="width: 480px"
              />
            </ElFormItem>
            <ElFormItem :label="$t('page.cfgAikucun.category')">
              <ElInput
                v-model="batchForm.category"
                maxlength="32"
                :placeholder="$t('page.cfgAikucun.batchCategoryPlaceholder')"
                style="width: 260px"
              />
            </ElFormItem>
            <ElFormItem :label="$t('page.common.remark')">
              <ElInput
                v-model="batchForm.remark"
                maxlength="255"
                :placeholder="$t('page.cfgAikucun.batchRemarkPlaceholder')"
                style="width: 360px"
              />
            </ElFormItem>
            <ElFormItem>
              <ElButton
                size="small"
                type="primary"
                :loading="batchSaving"
                @click="saveBatchForbidden"
              >
                {{ $t('page.common.import') }}
              </ElButton>
              <ElButton size="small" @click="batchVisible = false">
                {{ $t('page.common.cancel') }}
              </ElButton>
            </ElFormItem>
          </ElForm>
        </div>

        <ElTable
          v-loading="forbiddenLoading"
          :data="forbiddenRecords"
          size="small"
          border
          max-height="420"
        >
          <ElTableColumn
            prop="word"
            :label="$t('page.cfgAikucun.word')"
            min-width="140"
            show-overflow-tooltip
          />
          <ElTableColumn
            prop="category"
            :label="$t('page.cfgAikucun.category')"
            width="120"
            show-overflow-tooltip
          />
          <ElTableColumn
            prop="remark"
            :label="$t('page.common.remark')"
            min-width="180"
            show-overflow-tooltip
          />
          <ElTableColumn :label="$t('page.common.enabled')" width="80">
            <template #default="{ row }">
              <ElSwitch
                v-model="row.enabled"
                size="small"
                :disabled="!canWrite"
                @change="toggleForbidden(row)"
              />
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.common.updatedAt')" width="170">
            <template #default="{ row }">{{ formatTime(row.updateTime) }}</template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.common.action')" width="120" fixed="right">
            <template #default="{ row }">
              <ElButton
                v-if="canWrite"
                link
                type="primary"
                size="small"
                @click="openForbiddenEdit(row)"
              >
                {{ $t('page.common.edit') }}
              </ElButton>
              <ElButton
                v-if="canWrite"
                link
                type="danger"
                size="small"
                @click="removeForbidden(row)"
              >
                {{ $t('page.common.delete') }}
              </ElButton>
            </template>
          </ElTableColumn>
        </ElTable>
        <div class="fw-pager">
          <ElPagination
            v-model:current-page="forbiddenQuery.pageNum"
            v-model:page-size="forbiddenQuery.pageSize"
            :total="forbiddenTotal"
            :page-sizes="[20, 50, 100]"
            layout="total, sizes, prev, pager, next"
            small
            @current-change="loadForbidden"
            @size-change="onForbiddenSizeChange"
          />
        </div>
      </ElTabPane>
    </ElTabs>

    <div v-if="canWrite && activeTab !== 'forbidden'" class="footer">
      <ElAlert type="info" :closable="false" class="save-tip">
        {{ $t('page.cfgAikucun.saveTip') }}
      </ElAlert>
      <ElButton type="primary" size="small" :loading="saving" @click="save">
        {{ $t('page.cfgAikucun.saveConfig') }}
      </ElButton>
    </div>
  </div>
</template>

<script setup lang="ts">
  import {
    ElAlert,
    ElButton,
    ElDivider,
    ElForm,
    ElFormItem,
    ElInput,
    ElInputNumber,
    ElMessage,
    ElMessageBox,
    ElOption,
    ElPagination,
    ElSelect,
    ElSwitch,
    ElTable,
    ElTableColumn,
    ElTabPane,
    ElTabs
  } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import {
    batchCreateAikucunForbiddenWords,
    createAikucunForbiddenWord,
    deleteAikucunForbiddenWord,
    exchangeAikucunToken,
    fetchAikucunConfig,
    fetchAikucunForbiddenWords,
    MASK_AIKUCUN,
    SENSITIVE_AIKUCUN_KEYS,
    testAikucunConnection,
    updateAikucunConfig,
    updateAikucunForbiddenWord,
    type AikucunConfigMap,
    type AikucunForbiddenWord,
    type AikucunForbiddenWordInput
  } from '@/api/aikucun'

  defineOptions({ name: 'AikucunSettings' })

  const { t } = useI18n()

  const canWrite = inject(
    'systemConfigCanWrite',
    computed(() => true)
  )

  const activeTab = ref('general')
  const loading = ref(false)
  const saving = ref(false)
  const testing = ref(false)
  const exchanging = ref(false)
  const form = ref<AikucunConfigMap>({})
  /** 进入时的原始（脱敏）值，用于判断敏感字段是否被修改 */
  const original = ref<AikucunConfigMap>({})

  /** 价格系数（配置中存字符串，控件用数值） */
  const ratio = ref<{ supplyRatio?: number; crossedRatio?: number; lowRatio?: number }>({})

  // ---------- 违禁词配置 ----------
  const forbiddenLoading = ref(false)
  const forbiddenRecords = ref<AikucunForbiddenWord[]>([])
  const forbiddenTotal = ref(0)
  const forbiddenQuery = ref({ pageNum: 1, pageSize: 20, keyword: '' })
  const fwKeyword = ref('')
  const editVisible = ref(false)
  const editingId = ref<number | null>(null)
  const forbiddenSaving = ref(false)
  const forbiddenForm = ref<AikucunForbiddenWordInput>({
    word: '',
    category: '',
    remark: '',
    enabled: true
  })
  const batchVisible = ref(false)
  const batchSaving = ref(false)
  const batchForm = ref({ words: '', category: '', remark: '' })

  const formatTime = (value?: string) => (value ? value.replace('T', ' ').slice(0, 19) : '-')

  const loadForbidden = async () => {
    forbiddenLoading.value = true
    try {
      const q = forbiddenQuery.value
      const res = await fetchAikucunForbiddenWords({
        pageNum: q.pageNum,
        pageSize: q.pageSize,
        keyword: q.keyword || undefined
      })
      forbiddenRecords.value = res.records || []
      forbiddenTotal.value = res.total || 0
    } catch {
      // 拦截器已提示
    } finally {
      forbiddenLoading.value = false
    }
  }

  const searchForbidden = () => {
    forbiddenQuery.value.pageNum = 1
    forbiddenQuery.value.keyword = fwKeyword.value.trim()
    loadForbidden()
  }

  const onForbiddenSizeChange = () => {
    forbiddenQuery.value.pageNum = 1
    loadForbidden()
  }

  const openForbiddenCreate = () => {
    editingId.value = null
    forbiddenForm.value = { word: '', category: '', remark: '', enabled: true }
    batchVisible.value = false
    editVisible.value = true
  }

  const openForbiddenEdit = (row: AikucunForbiddenWord) => {
    editingId.value = row.id
    forbiddenForm.value = {
      word: row.word,
      category: row.category,
      remark: row.remark,
      enabled: row.enabled
    }
    batchVisible.value = false
    editVisible.value = true
  }

  const saveForbidden = async () => {
    if (!forbiddenForm.value.word?.trim()) {
      ElMessage.warning(t('page.cfgAikucun.wordRequired'))
      return
    }
    forbiddenSaving.value = true
    try {
      if (editingId.value) {
        await updateAikucunForbiddenWord(editingId.value, forbiddenForm.value)
      } else {
        await createAikucunForbiddenWord(forbiddenForm.value)
      }
      ElMessage.success(t('page.cfgAikucun.forbiddenSaved'))
      editVisible.value = false
      await loadForbidden()
    } catch {
      // 拦截器已提示
    } finally {
      forbiddenSaving.value = false
    }
  }

  const toggleForbidden = async (row: AikucunForbiddenWord) => {
    try {
      await updateAikucunForbiddenWord(row.id, { enabled: row.enabled })
      ElMessage.success(
        row.enabled ? t('page.cfgAikucun.enabledMsg') : t('page.cfgAikucun.disabledMsg')
      )
    } catch {
      row.enabled = !row.enabled
    }
  }

  const removeForbidden = async (row: AikucunForbiddenWord) => {
    try {
      await ElMessageBox.confirm(
        t('page.cfgAikucun.deleteConfirm', { word: row.word }),
        t('page.cfgAikucun.deleteTitle'),
        {
          type: 'warning',
          confirmButtonText: t('page.common.delete'),
          cancelButtonText: t('page.common.cancel')
        }
      )
    } catch {
      return
    }
    try {
      await deleteAikucunForbiddenWord(row.id)
      ElMessage.success(t('page.cfgAikucun.forbiddenDeleted'))
      if (forbiddenRecords.value.length === 1 && forbiddenQuery.value.pageNum > 1) {
        forbiddenQuery.value.pageNum -= 1
      }
      await loadForbidden()
    } catch {
      // 拦截器已提示
    }
  }

  const splitWords = (text: string) =>
    text
      .split(/[\n,，、;；]+/)
      .map((word) => word.trim())
      .filter(Boolean)

  const saveBatchForbidden = async () => {
    const words = splitWords(batchForm.value.words)
    if (!words.length) {
      ElMessage.warning(t('page.cfgAikucun.batchWordsRequired'))
      return
    }
    batchSaving.value = true
    try {
      const added = await batchCreateAikucunForbiddenWords({
        words,
        category: batchForm.value.category.trim() || undefined,
        remark: batchForm.value.remark.trim() || undefined
      })
      ElMessage.success(t('page.cfgAikucun.batchAdded', { count: added }))
      batchVisible.value = false
      batchForm.value = { words: '', category: '', remark: '' }
      forbiddenQuery.value.pageNum = 1
      await loadForbidden()
    } catch {
      // 拦截器已提示
    } finally {
      batchSaving.value = false
    }
  }

  watch(activeTab, (tab) => {
    if (tab === 'forbidden' && !forbiddenRecords.value.length) loadForbidden()
  })

  const secretPlaceholder = computed(() => t('page.cfgAikucun.secretPlaceholder'))

  const parseRatio = (v: string | undefined): number | undefined => {
    const n = Number(v)
    return v && !Number.isNaN(n) ? n : undefined
  }

  const load = async () => {
    loading.value = true
    try {
      const cfg = await fetchAikucunConfig()
      form.value = { ...cfg }
      original.value = { ...cfg }
      ratio.value = {
        supplyRatio: parseRatio(cfg['aikucun.supply_ratio']),
        crossedRatio: parseRatio(cfg['aikucun.crossed_ratio']),
        lowRatio: parseRatio(cfg['aikucun.low_ratio'])
      }
    } catch {
      // 拦截器已提示
    } finally {
      loading.value = false
    }
  }

  const save = async () => {
    saving.value = true
    try {
      const payload: AikucunConfigMap = {}
      Object.entries(form.value).forEach(([key, value]) => {
        const v = value ?? ''
        if ((SENSITIVE_AIKUCUN_KEYS as readonly string[]).includes(key)) {
          if (v === original.value[key]) return
          if (v.includes(MASK_AIKUCUN)) return
        }
        payload[key] = v
      })
      // 价格系数数值 -> 字符串
      if (ratio.value.supplyRatio !== undefined)
        payload['aikucun.supply_ratio'] = String(ratio.value.supplyRatio)
      if (ratio.value.crossedRatio !== undefined)
        payload['aikucun.crossed_ratio'] = String(ratio.value.crossedRatio)
      if (ratio.value.lowRatio !== undefined)
        payload['aikucun.low_ratio'] = String(ratio.value.lowRatio)
      await updateAikucunConfig(payload)
      ElMessage.success(t('page.cfgAikucun.saved'))
      await load()
    } catch {
      // 拦截器已提示
    } finally {
      saving.value = false
    }
  }

  const testConnection = async () => {
    testing.value = true
    try {
      const res = await testAikucunConnection()
      if (res?.ok) ElMessage.success(res.message || t('page.cfgAikucun.connected'))
      else ElMessage.error(res?.message || t('page.cfgAikucun.connectFailed'))
    } catch {
      // 未配置等业务错误已由拦截器弹出后端 msg
    } finally {
      testing.value = false
    }
  }

  const exchangeToken = async () => {
    let code = ''
    try {
      const ret = await ElMessageBox.prompt(
        t('page.cfgAikucun.codePrompt'),
        t('page.cfgAikucun.exchangeTitle'),
        {
          confirmButtonText: t('page.cfgAikucun.exchangeConfirm'),
          cancelButtonText: t('page.common.cancel'),
          inputPlaceholder: 'code'
        }
      )
      code = ret.value || ''
    } catch {
      return
    }
    if (!code.trim()) return
    exchanging.value = true
    try {
      await exchangeAikucunToken(code.trim())
      ElMessage.success(t('page.cfgAikucun.tokenSaved'))
      await load()
    } catch {
      // 拦截器已提示
    } finally {
      exchanging.value = false
    }
  }

  onMounted(load)
</script>

<style lang="scss" scoped>
  .cfg-form {
    max-width: 640px;
  }

  .top-bar {
    margin-bottom: 8px;
  }

  .tip {
    margin-left: 12px;
    color: var(--el-text-color-secondary);
    font-size: 12px;
  }

  .footer {
    margin-top: 8px;
  }

  .save-tip {
    max-width: 640px;
  }

  .fw-toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-bottom: 10px;
  }

  .fw-panel {
    margin-bottom: 10px;
    padding: 12px;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: var(--art-radius-sm);
    background: var(--el-fill-color-lighter);
  }

  .fw-panel__title {
    margin-bottom: 10px;
    font-size: 13px;
    font-weight: 600;
  }

  .fw-form {
    :deep(.el-form-item) {
      margin-bottom: 10px;
    }
  }

  .fw-pager {
    margin-top: 10px;
    display: flex;
    justify-content: flex-end;
  }
</style>
