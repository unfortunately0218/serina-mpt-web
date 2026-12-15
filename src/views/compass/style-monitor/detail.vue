<template>
  <div v-loading="pageLoading" class="style-monitor-detail">
    <BatchDialog v-model:visible="configVisible" :batch="batch" @saved="onConfigSaved" />

    <ElCard class="header-card" shadow="never">
      <div class="header">
        <div class="header-left">
          <div class="title-wrap">
            <div class="title">
              {{ batch?.name || $t('page.compassStyleMonitorDetail.batchDetail') }}
              <ElTag
                v-if="batch"
                :type="batch.status === 'ACTIVE' ? 'success' : 'info'"
                size="small"
                class="status-tag"
              >
                {{
                  batch.status === 'ACTIVE'
                    ? $t('page.compassStyleMonitorDetail.statusActive')
                    : $t('page.compassStyleMonitorDetail.statusStopped')
                }}
              </ElTag>
            </div>
            <div v-if="batch" class="subtitle">
              {{
                $t('page.compassStyleMonitorDetail.monitoredSince', {
                  startDate: batch.startDate
                })
              }}
              <span class="dot">·</span>
              {{ $t('page.compassStyleMonitorDetail.dataEnd', { date: batch.endDate || '-' }) }}
              <span class="dot">·</span>
              {{ $t('page.compassStyleMonitorDetail.dataDays', { days: batch.dataDays }) }}
              <span class="dot">·</span>
              {{
                $t('page.compassStyleMonitorDetail.selectedValid', {
                  styleCount: detail?.selectedCount ?? 0,
                  msnCount: detail?.selectedMsnCount ?? 0,
                  validStyleCount: summary.styleCount,
                  validMsnCount: summary.msnCount
                })
              }}
              <span class="dot">·</span>
              {{
                $t('page.compassStyleMonitorDetail.computedAt', {
                  time: formatDateTime(batch.computedAt)
                })
              }}
            </div>
          </div>
        </div>
        <ElSpace>
          <ElButton v-if="canEdit" @click="configVisible = true">{{
            $t('page.compassStyleMonitorDetail.batchConfig')
          }}</ElButton>
          <ElButton v-if="canExport" :loading="exporting" @click="exportData">
            <ElIcon class="mr-1"><Download /></ElIcon>
            {{ $t('page.compassStyleMonitorDetail.exportExcel') }}
          </ElButton>
          <template v-if="batch?.status === 'ACTIVE'">
            <ElButton
              v-if="canEdit"
              type="primary"
              :loading="recalculating"
              @click="onRecalculate"
            >
              {{ $t('page.compassStyleMonitorDetail.recalculate') }}
            </ElButton>
            <ElButton v-if="canEdit" type="warning" :loading="stopping" @click="onStop">{{
              $t('page.compassStyleMonitorDetail.stopMonitor')
            }}</ElButton>
          </template>
          <ElButton v-else-if="canEdit" type="success" :loading="resuming" @click="onResume">
            {{ $t('page.compassStyleMonitorDetail.resumeMonitor') }}
          </ElButton>
        </ElSpace>
      </div>

      <ElRow :gutter="12" class="summary">
        <ElCol :span="4">
          <div class="stat">
            <span class="label">{{ $t('page.compassStyleMonitorDetail.validStyleMsn') }}</span>
            <span class="value">
              {{ formatInt(summary.styleCount) }} / {{ formatInt(summary.msnCount) }}
            </span>
          </div>
        </ElCol>
        <ElCol :span="4">
          <div class="stat">
            <span class="label">{{ $t('page.compassStyleMonitorDetail.exposureUv') }}</span>
            <span class="value">{{ formatInt(summary.exposureUv) }}</span>
          </div>
        </ElCol>
        <ElCol :span="4">
          <div class="stat">
            <span class="label">{{ $t('page.compassStyleMonitorDetail.detailUv') }}</span>
            <span class="value">{{ formatInt(summary.detailUv) }}</span>
          </div>
        </ElCol>
        <ElCol :span="4">
          <div class="stat">
            <span class="label">{{ $t('page.compassStyleMonitorDetail.favCart') }}</span>
            <span class="value">{{ formatInt(summary.favCartCount) }}</span>
          </div>
        </ElCol>
        <ElCol :span="4">
          <div class="stat">
            <span class="label">{{ $t('page.compassStyleMonitorDetail.salesQty') }}</span>
            <span class="value">{{ formatInt(summary.salesQty) }}</span>
          </div>
        </ElCol>
        <ElCol :span="4">
          <div class="stat">
            <span class="label">{{ $t('page.compassStyleMonitorDetail.salesAmount') }}</span>
            <span class="value">¥{{ formatAmount(summary.salesAmount) }}</span>
          </div>
        </ElCol>
      </ElRow>

      <div v-if="batch" class="thresholds">
        <span class="thresholds-label">{{
          $t('page.compassStyleMonitorDetail.thresholdsLabel')
        }}</span>
        <ElTag size="small" type="info">{{
          $t('page.compassStyleMonitorDetail.highExposure', {
            ratio: fmt(batch.highExposureRatio),
            actual: formatInt(batch.highExposureActual)
          })
        }}</ElTag>
        <ElTag size="small" type="info">{{
          $t('page.compassStyleMonitorDetail.lowExposure', {
            ratio: fmt(batch.lowExposureRatio),
            actual: formatInt(batch.lowExposureActual)
          })
        }}</ElTag>
        <ElTag size="small" type="info">{{
          $t('page.compassStyleMonitorDetail.clickRateThreshold', {
            high: fmt(batch.highClickRate),
            low: fmt(batch.lowClickRate)
          })
        }}</ElTag>
        <ElTag size="small" type="info">{{
          $t('page.compassStyleMonitorDetail.highFavCart', {
            ratio: fmt(batch.highFavCartRatio),
            actual: formatInt(batch.highFavCartActual)
          })
        }}</ElTag>
        <ElTag size="small" type="info">{{
          $t('page.compassStyleMonitorDetail.lowFavCart', {
            ratio: fmt(batch.lowFavCartRatio),
            actual: formatInt(batch.lowFavCartActual)
          })
        }}</ElTag>
        <ElTag size="small" type="info">{{
          $t('page.compassStyleMonitorDetail.hotDaily', { value: fmt(batch.hotDailySales) })
        }}</ElTag>
        <ElTag size="small" type="info">{{
          $t('page.compassStyleMonitorDetail.warmDaily', { value: fmt(batch.warmDailySales) })
        }}</ElTag>
        <ElTag size="small" type="info">{{
          $t('page.compassStyleMonitorDetail.slowDaily', { value: fmt(batch.slowDailySales) })
        }}</ElTag>
      </div>
    </ElCard>

    <ElCard shadow="never">
      <ElForm :model="searchForm" inline class="filter-form" @submit.prevent>
        <ElFormItem :label="$t('page.compassStyleMonitorDetail.listMode')">
          <ElRadioGroup v-model="viewMode" @change="onViewModeChange">
            <ElRadioButton value="MSN">{{
              $t('page.compassStyleMonitorDetail.msnList')
            }}</ElRadioButton>
            <ElRadioButton value="OSN">{{
              $t('page.compassStyleMonitorDetail.osnList')
            }}</ElRadioButton>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem :label="$t('page.compassStyleMonitorDetail.osn')">
          <BatchSearchInput
            v-model="osns"
            :title="$t('page.compassStyleMonitorDetail.osn')"
            :placeholder="$t('page.compassStyleMonitorDetail.batchSearchPlaceholder')"
            @search="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.compassStyleMonitorDetail.msn')">
          <BatchSearchInput
            v-model="msns"
            :title="$t('page.compassStyleMonitorDetail.msn')"
            :placeholder="$t('page.compassStyleMonitorDetail.batchSearchPlaceholder')"
            @search="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.compassStyleMonitorDetail.styleName')">
          <ElInput
            v-model="searchForm.keyword"
            :placeholder="$t('page.compassStyleMonitorDetail.styleNamePlaceholder')"
            clearable
            style="width: 180px"
            @keyup.enter="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.compassStyleMonitorDetail.category')">
          <ElSelect
            v-model="searchForm.category"
            :placeholder="$t('page.compassStyleMonitorDetail.allCategories')"
            clearable
            filterable
            style="width: 180px"
          >
            <ElOption v-for="c in categories" :key="c" :label="c" :value="c" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem v-if="viewMode === 'OSN'" :label="$t('page.compassStyleMonitorDetail.tag')">
          <ElSelect
            v-model="searchForm.tag"
            :placeholder="$t('page.compassStyleMonitorDetail.allTags')"
            clearable
            filterable
            style="width: 180px"
          >
            <ElOption v-for="t in tagOptions" :key="t" :label="autoTagLabel(t)" :value="t" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.compassStyleMonitorDetail.focus')">
          <ElSelect
            v-model="searchForm.focus"
            :placeholder="$t('page.common.all')"
            clearable
            style="width: 140px"
          >
            <ElOption
              :label="$t('page.compassStyleMonitorDetail.focusLongSlow')"
              value="LONG_SLOW"
            />
            <ElOption :label="$t('page.compassStyleMonitorDetail.focusNewFast')" value="NEW_FAST" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.compassStyleMonitorDetail.stockStatus')">
          <ElSelect
            v-model="searchForm.stockStatus"
            :placeholder="$t('page.common.all')"
            clearable
            style="width: 130px"
          >
            <ElOption :label="$t('page.compassStyleMonitorDetail.stockOut')" value="OUT_OF_STOCK" />
            <ElOption :label="$t('page.compassStyleMonitorDetail.stockLow')" value="LOW_STOCK" />
            <ElOption :label="$t('page.compassStyleMonitorDetail.stockNormal')" value="NORMAL" />
            <ElOption :label="$t('page.compassStyleMonitorDetail.noSales')" value="NO_SALES" />
            <ElOption :label="$t('page.compassStyleMonitorDetail.noStock')" value="NO_STOCK" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.compassStyleMonitorDetail.stockLow')">
          <ElInputNumber
            v-model="warnDays"
            :min="1"
            :max="180"
            :precision="0"
            controls-position="right"
            style="width: 110px"
            @change="onWarnDaysChange"
          />
          <span class="warn-unit">{{ $t('page.compassStyleMonitorDetail.daysUnit') }}</span>
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" @click="onSearch">{{ $t('page.common.search') }}</ElButton>
          <ElButton @click="onReset">{{ $t('page.common.reset') }}</ElButton>
        </ElFormItem>
      </ElForm>

      <div class="stock-tip">
        {{ $t('page.compassStyleMonitorDetail.stockTip') }}
        <span class="tip-sep">|</span>
        {{ $t('page.compassStyleMonitorDetail.optimizeTip') }}
        <br />
        {{ $t('page.compassStyleMonitorDetail.watchlistTip') }}
      </div>

      <div ref="tableWrapRef">
        <ElTable
          v-loading="stylesLoading"
          :data="styles"
          border
          stripe
          :max-height="maxHeight"
          @sort-change="onSortChange"
        >
          <ElTableColumn
            :label="
              viewMode === 'OSN'
                ? $t('page.compassStyleMonitorDetail.style')
                : $t('page.compassStyleMonitorDetail.msn')
            "
            min-width="250"
            fixed="left"
          >
            <template #default="{ row }">
              <div class="style-cell">
                <CompressedImage
                  v-if="row.imageUrl"
                  :src="row.imageUrl"
                  :preview-src-list="[row.imageUrl]"
                  fit="cover"
                  class="style-thumb"
                />
                <div v-else class="style-thumb no-img">
                  {{ $t('page.compassStyleMonitorDetail.noImage') }}
                </div>
                <div class="style-meta">
                  <template v-if="viewMode === 'OSN'">
                    <div class="style-name" :title="row.styleName">
                      {{ row.styleName || '-' }}
                    </div>
                    <div class="style-osn">{{ row.osn }}</div>
                  </template>
                  <template v-else>
                    <div class="style-name style-msn">{{ row.msn }}</div>
                    <div class="style-osn" :title="row.styleName">
                      {{ row.styleName || '-' }} · {{ row.osn }}
                    </div>
                  </template>
                </div>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="categoryName"
            :label="$t('page.compassStyleMonitorDetail.categoryName')"
            width="140"
            show-overflow-tooltip
          />
          <ElTableColumn
            v-if="viewMode === 'OSN'"
            prop="msnCount"
            :label="$t('page.compassStyleMonitorDetail.msnCount')"
            width="80"
            align="right"
          />
          <ElTableColumn :label="$t('page.compassStyleMonitorDetail.firstListed')" width="110">
            <template #header>
              <span :title="$t('page.compassStyleMonitorDetail.firstListedTip')">{{
                $t('page.compassStyleMonitorDetail.firstListed')
              }}</span>
            </template>
            <template #default="{ row }">{{ row.firstListedDate || '-' }}</template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.compassStyleMonitorDetail.focus')" width="140">
            <template #default="{ row }">
              <ElTag
                v-for="t in row.focusTags"
                :key="t"
                size="small"
                :type="t === '长期滞销' ? 'danger' : 'success'"
                effect="plain"
                class="tag-item"
              >
                {{ t }}
              </ElTag>
              <span v-if="!row.focusTags?.length" class="placeholder">-</span>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="exposureUv"
            :label="$t('page.compassStyleMonitorDetail.exposureUv')"
            width="110"
            align="right"
            sortable="custom"
          />
          <ElTableColumn
            :label="$t('page.compassStyleMonitorDetail.dailyExposure')"
            width="100"
            align="right"
          >
            <template #default="{ row }">{{ perDay(row.exposureUv, row.activeDays) }}</template>
          </ElTableColumn>
          <ElTableColumn
            prop="detailUv"
            :label="$t('page.compassStyleMonitorDetail.detailUv')"
            width="100"
            align="right"
            sortable="custom"
          />
          <ElTableColumn
            prop="clickRate"
            :label="$t('page.compassStyleMonitorDetail.clickRate')"
            width="100"
            align="right"
            sortable="custom"
          >
            <template #default="{ row }">{{ fmt(row.clickRate) }}%</template>
          </ElTableColumn>
          <ElTableColumn
            prop="conversionRate"
            :label="$t('page.compassStyleMonitorDetail.conversionRate')"
            width="120"
            align="right"
          >
            <template #default="{ row }">{{ fmt(row.conversionRate) }}%</template>
          </ElTableColumn>
          <ElTableColumn
            prop="favCartCount"
            :label="$t('page.compassStyleMonitorDetail.favCart')"
            width="100"
            align="right"
            sortable="custom"
          />
          <ElTableColumn
            :label="$t('page.compassStyleMonitorDetail.dailyFavCart')"
            width="120"
            align="right"
          >
            <template #default="{ row }">{{ perDay(row.favCartCount, row.activeDays) }}</template>
          </ElTableColumn>
          <ElTableColumn
            prop="salesQty"
            :label="$t('page.compassStyleMonitorDetail.salesQty')"
            width="90"
            align="right"
            sortable="custom"
          />
          <ElTableColumn
            prop="salesAmount"
            :label="$t('page.compassStyleMonitorDetail.salesAmount')"
            width="120"
            align="right"
            sortable="custom"
          >
            <template #default="{ row }">
              <span class="sale-price">¥{{ formatAmount(row.salesAmount) }}</span>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="dailySales"
            :label="$t('page.compassStyleMonitorDetail.dailySales')"
            width="110"
            align="right"
            sortable="custom"
          >
            <template #default="{ row }">{{ fmt(row.dailySales) }}</template>
          </ElTableColumn>
          <ElTableColumn
            prop="boxStock"
            :label="$t('page.compassStyleMonitorDetail.boxStock')"
            width="90"
            align="right"
          />
          <ElTableColumn
            prop="cloudStock"
            :label="$t('page.compassStyleMonitorDetail.cloudStock')"
            width="100"
            align="right"
          />
          <ElTableColumn
            prop="totalStock"
            :label="$t('page.compassStyleMonitorDetail.totalStock')"
            width="95"
            align="right"
          />
          <ElTableColumn
            :label="$t('page.compassStyleMonitorDetail.sellableDays')"
            width="100"
            align="right"
          >
            <template #default="{ row }">
              <span :class="['days-value', stockStatusClass(row)]">
                {{ row.sellableDays == null ? '-' : fmt(row.sellableDays) }}
              </span>
            </template>
          </ElTableColumn>
          <ElTableColumn
            :label="$t('page.compassStyleMonitorDetail.stockState')"
            width="100"
            align="center"
          >
            <template #default="{ row }">
              <ElTag :type="stockStatusType(row)" size="small">
                {{ stockStatusLabel(row) }}
              </ElTag>
            </template>
          </ElTableColumn>
          <ElTableColumn
            v-if="viewMode === 'OSN'"
            :label="$t('page.compassStyleMonitorDetail.autoTags')"
            min-width="170"
          >
            <template #default="{ row }">
              <ElTag
                v-for="t in row.autoTags"
                :key="t"
                size="small"
                :type="autoTagType(t)"
                class="tag-item"
              >
                {{ autoTagLabel(t) }}
              </ElTag>
              <span v-if="!row.autoTags.length" class="placeholder">-</span>
            </template>
          </ElTableColumn>
          <ElTableColumn
            v-if="viewMode === 'OSN'"
            :label="$t('page.compassStyleMonitorDetail.manualTags')"
            min-width="150"
          >
            <template #default="{ row }">
              <ElTag
                v-for="t in row.manualTags"
                :key="t"
                size="small"
                effect="plain"
                class="tag-item"
              >
                {{ t }}
              </ElTag>
              <span v-if="!row.manualTags.length" class="placeholder">-</span>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.compassStyleMonitorDetail.suggestions')" min-width="300">
            <template #default="{ row }">
              <div class="suggestion-list">
                <ElTag
                  v-for="s in row.suggestions"
                  :key="s"
                  size="small"
                  effect="plain"
                  :type="suggestionType(s)"
                  class="suggestion-item"
                >
                  {{ s }}
                </ElTag>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn
            :label="$t('page.common.action')"
            :width="viewMode === 'OSN' ? 160 : 100"
            fixed="right"
          >
            <template #default="{ row }">
              <ElButton
                v-if="viewMode === 'OSN' && canEdit"
                type="primary"
                link
                @click="openTags(row)"
              >
                {{ $t('page.compassStyleMonitorDetail.addTags') }}
              </ElButton>
              <ElButton link @click="openSales(row)">{{
                $t('page.compassStyleMonitorDetail.sales')
              }}</ElButton>
            </template>
          </ElTableColumn>
        </ElTable>
      </div>

      <ElPagination
        class="pager"
        background
        layout="total, sizes, prev, pager, next, jumper"
        :total="total"
        :current-page="pageNum"
        :page-size="pageSize"
        :page-sizes="[10, 20, 50, 100]"
        @current-change="onPageChange"
        @size-change="onSizeChange"
      />
    </ElCard>

    <!-- 手动打标签 -->
    <ElDialog
      v-model="tagVisible"
      :title="$t('page.compassStyleMonitorDetail.tagDialogTitle', { osn: tagRow?.osn ?? '' })"
      width="520px"
      destroy-on-close
    >
      <div v-if="tagRow" class="tag-dialog">
        <div class="tag-block">
          <div class="tag-block-label">{{ $t('page.compassStyleMonitorDetail.autoTags') }}</div>
          <div>
            <ElTag
              v-for="t in tagRow.autoTags"
              :key="t"
              size="small"
              :type="autoTagType(t)"
              class="tag-item"
            >
              {{ autoTagLabel(t) }}
            </ElTag>
            <span v-if="!tagRow.autoTags.length" class="placeholder">{{
              $t('page.compassStyleMonitorDetail.none')
            }}</span>
          </div>
          <div class="tag-tip">
            {{ $t('page.compassStyleMonitorDetail.autoTagTip') }}
          </div>
        </div>
        <div class="tag-block">
          <div class="tag-block-label">{{ $t('page.compassStyleMonitorDetail.manualTags') }}</div>
          <ElSelect
            v-model="tagForm"
            multiple
            filterable
            allow-create
            default-first-option
            :reserve-keyword="false"
            :placeholder="$t('page.compassStyleMonitorDetail.tagPlaceholder')"
            style="width: 100%"
          >
            <ElOption v-for="t in tagOptions" :key="t" :label="autoTagLabel(t)" :value="t" />
          </ElSelect>
          <div class="tag-tip">{{ $t('page.compassStyleMonitorDetail.manualTagTip') }}</div>
        </div>
      </div>
      <template #footer>
        <ElButton @click="tagVisible = false">{{ $t('page.common.cancel') }}</ElButton>
        <ElButton type="primary" :loading="savingTags" @click="saveTags">{{
          $t('page.common.save')
        }}</ElButton>
      </template>
    </ElDialog>

    <!-- 销售明细 -->
    <ElDrawer v-model="salesVisible" size="72%" destroy-on-close>
      <template #header>
        <div class="drawer-header">
          <span class="drawer-title">{{
            $t('page.compassStyleMonitorDetail.salesDrawerTitle', { title: salesTitle })
          }}</span>
          <span class="drawer-sub">
            {{
              $t('page.compassStyleMonitorDetail.salesRange', {
                startDate: batch?.startDate,
                endDate: batch?.endDate || $t('page.compassStyleMonitorDetail.latest')
              })
            }}
          </span>
        </div>
      </template>
      <ElTable
        v-loading="salesLoading"
        :data="salesRows"
        border
        stripe
        max-height="calc(100vh - 160px)"
      >
        <ElTableColumn
          prop="statDate"
          :label="$t('page.compassStyleMonitorDetail.statDate')"
          width="110"
          fixed="left"
        />
        <ElTableColumn prop="msn" :label="$t('page.compassStyleMonitorDetail.msn')" width="130" />
        <ElTableColumn
          prop="productName"
          :label="$t('page.compassStyleMonitorDetail.productName')"
          min-width="220"
          show-overflow-tooltip
        />
        <ElTableColumn
          prop="exposureUv"
          :label="$t('page.compassStyleMonitorDetail.exposureUv')"
          width="100"
          align="right"
        />
        <ElTableColumn
          prop="detailUv"
          :label="$t('page.compassStyleMonitorDetail.detailUv')"
          width="100"
          align="right"
        />
        <ElTableColumn
          :label="$t('page.compassStyleMonitorDetail.clickRate')"
          width="95"
          align="right"
        >
          <template #default="{ row }">{{ ratioText(row.detailUv, row.exposureUv) }}</template>
        </ElTableColumn>
        <ElTableColumn
          :label="$t('page.compassStyleMonitorDetail.conversion')"
          width="105"
          align="right"
        >
          <template #default="{ row }">{{ ratioText(row.customerCount, row.detailUv) }}</template>
        </ElTableColumn>
        <ElTableColumn
          prop="favoriteCount"
          :label="$t('page.compassStyleMonitorDetail.favoriteCount')"
          width="80"
          align="right"
        />
        <ElTableColumn
          prop="cartUv"
          :label="$t('page.compassStyleMonitorDetail.addToCart')"
          width="80"
          align="right"
        />
        <ElTableColumn
          prop="salesQty"
          :label="$t('page.compassStyleMonitorDetail.salesQty')"
          width="80"
          align="right"
        />
        <ElTableColumn
          prop="salesAmount"
          :label="$t('page.compassStyleMonitorDetail.salesAmount')"
          width="110"
          align="right"
        >
          <template #default="{ row }">¥{{ formatAmount(row.salesAmount) }}</template>
        </ElTableColumn>
        <ElTableColumn
          :label="$t('page.compassStyleMonitorDetail.exposureUvValue')"
          width="115"
          align="right"
        >
          <template #default="{ row }">{{
            unitValueText(row.salesAmount, row.exposureUv)
          }}</template>
        </ElTableColumn>
        <ElTableColumn
          :label="$t('page.compassStyleMonitorDetail.detailUvValue')"
          width="115"
          align="right"
        >
          <template #default="{ row }">{{ unitValueText(row.salesAmount, row.detailUv) }}</template>
        </ElTableColumn>
        <ElTableColumn
          prop="onSaleStock"
          :label="$t('page.compassStyleMonitorDetail.onSaleStock')"
          width="120"
          align="right"
        />
      </ElTable>
    </ElDrawer>
  </div>
</template>

<script setup lang="ts">
  import {
    ElCard,
    ElRow,
    ElCol,
    ElButton,
    ElIcon,
    ElSpace,
    ElTag,
    ElForm,
    ElFormItem,
    ElInput,
    ElInputNumber,
    ElRadioGroup,
    ElRadioButton,
    ElSelect,
    ElOption,
    ElTable,
    ElTableColumn,
    ElPagination,
    ElDialog,
    ElDrawer,
    ElMessage,
    ElMessageBox
  } from 'element-plus'
  import CompressedImage from '@/components/business/compressed-image.vue'
  import { Download } from '@element-plus/icons-vue'
  import { useI18n } from 'vue-i18n'
  import {
    exportMonitorBatch,
    getMonitorBatch,
    pageMonitorStyles,
    pageMonitorMsns,
    getMonitorStyleSales,
    saveMonitorStyleTags,
    recalculateMonitorBatch,
    stopMonitorBatch,
    resumeMonitorBatch,
    type MonitorBatch,
    type MonitorBatchDetail,
    type MonitorFocus,
    type MonitorMsn,
    type MonitorStockStatus,
    type MonitorStyle,
    type MonitorStyleSales
  } from '@/api/compass-monitor'
  import BatchDialog from './modules/batch-dialog.vue'
  import BatchSearchInput from '@/components/business/batch-search-input.vue'
  import { usePermission } from '@/hooks/core/usePermission'
  import { useTableAutoHeight } from '@/hooks/core/useTableAutoHeight'
  import { useWorktabStore } from '@/store/modules/worktab'
  import { PAGE_STALE_KEYS, usePageStaleStore } from '@/store/modules/page-stale'

  defineOptions({ name: 'CompassStyleMonitorDetail' })

  const { t } = useI18n()
  const { hasPermission } = usePermission()
  const canEdit = computed(() => hasPermission('compass:style-monitor:edit'))
  const canExport = computed(() => hasPermission('compass:style-monitor:export'))

  const route = useRoute()
  const router = useRouter()
  // 缓存组件中的 route 是全局响应式的，异步回调时使用进入页面时的路径
  const tabPath = route.path
  const worktabStore = useWorktabStore()
  const pageStaleStore = usePageStaleStore()
  const batchId = Number(route.params.id)

  const AUTO_TAGS = [
    '高曝光',
    '低曝光',
    '高点击',
    '低点击',
    '高收藏加购',
    '低收藏加购',
    '爆款',
    '热销',
    '滞销'
  ]

  // 标签值来自后端，仅用于展示的文案做翻译
  const AUTO_TAG_LABEL_KEYS: Record<string, string> = {
    高曝光: 'page.compassStyleMonitorDetail.tagHighExposure',
    低曝光: 'page.compassStyleMonitorDetail.tagLowExposure',
    高点击: 'page.compassStyleMonitorDetail.tagHighClick',
    低点击: 'page.compassStyleMonitorDetail.tagLowClick',
    高收藏加购: 'page.compassStyleMonitorDetail.tagHighFavCart',
    低收藏加购: 'page.compassStyleMonitorDetail.tagLowFavCart',
    爆款: 'page.compassStyleMonitorDetail.tagHot',
    热销: 'page.compassStyleMonitorDetail.tagWarm',
    滞销: 'page.compassStyleMonitorDetail.tagSlow'
  }

  const autoTagLabel = (tag: string) => {
    const key = AUTO_TAG_LABEL_KEYS[tag]
    return key ? t(key) : tag
  }

  const pageLoading = ref(false)
  const detail = ref<MonitorBatchDetail | null>(null)
  const batch = computed<MonitorBatch | null>(() => detail.value?.batch ?? null)
  const summary = computed(
    () =>
      detail.value?.summary ?? {
        styleCount: 0,
        msnCount: 0,
        exposureUv: 0,
        detailUv: 0,
        favCartCount: 0,
        salesQty: 0,
        salesAmount: 0
      }
  )
  const categories = computed(() => detail.value?.categories ?? [])
  const tagOptions = computed(() => {
    const manual = detail.value?.manualTags ?? []
    return Array.from(new Set([...AUTO_TAGS, ...manual]))
  })

  type MonitorRow = MonitorStyle | MonitorMsn

  const viewMode = ref<'OSN' | 'MSN'>('MSN')
  const stylesLoading = ref(false)
  const styles = ref<MonitorRow[]>([])
  const tableWrapRef = ref<HTMLElement>()
  const { maxHeight, recompute } = useTableAutoHeight(tableWrapRef)
  const total = ref(0)
  const pageNum = ref(1)
  const pageSize = ref(20)
  const sortBy = ref<string>()
  const sortOrder = ref<'asc' | 'desc'>()
  const searchForm = ref<{
    keyword?: string
    category?: string
    tag?: string
    focus?: MonitorFocus
    stockStatus?: MonitorStockStatus
  }>({})
  const osns = ref<string[]>([])
  const msns = ref<string[]>([])
  const warnDays = ref(14)

  const configVisible = ref(false)
  const recalculating = ref(false)
  const stopping = ref(false)
  const resuming = ref(false)
  const exporting = ref(false)

  const tagVisible = ref(false)
  const tagRow = ref<MonitorStyle | null>(null)
  const tagForm = ref<string[]>([])
  const savingTags = ref(false)

  const salesVisible = ref(false)
  const salesLoading = ref(false)
  const salesTitle = ref('')
  const salesRows = ref<MonitorStyleSales[]>([])

  const formatInt = (v?: number | null) =>
    Number.isFinite(Number(v)) ? Number(v).toLocaleString('zh-CN') : '0'
  const formatAmount = (v?: number | null) =>
    Number.isFinite(Number(v)) ? Number(v).toFixed(2) : '0.00'
  const fmt = (v?: number | null) => {
    const n = Number(v)
    if (!Number.isFinite(n)) return '0'
    return n
      .toFixed(2)
      .replace(/(\.\d*?)0+$/, '$1')
      .replace(/\.$/, '')
  }
  const formatDateTime = (v?: string | null) => (v ? v.replace('T', ' ').slice(0, 19) : '-')
  const perDay = (value?: number | null, days?: number | null) => {
    const d = Math.max(Number(days) || 0, 1)
    return fmt(Number(value) / d)
  }
  const ratioText = (numerator?: number | null, denominator?: number | null) => {
    const d = Number(denominator ?? 0)
    if (!d) return '-'
    return `${((Number(numerator ?? 0) / d) * 100).toFixed(2)}%`
  }
  const unitValueText = (numerator?: number | null, denominator?: number | null) => {
    const d = Number(denominator ?? 0)
    if (!d) return '-'
    return `¥${(Number(numerator ?? 0) / d).toFixed(2)}`
  }

  const autoTagType = (tag: string) => {
    if (tag === '爆款') return 'danger'
    if (tag === '热销') return 'warning'
    if (tag.startsWith('高')) return 'success'
    if (tag.startsWith('低') || tag === '滞销') return 'info'
    return 'primary'
  }

  const stockState = (row: MonitorRow): MonitorStockStatus => row.stockStatus

  const stockStatusLabel = (row: MonitorRow) => {
    const state = stockState(row)
    if (state === 'OUT_OF_STOCK') return t('page.compassStyleMonitorDetail.stockOut')
    if (state === 'LOW_STOCK') return t('page.compassStyleMonitorDetail.stockLow')
    if (state === 'NORMAL') return t('page.compassStyleMonitorDetail.stockNormal')
    if (state === 'NO_SALES') return t('page.compassStyleMonitorDetail.noSales')
    return t('page.compassStyleMonitorDetail.noStock')
  }

  const stockStatusType = (row: MonitorRow) => {
    const state = stockState(row)
    if (state === 'OUT_OF_STOCK') return 'danger'
    if (state === 'LOW_STOCK') return 'warning'
    if (state === 'NORMAL') return 'success'
    return 'info'
  }

  const stockStatusClass = (row: MonitorRow) => {
    const state = stockState(row)
    if (state === 'OUT_OF_STOCK') return 'danger'
    if (state === 'LOW_STOCK') return 'warning'
    if (state === 'NORMAL') return 'normal'
    return 'muted'
  }

  const suggestionType = (text: string): 'danger' | 'warning' | 'success' | 'info' => {
    if (text.includes('断货') || text.includes('补货')) return 'danger'
    if (text.includes('表现良好')) return 'success'
    if (text.includes('暂无')) return 'info'
    return 'warning'
  }

  const loadDetail = async () => {
    detail.value = await getMonitorBatch(batchId)
    if (detail.value.batch?.name) {
      worktabStore.updateTabTitle(
        tabPath,
        t('page.compassStyleMonitorDetail.tabTitle', { name: detail.value.batch.name })
      )
    }
    // 头部汇总/阈值渲染完成后再量一次，避免表格下移后超出视口
    await nextTick()
    recompute()
  }

  const loadStyles = async () => {
    stylesLoading.value = true
    try {
      const baseParams = {
        pageNum: pageNum.value,
        pageSize: pageSize.value,
        keyword: searchForm.value.keyword?.trim() || undefined,
        category: searchForm.value.category || undefined,
        focus: searchForm.value.focus || undefined,
        stockStatus: searchForm.value.stockStatus || undefined,
        osns: osns.value.length ? osns.value : undefined,
        msns: msns.value.length ? msns.value : undefined,
        sortBy: sortBy.value,
        sortOrder: sortOrder.value,
        warnDays: warnDays.value
      }
      const res =
        viewMode.value === 'MSN'
          ? await pageMonitorMsns(batchId, baseParams)
          : await pageMonitorStyles(batchId, {
              ...baseParams,
              tag: searchForm.value.tag || undefined
            })
      styles.value = res.records || []
      total.value = res.total || 0
    } finally {
      stylesLoading.value = false
    }
  }

  const init = async () => {
    if (!Number.isFinite(batchId)) {
      router.replace({ name: 'CompassStyleMonitor' })
      return
    }
    pageLoading.value = true
    try {
      await Promise.all([loadDetail(), loadStyles()])
    } catch {
      // 拦截器已提示
    } finally {
      pageLoading.value = false
    }
  }

  const onSearch = () => {
    pageNum.value = 1
    loadStyles()
  }

  const onViewModeChange = async () => {
    searchForm.value.tag = undefined
    sortBy.value = undefined
    sortOrder.value = undefined
    pageNum.value = 1
    await nextTick()
    recompute()
    loadStyles()
  }

  const onWarnDaysChange = () => {
    pageNum.value = 1
    loadStyles()
  }

  const onReset = () => {
    searchForm.value = {}
    osns.value = []
    msns.value = []
    sortBy.value = undefined
    sortOrder.value = undefined
    pageNum.value = 1
    loadStyles()
  }

  const onPageChange = (p: number) => {
    pageNum.value = p
    loadStyles()
  }

  const onSizeChange = (s: number) => {
    pageSize.value = s
    pageNum.value = 1
    loadStyles()
  }

  const onSortChange = ({
    prop,
    order
  }: {
    prop: string
    order: 'ascending' | 'descending' | null
  }) => {
    if (!order) {
      sortBy.value = undefined
      sortOrder.value = undefined
    } else {
      sortBy.value = prop
      sortOrder.value = order === 'ascending' ? 'asc' : 'desc'
    }
    pageNum.value = 1
    loadStyles()
  }

  const onRecalculate = async () => {
    recalculating.value = true
    try {
      await recalculateMonitorBatch(batchId)
      pageStaleStore.mark(PAGE_STALE_KEYS.compassMonitorList)
      ElMessage.success(t('page.compassStyleMonitorDetail.recalculated'))
      await Promise.all([loadDetail(), loadStyles()])
    } catch {
      // 拦截器已提示
    } finally {
      recalculating.value = false
    }
  }

  const onStop = async () => {
    try {
      await ElMessageBox.confirm(
        t('page.compassStyleMonitorDetail.stopConfirm'),
        t('page.compassStyleMonitorDetail.stopMonitor'),
        {
          type: 'warning',
          confirmButtonText: t('page.compassStyleMonitorDetail.stopMonitor'),
          cancelButtonText: t('page.common.cancel')
        }
      )
    } catch {
      return
    }
    stopping.value = true
    try {
      await stopMonitorBatch(batchId)
      pageStaleStore.mark(PAGE_STALE_KEYS.compassMonitorList)
      ElMessage.success(t('page.compassStyleMonitorDetail.stoppedMessage'))
      await loadDetail()
    } catch {
      // 拦截器已提示
    } finally {
      stopping.value = false
    }
  }

  const onResume = async () => {
    try {
      await ElMessageBox.confirm(
        t('page.compassStyleMonitorDetail.resumeConfirm', {
          startDate: batch.value?.startDate ?? ''
        }),
        t('page.compassStyleMonitorDetail.resumeMonitor'),
        {
          type: 'info',
          confirmButtonText: t('page.compassStyleMonitorDetail.resumeMonitor'),
          cancelButtonText: t('page.common.cancel')
        }
      )
    } catch {
      return
    }
    resuming.value = true
    try {
      await resumeMonitorBatch(batchId)
      pageStaleStore.mark(PAGE_STALE_KEYS.compassMonitorList)
      ElMessage.success(t('page.compassStyleMonitorDetail.resumedMessage'))
      await Promise.all([loadDetail(), loadStyles()])
    } catch {
      // 拦截器已提示
    } finally {
      resuming.value = false
    }
  }

  const onConfigSaved = async () => {
    pageStaleStore.mark(PAGE_STALE_KEYS.compassMonitorList)
    await Promise.all([loadDetail(), loadStyles()])
  }

  const exportData = async () => {
    exporting.value = true
    try {
      const blob = await exportMonitorBatch(batchId, warnDays.value)
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '')
      const name = `款式监控_${batch.value?.name || batchId}_${stamp}.xlsx`.replace(
        /[\\/:*?"<>|]/g,
        '_'
      )
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = name
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      ElMessage.success(t('page.compassStyleMonitorDetail.exportSuccess'))
    } catch {
      // 拦截器已提示
    } finally {
      exporting.value = false
    }
  }

  const openTags = (row: MonitorStyle) => {
    tagRow.value = row
    tagForm.value = [...row.manualTags]
    tagVisible.value = true
  }

  const saveTags = async () => {
    if (!tagRow.value) return
    savingTags.value = true
    try {
      const saved = await saveMonitorStyleTags(batchId, tagRow.value.osn, tagForm.value)
      tagRow.value.manualTags = saved
      tagVisible.value = false
      ElMessage.success(t('page.compassStyleMonitorDetail.tagsSaved'))
      await loadDetail()
    } catch {
      // 拦截器已提示
    } finally {
      savingTags.value = false
    }
  }

  const openSales = async (row: MonitorRow) => {
    const msnMode = viewMode.value === 'MSN' && 'msn' in row
    const msn = msnMode ? row.msn : undefined
    salesTitle.value = msnMode
      ? t('page.compassStyleMonitorDetail.salesTitleMsn', {
          name: row.styleName || row.osn,
          msn: row.msn
        })
      : t('page.compassStyleMonitorDetail.salesTitleOsn', {
          name: row.styleName || row.osn,
          osn: row.osn
        })
    salesRows.value = []
    salesVisible.value = true
    salesLoading.value = true
    try {
      salesRows.value = await getMonitorStyleSales(batchId, row.osn, msn)
    } catch {
      // 拦截器已提示
    } finally {
      salesLoading.value = false
    }
  }

  onMounted(() => {
    init()
  })
</script>

<style lang="scss" scoped>
  .style-monitor-detail {
    .header-card {
      margin-bottom: 12px;
    }

    .header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 16px;
    }

    .header-left {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      min-width: 0;
    }

    .title-wrap {
      min-width: 0;
    }

    .title {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 18px;
      font-weight: 600;
      color: var(--el-text-color-primary);
    }

    .status-tag {
      font-weight: 500;
    }

    .subtitle {
      margin-top: 4px;
      font-size: 12px;
      color: var(--el-text-color-secondary);

      .dot {
        margin: 0 4px;
      }
    }

    .summary {
      margin-top: 16px;

      .stat {
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 12px 16px;
        background: var(--el-fill-color-lighter);
        border-radius: var(--art-radius-sm);
      }

      .label {
        font-size: 12px;
        color: var(--el-text-color-secondary);
      }

      .value {
        font-size: 20px;
        font-weight: 600;
        color: var(--el-text-color-primary);
      }
    }

    .thresholds {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      margin-top: 14px;
      padding-top: 12px;
      border-top: 1px dashed var(--el-border-color-lighter);

      .thresholds-label {
        font-size: 12px;
        color: var(--el-text-color-secondary);
      }
    }

    .filter-form {
      margin-bottom: 4px;
    }

    .warn-unit {
      margin-left: 4px;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    .stock-tip {
      margin-bottom: 10px;
      font-size: 12px;
      line-height: 18px;
      color: var(--el-text-color-secondary);

      .tip-sep {
        margin: 0 6px;
        color: var(--el-border-color);
      }
    }

    .suggestion-list {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      gap: 4px;
      padding: 2px 0;
    }

    .suggestion-item {
      max-width: 100%;
      height: auto;
      min-height: 20px;
      padding: 1px 6px;
      line-height: 16px;
      white-space: normal;
    }

    .days-value {
      font-weight: 600;

      &.danger {
        color: var(--el-color-danger);
      }

      &.warning {
        color: var(--el-color-warning);
      }

      &.normal {
        color: var(--el-color-success);
      }

      &.muted {
        color: var(--el-text-color-secondary);
      }
    }

    .style-cell {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .style-thumb {
      width: 40px;
      height: 52px;
      flex: none;
      border-radius: var(--art-radius-xs);
    }

    .no-img {
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--el-fill-color-light);
      color: var(--el-text-color-secondary);
      font-size: 11px;
    }

    .style-meta {
      min-width: 0;
    }

    .style-name {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-weight: 500;
    }

    .style-osn {
      margin-top: 2px;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    .sale-price {
      color: var(--el-color-danger);
      font-weight: 600;
    }

    .tag-item {
      margin-right: 4px;
      margin-bottom: 2px;
    }

    .placeholder {
      color: var(--el-text-color-placeholder);
      font-size: 12px;
    }

    .pager {
      margin-top: 16px;
      justify-content: flex-end;
    }

    .tag-dialog {
      .tag-block + .tag-block {
        margin-top: 20px;
      }

      .tag-block-label {
        margin-bottom: 8px;
        font-weight: 600;
      }

      .tag-tip {
        margin-top: 8px;
        font-size: 12px;
        color: var(--el-text-color-secondary);
      }
    }

    .drawer-header {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .drawer-title {
      font-size: 16px;
      font-weight: 600;
    }

    .drawer-sub {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    .mr-1 {
      margin-right: 4px;
    }
  }
</style>
