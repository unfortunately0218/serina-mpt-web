<template>
  <div class="stockout-forecast">
    <SupplierPickerDialog
      v-model:visible="supplierPickerVisible"
      :model-value="searchForm.supplier"
      :options="supplierOptions"
      @update:model-value="searchForm.supplier = $event"
    />

    <ElCard class="filter-card" shadow="never">
      <ElForm :model="searchForm" inline @submit.prevent>
        <ElFormItem :label="$t('page.inventoryForecast.warehouse')">
          <ElSelect
            v-model="searchForm.warehouse"
            style="width: 280px"
            filterable
            @change="onWarehouseChange"
          >
            <ElOption
              v-for="item in warehouseOptions"
              :key="item.code"
              :label="item.name"
              :value="item.code"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryForecast.salesWindow')">
          <ElSelect v-model="searchForm.windowDays" style="width: 120px" @change="onSearch">
            <ElOption
              v-for="d in WINDOW_OPTIONS"
              :key="d"
              :label="$t('page.inventoryForecast.windowDays', { days: d })"
              :value="d"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryForecast.osn')">
          <BatchSearchInput
            v-model="searchForm.osn"
            :title="$t('page.inventoryForecast.osn')"
            :placeholder="$t('page.inventoryForecast.batchPlaceholder')"
            @search="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryForecast.msn')">
          <BatchSearchInput
            v-model="searchForm.msn"
            :title="$t('page.inventoryForecast.msn')"
            :placeholder="$t('page.inventoryForecast.batchPlaceholder')"
            @search="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryForecast.productName')">
          <ElInput
            v-model="searchForm.name"
            :placeholder="$t('page.inventoryForecast.productNamePlaceholder')"
            clearable
            style="width: 150px"
            @keyup.enter="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryForecast.category')">
          <ElSelect
            v-model="searchForm.category"
            :placeholder="$t('page.inventoryForecast.categoryPlaceholder')"
            clearable
            filterable
            multiple
            collapse-tags
            collapse-tags-tooltip
            style="width: 200px"
            @change="onSearch"
          >
            <ElOption v-for="c in categories" :key="c" :label="c" :value="c" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryForecast.supplier')">
          <div class="supplier-filter-trigger" @click="openSupplierPicker">
            <ElInput
              :model-value="supplierFilterText"
              readonly
              :placeholder="$t('page.inventoryForecast.allSuppliers')"
              style="width: 170px"
            >
              <template #suffix>
                <ElIcon
                  v-if="supplierFilterText"
                  class="supplier-filter-clear"
                  @click.stop="clearSupplierFilter"
                >
                  <CircleClose />
                </ElIcon>
              </template>
            </ElInput>
          </div>
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryForecast.supplierCode')">
          <BatchSearchInput
            v-model="searchForm.supplierCode"
            :title="$t('page.inventoryForecast.supplierCode')"
            :placeholder="$t('page.inventoryForecast.batchPlaceholder')"
            @search="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryForecast.salesTierFilter')">
          <ElSelect
            v-model="searchForm.salesTier"
            multiple
            filterable
            clearable
            collapse-tags
            collapse-tags-tooltip
            :placeholder="$t('page.inventoryForecast.allTiers')"
            style="width: 170px"
            @change="onSearch"
          >
            <ElOptionGroup :label="$t('page.inventoryForecast.tierGroupLevel')">
              <ElOption :label="$t('page.productList.tier1')" value="1" />
              <ElOption :label="$t('page.productList.tier2')" value="2" />
              <ElOption :label="$t('page.productList.tier3')" value="3" />
              <ElOption :label="$t('page.productList.tier4')" value="4" />
              <ElOption :label="$t('page.productList.tier5')" value="5" />
              <ElOption :label="$t('page.productList.tier6')" value="6" />
              <ElOption :label="$t('page.productList.tierUncalculated')" value="0" />
            </ElOptionGroup>
            <ElOptionGroup :label="$t('page.inventoryForecast.tierGroupTag')">
              <ElOption :label="$t('page.productList.tierOffSeason')" value="过季下架款" />
              <ElOption :label="$t('page.productList.tierOffSeasonHot')" value="非应季爆款" />
              <ElOption :label="$t('page.productList.tierInSeason')" value="应季款" />
            </ElOptionGroup>
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryForecast.clearanceFilter')">
          <ElSelect
            v-model="searchForm.clearance"
            :placeholder="$t('page.common.all')"
            clearable
            style="width: 120px"
            @change="onSearch"
          >
            <ElOption :label="$t('page.productList.clearanceOnly')" :value="true" />
            <ElOption :label="$t('page.productList.clearanceExclude')" :value="false" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryForecast.seasonFilter')">
          <ElSelect
            v-model="searchForm.seasons"
            multiple
            filterable
            clearable
            collapse-tags
            collapse-tags-tooltip
            :placeholder="$t('page.inventoryForecast.allSeasons')"
            style="width: 150px"
            @change="onSearch"
          >
            <ElOption v-for="item in seasonOptions" :key="item" :label="item" :value="item" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryForecast.tags')">
          <ElSelect
            v-model="searchForm.tags"
            multiple
            filterable
            clearable
            collapse-tags
            collapse-tags-tooltip
            :placeholder="$t('page.inventoryForecast.allTags')"
            style="width: 170px"
            @change="onSearch"
          >
            <ElOption v-for="item in tagOptions" :key="item" :label="item" :value="item" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryForecast.remark')">
          <ElInput
            v-model="searchForm.remark"
            :placeholder="$t('page.inventoryForecast.remarkPlaceholder')"
            clearable
            style="width: 150px"
            @keyup.enter="onSearch"
            @clear="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.inventoryForecast.status')">
          <ElSelect
            v-model="searchForm.status"
            :placeholder="$t('page.inventoryForecast.statusPlaceholder')"
            multiple
            collapse-tags
            collapse-tags-tooltip
            clearable
            style="width: 200px"
            @change="onSearch"
          >
            <ElOption :label="$t('page.inventoryForecast.outOfStock')" value="OUT_OF_STOCK" />
            <ElOption :label="$t('page.inventoryForecast.lowStock')" value="LOW_STOCK" />
            <ElOption :label="$t('page.inventoryForecast.normal')" value="NORMAL" />
            <ElOption
              :label="$t('page.inventoryForecast.unreplenishableStatus')"
              value="UNREPLENISHABLE"
            />
            <ElOption :label="$t('page.inventoryForecast.ignoredStatus')" value="IGNORED" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" @click="onSearch">{{ $t('page.common.search') }}</ElButton>
          <ElButton @click="onReset">{{ $t('page.common.reset') }}</ElButton>
        </ElFormItem>
      </ElForm>

      <div class="meta-line">
        <span v-if="statStart && statEnd">
          {{
            $t('page.inventoryForecast.salesRange', {
              start: statStart,
              end: statEnd,
              days: searchForm.windowDays
            })
          }}
        </span>
        <span v-else>{{ $t('page.inventoryForecast.noSalesData') }}</span>
        <span>
          {{
            $t('page.inventoryForecast.stockScope', {
              name: forecast?.warehouseName || searchForm.warehouse
            })
          }}
        </span>
        <span v-if="summary.excludedNoSalesCount > 0">
          {{
            $t('page.inventoryForecast.excludedNoSales', {
              count: summary.excludedNoSalesCount
            })
          }}
        </span>
      </div>
    </ElCard>

    <ElCard class="main-card" shadow="never">
      <div class="summary-cards">
        <div class="stat-card plain">
          <div class="stat-value">{{ formatInt(summary.totalStock) }}</div>
          <div class="stat-label">{{ $t('page.inventoryForecast.totalStock') }}</div>
        </div>
        <ElDivider direction="vertical" class="summary-divider" />
        <div
          class="stat-card"
          :class="{ active: activeStatuses.length === 0 }"
          @click="clearStatus"
        >
          <div class="stat-value">{{ formatInt(summary.totalCount) }}</div>
          <div class="stat-label">{{ $t('page.inventoryForecast.totalMsn') }}</div>
        </div>
        <div
          class="stat-card danger"
          :class="{ active: activeStatuses.includes('OUT_OF_STOCK') }"
          @click="toggleStatus('OUT_OF_STOCK')"
        >
          <div class="stat-value">{{ formatInt(summary.outOfStockCount) }}</div>
          <div class="stat-label">{{ $t('page.inventoryForecast.outOfStock') }}</div>
        </div>
        <div
          class="stat-card warning"
          :class="{ active: activeStatuses.includes('LOW_STOCK') }"
          @click="toggleStatus('LOW_STOCK')"
        >
          <div class="stat-value">{{ formatInt(summary.lowStockCount) }}</div>
          <div class="stat-label">{{ $t('page.inventoryForecast.lowStock') }}</div>
        </div>
        <div
          class="stat-card success"
          :class="{ active: activeStatuses.includes('NORMAL') }"
          @click="toggleStatus('NORMAL')"
        >
          <div class="stat-value">{{ formatInt(summary.normalCount) }}</div>
          <div class="stat-label">{{ $t('page.inventoryForecast.normalSellable') }}</div>
        </div>
        <div
          class="stat-card unreplenishable"
          :class="{ active: activeStatuses.includes('UNREPLENISHABLE') }"
          @click="toggleStatus('UNREPLENISHABLE')"
        >
          <div class="stat-value">{{ formatInt(summary.unreplenishableCount) }}</div>
          <div class="stat-label">{{ $t('page.inventoryForecast.unreplenishableStatus') }}</div>
        </div>
        <div
          class="stat-card ignored"
          :class="{ active: activeStatuses.includes('IGNORED') }"
          @click="toggleStatus('IGNORED')"
        >
          <div class="stat-value">{{ formatInt(summary.ignoredCount) }}</div>
          <div class="stat-label">{{ $t('page.inventoryForecast.ignoredStatus') }}</div>
        </div>
      </div>

      <div class="table-tip">
        {{ $t('page.inventoryForecast.calcTip') }}
      </div>

      <ArtTableHeader
        :loading="loading"
        layout="refresh,size,fullscreen,columns,settings"
        @refresh="onSearch"
      >
        <template #left>
          <div class="toolbar">
            <ElSpace>
              <ElTag
                v-if="selectedRows.length"
                class="selection-count"
                type="primary"
                effect="plain"
              >
                {{ $t('page.inventoryForecast.selectedRows', { count: selectedRows.length }) }}
              </ElTag>
              <ElButton :disabled="!selectedRows.length" @click="ignoreSelected(true)">
                {{ $t('page.inventoryForecast.ignoreSelected') }}
              </ElButton>
              <ElButton :disabled="!selectedRows.length" @click="ignoreSelected(false)">
                {{ $t('page.inventoryForecast.unignoreSelected') }}
              </ElButton>
              <ElButton :disabled="!selectedRows.length" @click="batchUnreplenishable">
                {{ $t('page.inventoryForecast.batchUnreplenishable') }}
              </ElButton>
              <ElButton
                v-if="canCreateReplenish"
                type="success"
                plain
                :disabled="!selectedRows.length"
                @click="openCreateReplenish"
              >
                {{ $t('page.inventoryForecast.createReplenish') }}
              </ElButton>
              <ElButton type="primary" plain :loading="exporting" @click="exportDetail">
                {{ $t('page.inventoryForecast.exportDetail') }}
              </ElButton>
            </ElSpace>
          </div>
        </template>
      </ArtTableHeader>

      <div ref="tableWrapRef" class="table-wrap">
        <ElTable
          v-loading="loading"
          :data="rows"
          border
          stripe
          row-key="msn"
          height="100%"
          :default-sort="{ prop: 'sellableDays', order: 'ascending' }"
          @sort-change="onSortChange"
          @selection-change="onSelectionChange"
          @cell-click="onCellClick"
        >
          <ElTableColumn type="selection" width="44" fixed="left" />
          <ElTableColumn
            :label="$t('page.inventoryForecast.imageColumn')"
            min-width="58"
            align="center"
            class-name="image-col"
            fixed="left"
          >
            <template #default="{ row }">
              <CompressedImage
                v-if="row.imageUrl"
                :src="row.imageUrl"
                :preview-src-list="[resolveAssetUrl(row.imageUrl)]"
                fit="cover"
                class="msn-thumb"
              />
              <div v-else class="msn-thumb no-img">
                {{ $t('page.inventoryForecast.noImage') }}
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="msn"
            :label="$t('page.inventoryForecast.msn')"
            min-width="116"
            sortable="custom"
            fixed="left"
          >
            <template #default="{ row }">
              <span class="msn-code">{{ row.msn }}</span>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.inventoryForecast.productNameColumn')" min-width="168">
            <template #default="{ row }">
              <div class="msn-name">{{ row.productName || '-' }}</div>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="osn"
            :label="$t('page.inventoryForecast.osn')"
            min-width="86"
            sortable="custom"
          />
          <ElTableColumn
            prop="categoryName"
            :label="$t('page.inventoryForecast.categoryL3')"
            min-width="76"
          >
            <template #default="{ row }">
              <div class="cell-wrap">{{ row.categoryName || '-' }}</div>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="supplier"
            :label="$t('page.inventoryForecast.supplier')"
            min-width="120"
            show-overflow-tooltip
          />
          <ElTableColumn
            prop="supplierCode"
            :label="$t('page.inventoryForecast.supplierCode')"
            min-width="90"
            show-overflow-tooltip
          />
          <ElTableColumn
            prop="costPrice"
            :label="$t('page.inventoryForecast.costPrice')"
            min-width="96"
            align="right"
            sortable="custom"
          >
            <template #default="{ row }">
              <span v-if="row.costPrice != null">¥{{ fmtMoney(row.costPrice) }}</span>
              <span v-else class="muted-dash">—</span>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.inventoryForecast.tags')" min-width="190">
            <template #default="{ row }">
              <div v-if="rowTagView(row).shown.length" class="lock-tags">
                <ElTooltip
                  v-for="item in rowTagView(row).shown"
                  :key="item.key"
                  :content="item.tip"
                  :disabled="!item.tip"
                  placement="top"
                >
                  <ElTag
                    size="small"
                    :type="item.type"
                    :effect="item.effect"
                    :class="item.bw ? 'tag-bw' : item.black ? 'tag-black' : ''"
                  >
                    {{ item.label }}
                  </ElTag>
                </ElTooltip>
                <ElPopover
                  v-if="rowTagView(row).hidden.length"
                  placement="top"
                  :width="200"
                  trigger="hover"
                  popper-class="tag-more-popper"
                >
                  <template #reference>
                    <ElTag size="small" type="info" effect="plain" class="tag-more">
                      +{{ rowTagView(row).hidden.length }}
                    </ElTag>
                  </template>
                  <div class="tag-more__list">
                    <div
                      v-for="item in rowTagView(row).hidden"
                      :key="item.key"
                      class="tag-more__item"
                    >
                      {{ item.label }}
                    </div>
                  </div>
                </ElPopover>
              </div>
              <span v-else>-</span>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.inventoryForecast.remark')" min-width="200">
            <template #default="{ row }">
              <div v-if="remarkEditingMsn === row.msn" class="remark-editor">
                <ElInput
                  :ref="setRemarkInputRef"
                  v-model="remarkDraft"
                  size="small"
                  maxlength="500"
                  :placeholder="$t('page.inventoryForecast.remarkInputPlaceholder')"
                  @keyup.enter="saveRemark(row)"
                  @keyup.esc="cancelRemark"
                />
                <div class="remark-editor__row">
                  <ElDatePicker
                    v-model="remarkExpireDraft"
                    type="date"
                    size="small"
                    format="YYYY-MM-DD"
                    value-format="YYYY-MM-DD"
                    :clearable="false"
                    :disabled-date="isPastDate"
                    class="remark-editor__date"
                  />
                  <ElButton link type="primary" size="small" @click="saveRemark(row)">
                    {{ $t('page.common.save') }}
                  </ElButton>
                  <ElButton link size="small" @click="cancelRemark">
                    {{ $t('page.common.cancel') }}
                  </ElButton>
                </div>
              </div>
              <div
                v-else
                class="remark-cell"
                :class="{ 'is-empty': !row.remark }"
                :title="row.remark || ''"
                @click="startRemarkEdit(row)"
              >
                <div class="remark-cell__text">
                  {{ row.remark || $t('page.inventoryForecast.remarkInputPlaceholder') }}
                </div>
                <div v-if="row.remarkExpireAt" class="remark-cell__expire">
                  {{
                    $t('page.inventoryForecast.remarkExpireAt', {
                      date: remarkExpireDate(row)
                    })
                  }}
                </div>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="totalStock"
            :label="$t('page.inventoryForecast.stockBreakdown')"
            min-width="96"
            align="right"
            sortable="custom"
          >
            <template #default="{ row }">
              <ElPopover
                placement="top"
                :width="220"
                trigger="hover"
                popper-class="mini-table-popper"
              >
                <template #reference>
                  <strong class="stock-total">{{ row.totalStock }}</strong>
                </template>
                <div class="mini-table">
                  <div class="mini-table__head">
                    <span>{{ $t('page.inventoryForecast.stockLocation') }}</span>
                    <span>{{ $t('page.inventoryForecast.stockQty') }}</span>
                  </div>
                  <div class="mini-table__row">
                    <span>{{ $t('page.inventoryForecast.mainStock') }}</span>
                    <strong>{{ row.mainStock }}</strong>
                  </div>
                  <div class="mini-table__row">
                    <span>{{ $t('page.inventoryForecast.purchaseStock') }}</span>
                    <strong>{{ row.purchaseStock }}</strong>
                  </div>
                  <div class="mini-table__row">
                    <span>{{ $t('page.inventoryForecast.tmallStock') }}</span>
                    <strong>{{ row.tmallStock ?? 0 }}</strong>
                  </div>
                  <div class="mini-table__row">
                    <span>{{ $t('page.inventoryForecast.cloudStock') }}</span>
                    <strong>{{ row.cloudStock }}</strong>
                  </div>
                </div>
              </ElPopover>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="inTransitQty"
            :label="$t('page.inventoryForecast.inTransit')"
            min-width="78"
            align="right"
            sortable="custom"
          >
            <template #default="{ row }">
              <strong v-if="row.inTransitQty">{{ row.inTransitQty }}</strong>
              <span v-else class="muted-dash">—</span>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="salesQty"
            :label="$t('page.inventoryForecast.salesAndDaily')"
            min-width="96"
            align="right"
            sortable="custom"
          >
            <template #default="{ row }">
              <div class="sales-cell">
                <ElPopover
                  placement="top"
                  :width="260"
                  trigger="hover"
                  popper-class="sales-detail-popper"
                  :disabled="!row.platformSales?.length"
                >
                  <template #reference>
                    <strong class="sales-cell__qty">{{ row.salesQty }}</strong>
                  </template>
                  <div class="mini-table">
                    <div class="mini-table__head">
                      <span>{{ $t('page.inventoryForecast.shopColumn') }}</span>
                      <span>{{ $t('page.inventoryForecast.salesQtyColumn') }}</span>
                    </div>
                    <div class="mini-table__body">
                      <div
                        v-for="p in row.platformSales"
                        :key="`${p.platform}|${p.shopName || ''}`"
                        class="mini-table__row"
                      >
                        <span class="mini-table__shop-cell">
                          <span class="mini-table__shop">{{ p.shopName || p.platform }}</span>
                          <span v-if="p.shopName" class="mini-table__sub">{{ p.platform }}</span>
                        </span>
                        <strong>{{ p.quantity }}</strong>
                      </div>
                    </div>
                  </div>
                </ElPopover>
                <span>{{ $t('page.inventoryForecast.dailyShort') }} {{ fmt(row.dailySales) }}</span>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="sellableDays"
            :label="$t('page.inventoryForecast.sellableDays')"
            min-width="78"
            align="right"
            sortable="custom"
          >
            <template #default="{ row }">
              <span :class="['days-value', statusClass(row.status)]">
                {{ fmt(row.sellableDays) }}
              </span>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="leadTimeDays"
            :label="$t('page.inventoryForecast.leadTimeDays')"
            min-width="92"
            align="right"
            sortable="custom"
          >
            <template #default="{ row }">
              <span
                v-if="leadEditingMsn === row.msn"
                class="lead-edit-host is-editing"
                @keydown.enter.prevent="saveLeadTime"
                @keydown.esc.prevent="cancelLeadTime"
              >
                <ElInputNumber
                  v-model="leadDraft"
                  :min="0"
                  :max="365"
                  :precision="0"
                  size="small"
                  controls-position="right"
                  class="lead-edit__number"
                />
              </span>
              <span
                v-else
                class="lead-value"
                :title="$t('page.inventoryForecast.leadEditHint')"
                @click.stop="startLeadEdit(row)"
              >
                {{ $t('page.inventoryForecast.leadTimeValue', { days: row.leadTimeDays }) }}
              </span>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="replenishMoq"
            :label="$t('page.inventoryForecast.replenishMoq')"
            min-width="72"
            align="right"
            sortable="custom"
          >
            <template #default="{ row }">
              {{ row.productId ? (row.replenishMoq ?? 0) : '-' }}
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="suggestQty"
            :label="$t('page.inventoryForecast.suggestQty')"
            min-width="96"
            align="right"
            sortable="custom"
          >
            <template #header>
              <ElTooltip
                :content="$t('page.inventoryForecast.suggestQtyHint')"
                placement="top"
                effect="dark"
              >
                <span class="suggest-head">{{ $t('page.inventoryForecast.suggestQty') }}</span>
              </ElTooltip>
            </template>
            <template #default="{ row }">
              <span v-if="row.replenishable === false" class="muted-dash">—</span>
              <ElPopover
                v-else
                placement="top"
                :width="200"
                trigger="hover"
                popper-class="mini-table-popper"
                :disabled="!row.suggestDetails?.length"
              >
                <template #reference>
                  <strong class="suggest-qty">{{ row.suggestQty || 0 }}</strong>
                </template>
                <div class="mini-table">
                  <div class="mini-table__head">
                    <span>{{ $t('page.inventoryForecast.size') }}</span>
                    <span>{{ $t('page.inventoryForecast.suggestQty') }}</span>
                  </div>
                  <div class="mini-table__body">
                    <div
                      v-for="item in row.suggestDetails"
                      :key="item.barcode"
                      class="mini-table__row"
                    >
                      <span class="mini-table__spec">{{ item.size || item.barcode }}</span>
                      <strong>{{ item.suggestQty }}</strong>
                    </div>
                  </div>
                </div>
              </ElPopover>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="sellableDaysAfterReplenish"
            :label="$t('page.inventoryForecast.sellableDaysAfterReplenish')"
            min-width="110"
            align="right"
            sortable="custom"
          >
            <template #header>
              <ElTooltip
                :content="$t('page.inventoryForecast.sellableDaysAfterReplenishHint')"
                placement="top"
                effect="dark"
              >
                <span>{{ $t('page.inventoryForecast.sellableDaysAfterReplenish') }}</span>
              </ElTooltip>
            </template>
            <template #default="{ row }">
              <span class="days-value is-after">{{ fmt(row.sellableDaysAfterReplenish) }}</span>
            </template>
          </ElTableColumn>
          <ElTableColumn
            :label="$t('page.inventoryForecast.barcode')"
            min-width="58"
            align="center"
          >
            <template #default="{ row }">
              {{ row.barcodeCount }}
              <span v-if="row.outOfStockBarcodeCount" class="out-count">
                /{{ row.outOfStockBarcodeCount }}
              </span>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.inventoryForecast.barcodeAlerts')" min-width="150">
            <template #default="{ row }">
              <div v-if="row.barcodeAlerts?.length" class="barcode-alerts">
                <div
                  v-for="(line, index) in barcodeAlertLines(row)"
                  :key="index"
                  class="barcode-alerts__line"
                  :class="line.status === 'OUT_OF_STOCK' ? 'is-out' : 'is-low'"
                >
                  {{ line.text }}
                </div>
              </div>
              <span v-else>-</span>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.inventoryForecast.status')" min-width="90" fixed="right">
            <template #default="{ row }">
              <ElTag v-if="row.ignored" type="info" size="small">
                {{ $t('page.inventoryForecast.ignoredStatus') }}
              </ElTag>
              <ElTag v-else :type="statusType(row.status)" size="small">
                {{ statusLabel(row.status) }}
              </ElTag>
            </template>
          </ElTableColumn>
          <ElTableColumn
            :label="$t('page.inventoryForecast.actionColumn')"
            min-width="132"
            fixed="right"
            align="center"
          >
            <template #default="{ row }">
              <div class="action-cell">
                <ElButton link type="primary" size="small" @click="openBarcodeDetail(row)">
                  {{ $t('page.inventoryForecast.stockDetail') }}
                </ElButton>
                <ElButton
                  link
                  :type="row.replenishable === false ? 'success' : 'danger'"
                  size="small"
                  @click="toggleReplenishable(row)"
                >
                  {{
                    row.replenishable === false
                      ? $t('page.inventoryForecast.setReplenishable')
                      : $t('page.inventoryForecast.setUnreplenishable')
                  }}
                </ElButton>
              </div>
            </template>
          </ElTableColumn>
        </ElTable>
      </div>

      <ElDialog
        v-model="detailVisible"
        class="barcode-detail-dialog"
        :title="detailTitle"
        width="min(1220px, 94vw)"
        align-center
        append-to-body
      >
        <div class="detail-tip">{{ $t('page.inventoryForecast.barcodeDetailTip') }}</div>
        <div v-if="detailView" class="detail-suggest">
          <span v-if="detailView.replenishable === false" class="detail-suggest__off">
            {{ $t('page.inventoryForecast.detailSuggestUnreplenishable') }}
          </span>
          <span v-else-if="(detailView.replenishMoq || 0) > 0">
            {{
              $t('page.inventoryForecast.detailSuggestWithMoq', {
                qty: detailView.suggestQty || 0,
                moq: detailView.replenishMoq
              })
            }}
          </span>
          <span v-else>
            {{ $t('page.inventoryForecast.detailSuggest', { qty: detailView.suggestQty || 0 }) }}
          </span>
        </div>
        <ElTable
          v-if="detailBarcodes.length"
          v-loading="detailLoading"
          :data="detailBarcodes"
          size="small"
          border
          max-height="440"
        >
          <ElTableColumn
            prop="barcode"
            :label="$t('page.inventoryForecast.barcode')"
            min-width="150"
          >
            <template #default="{ row: bc }">
              <div class="cell-wrap barcode-wrap">{{ bc.barcode }}</div>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.inventoryForecast.size')" width="70" align="center">
            <template #default="{ row: bc }">{{ bc.size || '-' }}</template>
          </ElTableColumn>
          <ElTableColumn
            prop="mainStock"
            :label="$t('page.inventoryForecast.mainStock')"
            width="90"
            align="right"
          />
          <ElTableColumn
            prop="purchaseStock"
            :label="$t('page.inventoryForecast.purchaseStock')"
            width="96"
            align="right"
          />
          <ElTableColumn
            prop="tmallStock"
            :label="$t('page.inventoryForecast.tmallStock')"
            width="96"
            align="right"
          />
          <ElTableColumn
            prop="cloudStock"
            :label="$t('page.inventoryForecast.cloudStock')"
            width="104"
            align="right"
          />
          <ElTableColumn
            prop="inTransitQty"
            :label="$t('page.inventoryForecast.inTransit')"
            width="90"
            align="right"
          />
          <ElTableColumn
            prop="totalStock"
            :label="$t('page.inventoryForecast.totalSellable')"
            width="96"
            align="right"
          />
          <ElTableColumn
            :label="$t('page.inventoryForecast.sellableDays')"
            width="96"
            align="right"
          >
            <template #default="{ row: bc }">{{ fmt(bc.sellableDays) }}</template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.inventoryForecast.suggestQty')" width="96" align="right">
            <template #default="{ row: bc }">
              <strong v-if="bc.suggestQty > 0" class="suggest-qty">{{ bc.suggestQty }}</strong>
              <span v-else class="muted-dash">0</span>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.inventoryForecast.barcodeStatus')" width="110">
            <template #default="{ row: bc }">
              <ElTag :type="statusType(bc.status)" size="small">
                {{ barcodeStatusLabel(bc.status) }}
              </ElTag>
            </template>
          </ElTableColumn>
        </ElTable>
        <div v-else v-loading="detailLoading" class="barcode-empty">
          {{
            detailLoading
              ? $t('page.inventoryForecast.loadingBarcode')
              : $t('page.inventoryForecast.noStockRecord')
          }}
        </div>
        <template #footer>
          <ElButton @click="detailVisible = false">
            {{ $t('page.inventoryForecast.closeDialog') }}
          </ElButton>
        </template>
      </ElDialog>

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

    <!-- 批量创建补货单：勾选货号 → 逐款逐条码填写数量 -->
    <ReplenishCreateDialog
      v-model:visible="replenishState.visible"
      :preset-msns="replenishState.msns"
      :preset-warehouses="replenishState.warehouses"
      :preset-window-days="searchForm.windowDays"
      @created="onReplenishCreated"
    />
  </div>
</template>

<script setup lang="ts">
  import {
    ElCard,
    ElForm,
    ElFormItem,
    ElSelect,
    ElOption,
    ElOptionGroup,
    ElInput,
    ElInputNumber,
    ElIcon,
    ElDatePicker,
    ElButton,
    ElTable,
    ElTableColumn,
    ElTag,
    ElTooltip,
    ElPopover,
    ElPagination,
    ElDialog,
    ElMessage,
    ElMessageBox
  } from 'element-plus'
  import CompressedImage from '@/components/business/compressed-image.vue'
  import { CircleClose } from '@element-plus/icons-vue'
  import {
    pageStockoutForecast,
    getStockoutBarcodes,
    getStockoutFilterOptions,
    getStockoutWarehouses,
    setStockoutIgnored,
    setStockoutRemark,
    updateStockoutReplenish,
    exportStockoutForecast,
    type StockoutForecastPage,
    type StockoutForecastSummary,
    type StockoutMsnRow,
    type StockoutStatus,
    type StockoutStatusFilter,
    type StockoutBarcodeAlert,
    type StockoutBarcodeView,
    type WarehouseOption
  } from '@/api/stockout-forecast'
  import { SUPPLIER_UNSET, type ProductSupplierOption } from '@/api/product'
  import { useUserStore } from '@/store/modules/user'
  import { useI18n } from 'vue-i18n'
  import { useRouter } from 'vue-router'
  import ReplenishCreateDialog from '../replenish-order/create-dialog.vue'
  import { resolveAssetUrl } from '@/utils/asset'

  import ArtTableHeader from '@/components/core/tables/art-table-header/index.vue'
  import BatchSearchInput from '@/components/business/batch-search-input.vue'
  import SupplierPickerDialog from '@/components/business/supplier-picker-dialog.vue'
  defineOptions({ name: 'InventoryStockoutForecast' })

  const { t, locale } = useI18n()
  const router = useRouter()
  const userStore = useUserStore()

  const WINDOW_OPTIONS = [7, 14, 30]
  /** 标签列最多展示 4 个，与商品列表一致 */
  const ROW_TAG_VISIBLE = 4
  const EMPTY_SUMMARY: StockoutForecastSummary = {
    totalCount: 0,
    outOfStockCount: 0,
    lowStockCount: 0,
    normalCount: 0,
    unreplenishableCount: 0,
    totalStock: 0,
    salesQty: 0,
    excludedNoSalesCount: 0,
    ignoredCount: 0
  }

  const loading = ref(false)
  const exporting = ref(false)
  const forecast = ref<StockoutForecastPage | null>(null)
  const rows = computed(() => forecast.value?.records ?? [])
  const total = computed(() => forecast.value?.total ?? 0)
  const summary = computed(() => forecast.value?.summary ?? EMPTY_SUMMARY)
  const categories = computed(() => forecast.value?.categories ?? [])
  const statStart = computed(() => forecast.value?.statStart || '')
  const statEnd = computed(() => forecast.value?.statEnd || '')

  const pageNum = ref(1)
  const pageSize = ref(20)
  const sortBy = ref('sellableDays')
  const sortOrder = ref<'asc' | 'desc'>('asc')
  const warehouseOptions = ref<WarehouseOption[]>([])
  const DEFAULT_WAREHOUSE = 'VIP:主仓'
  const supplierOptions = ref<ProductSupplierOption[]>([])
  const supplierPickerVisible = ref(false)
  const tagOptions = ref<string[]>([])
  const seasonOptions = ref<string[]>([])
  const searchForm = ref<{
    windowDays: number
    osn: string[]
    msn: string[]
    name: string
    category: string[]
    status: StockoutStatusFilter[]
    warehouse: string
    remark: string
    supplier: string[]
    supplierCode: string[]
    salesTier: string[]
    clearance?: boolean
    tags: string[]
    seasons: string[]
  }>({
    windowDays: 7,
    osn: [],
    msn: [],
    name: '',
    category: [],
    status: [],
    warehouse: DEFAULT_WAREHOUSE,
    remark: '',
    supplier: [],
    supplierCode: [],
    salesTier: [],
    clearance: false,
    tags: [],
    seasons: []
  })

  const selectedRows = ref<StockoutMsnRow[]>([])

  const tableWrapRef = ref<HTMLElement>()

  /** 库存明细弹窗 */
  const detailVisible = ref(false)
  const detailLoading = ref(false)
  const detailRow = ref<StockoutMsnRow>()
  const detailView = ref<StockoutBarcodeView>()
  const detailBarcodes = computed(() => detailView.value?.barcodes ?? [])
  const detailTitle = computed(() => {
    const row = detailRow.value
    if (!row) return t('page.inventoryForecast.barcodeDetail')
    const name = row.productName ? ` · ${row.productName}` : ''
    return `${t('page.inventoryForecast.barcodeDetail')} · ${row.msn}${name}`
  })

  const activeStatuses = computed(() => searchForm.value.status)

  const formatInt = (v?: number | null) =>
    Number.isFinite(Number(v)) ? Number(v).toLocaleString('zh-CN') : '0'
  const fmt = (v?: number | null) => {
    const n = Number(v)
    if (!Number.isFinite(n)) return '0'
    return n
      .toFixed(2)
      .replace(/(\.\d*?)0+$/, '$1')
      .replace(/\.$/, '')
  }
  const fmtMoney = (v?: number | null) =>
    Number.isFinite(Number(v))
      ? Number(v).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : '-'

  const statusLabel = (status: StockoutStatus) => {
    if (status === 'OUT_OF_STOCK') return t('page.inventoryForecast.outOfStock')
    if (status === 'LOW_STOCK') return t('page.inventoryForecast.lowStock')
    if (status === 'UNREPLENISHABLE') return t('page.inventoryForecast.unreplenishableStatus')
    return t('page.inventoryForecast.normal')
  }
  const barcodeStatusLabel = (status: StockoutStatus) => {
    if (status === 'OUT_OF_STOCK') return t('page.inventoryForecast.outOfStock')
    if (status === 'LOW_STOCK') return t('page.inventoryForecast.lowStock')
    return t('page.inventoryForecast.inStock')
  }
  const statusType = (status: StockoutStatus): 'danger' | 'warning' | 'info' | 'success' => {
    if (status === 'OUT_OF_STOCK') return 'danger'
    if (status === 'LOW_STOCK') return 'warning'
    if (status === 'UNREPLENISHABLE') return 'info'
    return 'success'
  }
  const statusClass = (status: StockoutStatus) => {
    if (status === 'OUT_OF_STOCK') return 'danger'
    if (status === 'LOW_STOCK') return 'warning'
    if (status === 'UNREPLENISHABLE') return 'unreplenishable'
    return 'normal'
  }

  // ====================== 商品标签（与商品列表配色一致） ======================

  type TagTone = 'primary' | 'success' | 'warning' | 'info' | 'danger'

  interface RowTagItem {
    key: string
    label: string
    type?: TagTone
    effect?: 'dark' | 'light' | 'plain'
    /** 悬停提示（清仓计划） */
    tip?: string
    /** 黑白朴素样式：白底、深色字、灰边 */
    bw?: boolean
    /** 黑底白字（清仓标签） */
    black?: boolean
  }

  /** 销售分层文案与配色沿用商品列表，保证两处展示一致 */
  const tierLabel = (tier: number) => t(`page.productList.tier${tier}`)

  const tierTagType = (tier: number): TagTone => {
    if (tier === 1) return 'danger'
    if (tier === 2) return 'success'
    if (tier === 3) return 'warning'
    if (tier === 4) return 'warning'
    if (tier === 6) return 'primary'
    return 'info'
  }

  const tierExtraTagType = (tag: string): TagTone => (tag === '应季款' ? 'primary' : 'info')

  const TIER_TAG_KEYS: Record<string, string> = {
    过季下架款: 'tierOffSeason',
    非应季爆款: 'tierOffSeasonHot',
    应季款: 'tierInSeason'
  }

  const tierTagLabel = (tag: string) => {
    const key = TIER_TAG_KEYS[tag]
    return key ? t(`page.productList.${key}`) : tag
  }

  /** 展示顺序：清仓 → 独占 → 保留 → 销售分层 → 附加分层 → 商品标签 */
  const rowTagView = (row: StockoutMsnRow): { shown: RowTagItem[]; hidden: RowTagItem[] } => {
    const items: RowTagItem[] = []
    if (row.clearancePlanName) {
      items.push({
        key: 'clearance',
        label: `${t('page.productList.clearanceTag')}${row.clearancePlanName}`,
        black: true,
        tip: t('page.productList.clearanceTagTip', { name: row.clearancePlanName })
      })
    }
    if (row.exclusivePlatform) {
      items.push({
        key: 'exclusive',
        label: t('page.productList.lockExclusiveTag', { platform: row.exclusivePlatform }),
        type: 'danger',
        effect: 'dark'
      })
    }
    for (const platform of row.reservedPlatforms || []) {
      items.push({
        key: `reserved-${platform}`,
        label: t('page.productList.lockReservedTag', { platform }),
        type: 'warning',
        effect: 'plain'
      })
    }
    if (row.salesTier) {
      items.push({
        key: 'tier',
        label: tierLabel(row.salesTier),
        type: tierTagType(row.salesTier),
        effect: 'light',
        bw: row.salesTier === 5
      })
    }
    for (const tag of row.salesTierTags || []) {
      items.push({
        key: `tier-${tag}`,
        label: tierTagLabel(tag),
        type: tierExtraTagType(tag),
        effect: 'plain',
        bw: tag !== '应季款'
      })
    }
    for (const tag of row.productTags || []) {
      items.push({ key: `tag-${tag}`, label: tag, type: 'info', bw: true })
    }
    return {
      shown: items.slice(0, ROW_TAG_VISIBLE),
      hidden: items.slice(ROW_TAG_VISIBLE)
    }
  }

  // ====================== 供应商 / 标签筛选选项 ======================

  const supplierFilterText = computed(() => {
    const selected = searchForm.value.supplier.map((name) =>
      name === SUPPLIER_UNSET ? t('page.productList.supplierUnset') : name
    )
    if (!selected.length) return ''
    return selected.length <= 2
      ? selected.join('、')
      : `${selected.slice(0, 2).join('、')} 等 ${selected.length} 个`
  })

  const loadFilterOptions = async () => {
    try {
      const data = await getStockoutFilterOptions()
      supplierOptions.value = data?.suppliers || []
      tagOptions.value = data?.tags || []
      seasonOptions.value = data?.seasons || []
    } catch {
      // 拦截器已提示，保留已有选项
    }
  }

  /** 打开前刷新供应商，确保新维护的供应商立即可选 */
  const openSupplierPicker = async () => {
    await loadFilterOptions()
    supplierPickerVisible.value = true
  }

  const clearSupplierFilter = () => {
    searchForm.value.supplier = []
    onSearch()
  }

  /** 条码预警文案：已断货 / 即将断货分开归组，按尺码列出；无尺码时回退条码 */
  const barcodeAlertLines = (row: StockoutMsnRow) => {
    const alerts = row.barcodeAlerts || []
    const zh = locale.value.startsWith('zh')
    const alertLabel = (a: StockoutBarcodeAlert) => {
      if (!a.size) return zh ? `条码 ${a.barcode}` : `barcode ${a.barcode}`
      return zh ? `${a.size.replace(/码$/, '')}码` : a.size
    }
    const labelsOf = (status: StockoutStatus) => [
      ...new Set(alerts.filter((a) => a.status === status).map(alertLabel))
    ]
    const lines: { status: StockoutStatus; text: string }[] = []
    const out = labelsOf('OUT_OF_STOCK')
    if (out.length) {
      lines.push({
        status: 'OUT_OF_STOCK',
        text: t('page.inventoryForecast.barcodeOutText', { codes: out.join('、') })
      })
    }
    const low = labelsOf('LOW_STOCK')
    if (low.length) {
      lines.push({
        status: 'LOW_STOCK',
        text: t('page.inventoryForecast.barcodeLowText', { codes: low.join('、') })
      })
    }
    return lines
  }

  const loadWarehouses = async () => {
    try {
      const list = await getStockoutWarehouses()
      if (!list?.length) return
      warehouseOptions.value = list
      const current = searchForm.value.warehouse
      if (!list.some((o) => o.code === current)) {
        const preferred = list.find((o) => o.code === DEFAULT_WAREHOUSE) ?? list[0]
        searchForm.value.warehouse = preferred?.code ?? list[0].code
        loadList()
      }
    } catch {
      // 拦截器已提示，保留默认分仓
    }
  }

  const loadList = async () => {
    loading.value = true
    try {
      const params = {
        pageNum: pageNum.value,
        pageSize: pageSize.value,
        windowDays: searchForm.value.windowDays,
        keyword: searchForm.value.name.trim() || undefined,
        osn: searchForm.value.osn.length ? searchForm.value.osn : undefined,
        msn: searchForm.value.msn.length ? searchForm.value.msn : undefined,
        category: searchForm.value.category.length
          ? searchForm.value.category.join(',')
          : undefined,
        status: searchForm.value.status.length ? searchForm.value.status : undefined,
        sortBy: sortBy.value,
        sortOrder: sortOrder.value,
        warehouse: searchForm.value.warehouse || DEFAULT_WAREHOUSE,
        remark: searchForm.value.remark.trim() || undefined,
        supplier: searchForm.value.supplier.length ? searchForm.value.supplier : undefined,
        supplierCode: searchForm.value.supplierCode.length
          ? searchForm.value.supplierCode
          : undefined,
        salesTier: searchForm.value.salesTier.length ? searchForm.value.salesTier : undefined,
        clearance: searchForm.value.clearance,
        tags: searchForm.value.tags.length ? searchForm.value.tags : undefined,
        seasons: searchForm.value.seasons.length ? searchForm.value.seasons : undefined
      }
      // 首屏偶发空响应（app 初始化阶段 token/签名未就绪），补一次重试，避免误显示“暂无有效订单”
      let page = await pageStockoutForecast(params).catch(() => null)
      if (!page || !page.summary) {
        await new Promise((resolve) => setTimeout(resolve, 300))
        page = await pageStockoutForecast(params).catch(() => null)
      }
      if (!page) return
      forecast.value = page
    } finally {
      loading.value = false
    }
  }

  const onSearch = () => {
    pageNum.value = 1
    loadList()
  }

  const onWarehouseChange = () => {
    onSearch()
  }

  const onReset = () => {
    searchForm.value = {
      windowDays: 7,
      osn: [],
      msn: [],
      name: '',
      category: [],
      status: [],
      warehouse: DEFAULT_WAREHOUSE,
      remark: '',
      supplier: [],
      supplierCode: [],
      salesTier: [],
      clearance: false,
      tags: [],
      seasons: []
    }
    sortBy.value = 'sellableDays'
    sortOrder.value = 'asc'
    pageNum.value = 1
    selectedRows.value = []
    loadList()
  }

  const toggleStatus = (status: StockoutStatusFilter) => {
    const list = searchForm.value.status
    const idx = list.indexOf(status)
    if (idx >= 0) list.splice(idx, 1)
    else list.push(status)
    onSearch()
  }

  const clearStatus = () => {
    if (!searchForm.value.status.length) return
    searchForm.value.status = []
    onSearch()
  }

  /** 货号备注：行内编辑，Enter 保存，Esc 取消，清空即删除备注；有效期默认 15 天后 */
  const remarkEditingMsn = ref('')
  const remarkDraft = ref('')
  const remarkExpireDraft = ref('')
  let remarkInputEl: HTMLInputElement | null = null

  const pad2 = (n: number) => String(n).padStart(2, '0')
  const formatDate = (d: Date) =>
    `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
  const defaultRemarkExpire = () => {
    const d = new Date()
    d.setDate(d.getDate() + 15)
    return formatDate(d)
  }
  const remarkExpireDate = (row: StockoutMsnRow) => (row.remarkExpireAt || '').slice(0, 10)
  const isPastDate = (date: Date) => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return date.getTime() < today.getTime()
  }

  const setRemarkInputRef = (el: any) => {
    remarkInputEl = (el?.input as HTMLInputElement | undefined) ?? null
  }

  const startRemarkEdit = async (row: StockoutMsnRow) => {
    remarkEditingMsn.value = row.msn
    remarkDraft.value = row.remark || ''
    remarkExpireDraft.value = remarkExpireDate(row) || defaultRemarkExpire()
    await nextTick()
    remarkInputEl?.focus()
  }

  const cancelRemark = () => {
    remarkEditingMsn.value = ''
    remarkDraft.value = ''
    remarkExpireDraft.value = ''
  }

  const savingRemark = ref(false)
  const saveRemark = async (row: StockoutMsnRow) => {
    if (remarkEditingMsn.value !== row.msn || savingRemark.value) return
    const next = remarkDraft.value.trim()
    const prev = (row.remark || '').trim()
    const expire = next ? remarkExpireDraft.value || defaultRemarkExpire() : ''
    const prevExpire = remarkExpireDate(row)
    if (next === prev && (!next || expire === prevExpire)) {
      cancelRemark()
      return
    }
    savingRemark.value = true
    try {
      await setStockoutRemark(row.msn, next, next ? expire : undefined)
      row.remark = next
      row.remarkExpireAt = next ? `${expire}T23:59:59` : null
      cancelRemark()
      ElMessage.success(
        next ? t('page.inventoryForecast.remarkSaved') : t('page.inventoryForecast.remarkCleared')
      )
      // 备注筛选生效时，改完备注需要重排列表
      if (searchForm.value.remark.trim()) loadList()
    } catch {
      // 拦截器已提示
    } finally {
      savingRemark.value = false
    }
  }

  /** 货期行内编辑：点单元格进入，Enter / 点外部保存，Esc 取消；写回商品款后整表重算 */
  const leadEditingMsn = ref('')
  const leadDraft = ref<number>(10)
  let leadOutsideBound = false

  const onLeadOutside = (e: MouseEvent) => {
    const target = e.target as HTMLElement | null
    if (target?.closest('.lead-edit-host.is-editing')) return
    saveLeadTime()
  }

  const bindLeadOutside = () => {
    if (leadOutsideBound) return
    document.addEventListener('mousedown', onLeadOutside, true)
    leadOutsideBound = true
  }

  const unbindLeadOutside = () => {
    if (!leadOutsideBound) return
    document.removeEventListener('mousedown', onLeadOutside, true)
    leadOutsideBound = false
  }

  const startLeadEdit = async (row: StockoutMsnRow) => {
    if (!row.osn) {
      ElMessage.warning(t('page.inventoryForecast.noOsn'))
      return
    }
    leadEditingMsn.value = row.msn
    leadDraft.value = row.leadTimeDays ?? 10
    bindLeadOutside()
    await nextTick()
    document.querySelector<HTMLInputElement>('.lead-edit-host.is-editing input')?.focus()
  }

  const cancelLeadTime = () => {
    leadEditingMsn.value = ''
    unbindLeadOutside()
  }

  const saveLeadTime = async () => {
    const msn = leadEditingMsn.value
    if (!msn) return
    const row = rows.value.find((r) => r.msn === msn)
    const next = Number(leadDraft.value)
    cancelLeadTime()
    if (!row) return
    if (!Number.isFinite(next) || next < 0 || next > 365) {
      ElMessage.warning(t('page.inventoryForecast.leadRange'))
      return
    }
    const days = Math.trunc(next)
    if (days === row.leadTimeDays) return
    try {
      await updateStockoutReplenish({ osn: row.osn, leadTimeDays: days })
      ElMessage.success(t('page.inventoryForecast.leadSaved'))
      loadList()
    } catch {
      // 拦截器已提示
    }
  }

  /** 操作列：设置该款为不可补 / 可补 */
  const toggleReplenishable = async (row: StockoutMsnRow) => {
    if (!row.osn) {
      ElMessage.warning(t('page.inventoryForecast.noOsn'))
      return
    }
    const next = row.replenishable === false
    if (!next) {
      try {
        await ElMessageBox.confirm(
          t('page.inventoryForecast.unreplenishableConfirm'),
          t('page.inventoryForecast.unreplenishableConfirmTitle'),
          { type: 'warning', confirmButtonText: t('page.common.confirm') }
        )
      } catch {
        return
      }
    }
    try {
      await updateStockoutReplenish({ osn: row.osn, replenishable: next })
      row.replenishable = next
      ElMessage.success(
        next
          ? t('page.inventoryForecast.replenishableSet')
          : t('page.inventoryForecast.unreplenishableSet')
      )
      loadList()
    } catch {
      // 拦截器已提示
    }
  }

  onBeforeUnmount(unbindLeadOutside)

  /** 单击货期单元格即进入编辑（整格热区，不限于数字文字） */
  const onCellClick = (row: StockoutMsnRow, column: { property?: string }) => {
    if (column?.property !== 'leadTimeDays') return
    if (leadEditingMsn.value === row.msn) return
    startLeadEdit(row)
  }

  /** 批量设为不可补：按所选货号去重后的款号批量写覆盖表 / 商品表 */
  const batchUnreplenishable = async () => {
    const osns = [...new Set(selectedRows.value.map((row) => row.osn).filter(Boolean))]
    if (!osns.length) {
      ElMessage.warning(t('page.inventoryForecast.noOsn'))
      return
    }
    try {
      await ElMessageBox.confirm(
        t('page.inventoryForecast.batchUnreplenishableConfirm', { count: osns.length }),
        t('page.inventoryForecast.batchUnreplenishable'),
        { type: 'warning', confirmButtonText: t('page.common.confirm') }
      )
    } catch {
      return
    }
    try {
      const results = await Promise.allSettled(
        osns.map((osn) => updateStockoutReplenish({ osn, replenishable: false }))
      )
      const failed = results.filter((r) => r.status === 'rejected').length
      if (failed) {
        ElMessage.warning(
          t('page.inventoryForecast.batchUnreplenishablePartial', {
            count: osns.length - failed,
            failed
          })
        )
      } else {
        ElMessage.success(
          t('page.inventoryForecast.batchUnreplenishableDone', { count: osns.length })
        )
      }
      selectedRows.value = []
      loadList()
    } catch {
      // 拦截器已提示
    }
  }

  const onSelectionChange = (rows: StockoutMsnRow[]) => {
    selectedRows.value = rows
  }

  // ====================== 批量创建补货单 ======================

  const canCreateReplenish = computed(() =>
    (userStore.info.permissions || []).includes('inventory:replenish:create')
  )

  const replenishState = reactive({
    visible: false,
    msns: [] as string[],
    warehouses: [] as string[]
  })

  /** 勾选货号 → 打开建单弹窗：勾选款式直接生成条码明细，补货数量默认填建议数量 */
  const openCreateReplenish = () => {
    const msns = [...new Set(selectedRows.value.map((row) => row.msn).filter(Boolean))]
    if (!msns.length) {
      ElMessage.warning(t('page.inventoryForecast.createReplenishEmpty'))
      return
    }
    replenishState.msns = msns
    // 勾选行可能分属主仓 / 主仓（线下款），建单弹窗按这些分仓取条码明细
    replenishState.warehouses = [
      ...new Set(selectedRows.value.map((row) => row.warehouse).filter((w): w is string => !!w))
    ]
    replenishState.visible = true
  }

  const onReplenishCreated = (id: number) => {
    selectedRows.value = []
    if (id) router.push(`/inventory/replenish-order/${id}`)
  }

  const ignoreSelected = async (ignored: boolean) => {
    const osns = [...new Set(selectedRows.value.map((row) => row.osn).filter(Boolean))]
    if (!osns.length) {
      ElMessage.warning(t('page.inventoryForecast.ignoredNeedOsn'))
      return
    }
    const action = ignored
      ? t('page.inventoryForecast.ignoreAction')
      : t('page.inventoryForecast.unignoreAction')
    try {
      await ElMessageBox.confirm(
        t('page.inventoryForecast.ignoreConfirm', { action, count: osns.length }),
        t('page.inventoryForecast.ignoreTitle'),
        { type: 'warning', confirmButtonText: t('page.common.confirm') }
      )
    } catch {
      return
    }
    try {
      await setStockoutIgnored(osns, ignored)
      ElMessage.success(t('page.inventoryForecast.ignoreDone', { action, count: osns.length }))
      selectedRows.value = []
      loadList()
    } catch {
      // 拦截器已提示
    }
  }

  const onPageChange = (p: number) => {
    pageNum.value = p
    loadList()
  }

  const onSizeChange = (s: number) => {
    pageSize.value = s
    pageNum.value = 1
    loadList()
  }

  const onSortChange = ({
    prop,
    order
  }: {
    prop: string
    order: 'ascending' | 'descending' | null
  }) => {
    if (!order) {
      sortBy.value = 'sellableDays'
      sortOrder.value = 'asc'
    } else {
      sortBy.value = prop
      sortOrder.value = order === 'ascending' ? 'asc' : 'desc'
    }
    pageNum.value = 1
    loadList()
  }

  /** 操作列：弹窗查看该货号下每个条码（码）的库存明细 */
  const openBarcodeDetail = async (row: StockoutMsnRow) => {
    detailRow.value = row
    detailView.value = undefined
    detailVisible.value = true
    detailLoading.value = true
    try {
      detailView.value = await getStockoutBarcodes({
        msn: row.msn,
        windowDays: searchForm.value.windowDays,
        warehouse: searchForm.value.warehouse || DEFAULT_WAREHOUSE
      })
    } catch {
      // 拦截器已提示
    } finally {
      detailLoading.value = false
    }
  }

  /** 导出明细：带当前筛选条件，仅导出已断货 / 即将断货（可售正常与已忽略不导出） */
  const exportDetail = async () => {
    if (summary.value.outOfStockCount + summary.value.lowStockCount <= 0) {
      ElMessage.warning(t('page.inventoryForecast.exportEmpty'))
      return
    }
    exporting.value = true
    try {
      const blob = await exportStockoutForecast({
        windowDays: searchForm.value.windowDays,
        keyword: searchForm.value.name.trim() || undefined,
        osn: searchForm.value.osn.length ? searchForm.value.osn : undefined,
        msn: searchForm.value.msn.length ? searchForm.value.msn : undefined,
        category: searchForm.value.category.length
          ? searchForm.value.category.join(',')
          : undefined,
        warehouse: searchForm.value.warehouse || DEFAULT_WAREHOUSE,
        remark: searchForm.value.remark.trim() || undefined,
        supplier: searchForm.value.supplier.length ? searchForm.value.supplier : undefined,
        supplierCode: searchForm.value.supplierCode.length
          ? searchForm.value.supplierCode
          : undefined,
        salesTier: searchForm.value.salesTier.length ? searchForm.value.salesTier : undefined,
        clearance: searchForm.value.clearance,
        tags: searchForm.value.tags.length ? searchForm.value.tags : undefined,
        seasons: searchForm.value.seasons.length ? searchForm.value.seasons : undefined
      })
      const d = new Date()
      const p = (n: number) => String(n).padStart(2, '0')
      const stamp = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}`
      const name = `断货预估明细_${stamp}.xlsx`
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = name
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      ElMessage.success(t('page.inventoryForecast.exportSuccess'))
    } catch {
      // 拦截器已提示
    } finally {
      exporting.value = false
    }
  }

  onMounted(() => {
    loadWarehouses()
    loadFilterOptions()
    loadList()
  })
</script>

<style lang="scss" scoped>
  .stockout-forecast {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;

    .filter-card {
      flex-shrink: 0;
      margin-bottom: 12px;
    }

    .main-card {
      display: flex;
      flex: 1;
      flex-direction: column;
      min-height: 0;

      :deep(.el-card__body) {
        display: flex;
        flex: 1;
        flex-direction: column;
        min-height: 0;
      }
    }

    .table-wrap {
      flex: 1;
      min-height: 0;
    }

    :deep(#art-table-header) {
      flex-shrink: 0;
    }

    .meta-line {
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    .summary-cards {
      display: flex;
      flex-shrink: 0;
      gap: 12px;
      margin-bottom: 10px;
      overflow-x: auto;
    }

    .summary-divider {
      align-self: stretch;
      height: auto;
      margin: 4px 0;
    }

    .stat-card {
      min-width: 150px;
      padding: 12px 16px;
      border: 1px solid var(--el-border-color-lighter);
      border-radius: var(--art-radius-md);
      cursor: pointer;
      transition: all 0.2s;

      &:hover {
        border-color: var(--el-color-primary-light-5);
      }

      &.active {
        border-color: var(--el-color-primary);
        background: var(--el-color-primary-light-9);
      }

      &.danger .stat-value {
        color: var(--el-color-danger);
      }

      &.warning .stat-value {
        color: var(--el-color-warning);
      }

      &.success .stat-value {
        color: var(--el-color-success);
      }

      &.plain {
        cursor: default;
      }

      &.ignored .stat-value {
        color: var(--el-text-color-secondary);
      }

      &.unreplenishable .stat-value {
        color: var(--el-color-info);
      }
    }

    .toolbar {
      display: flex;
      align-items: center;
      gap: 8px;

      .selection-count {
        font-weight: 600;
      }
    }

    .stat-value {
      font-size: 22px;
      font-weight: 600;
      color: var(--el-text-color-primary);
    }

    .stat-label {
      margin-top: 2px;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    .table-tip {
      flex-shrink: 0;
      margin-bottom: 10px;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    .supplier-filter-trigger {
      cursor: pointer;
    }

    .supplier-filter-clear {
      cursor: pointer;
    }

    .msn-cell {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .msn-thumb {
      width: 40px;
      height: 52px;
      flex: none;
      // block 去掉 inline 基线下方的空隙，否则图片列会比别的行高出几像素、视觉上错位
      display: block;
      margin: 0 auto;
      border-radius: var(--art-radius-xs);
    }

    // 图片列收窄左右内边距：默认 12px 会让 40px 的缩略图撑出内容盒，看起来偏左
    :deep(.image-col .cell) {
      padding-left: 4px;
      padding-right: 4px;
    }

    .no-img {
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--el-fill-color-light);
      color: var(--el-text-color-secondary);
      font-size: 11px;
    }

    .msn-code {
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }

    // 商品名称单独成列，允许自动换行、完整显示
    .msn-name {
      font-size: 12px;
      line-height: 1.45;
      color: var(--el-text-color-secondary);
      white-space: normal;
      word-break: break-word;
      overflow-wrap: anywhere;
    }

    // 备注列：整格可点，空备注显示浅色提示，超长省略并用 title 悬浮查看
    .remark-cell {
      min-height: 22px;
      padding: 1px 4px;
      border-radius: var(--art-radius-xs);
      font-size: 12px;
      line-height: 1.4;
      color: var(--el-text-color-regular);
      cursor: text;
      transition: background-color 0.2s;

      &:hover {
        background: var(--el-fill-color-light);
      }

      &.is-empty {
        color: var(--el-text-color-placeholder);
      }
    }

    .remark-cell__text {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .remark-cell__expire {
      margin-top: 1px;
      font-size: 11px;
      color: var(--el-text-color-secondary);
    }

    .remark-editor {
      display: flex;
      flex-direction: column;
      gap: 4px;

      &__row {
        display: flex;
        align-items: center;
        gap: 6px;
      }

      &__date {
        width: 126px;
      }
    }

    // 条码预警：已断货红色、即将断货橙色，按尺码归组
    .barcode-alerts {
      display: flex;
      flex-direction: column;
      gap: 2px;
      font-size: 12px;
      line-height: 1.35;
      white-space: normal;
      word-break: break-word;

      &__line {
        &.is-out {
          color: var(--el-color-danger);
        }

        &.is-low {
          color: var(--el-color-warning);
        }
      }
    }

    .lock-tags {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px;

      .el-tag {
        margin: 0;
      }

      /* 黑白朴素标签：跟随主题底色、深色字、灰边，深色模式下同样可见 */
      :deep(.el-tag.tag-bw) {
        --el-tag-bg-color: var(--el-bg-color);
        --el-tag-border-color: var(--el-border-color);
        --el-tag-text-color: var(--el-text-color-primary);

        color: var(--el-text-color-primary);
        background-color: var(--el-bg-color);
        border-color: var(--el-border-color);
      }

      /* 黑底白字标签（清仓） */
      :deep(.el-tag.tag-black) {
        --el-tag-bg-color: #000;
        --el-tag-border-color: #000;
        --el-tag-text-color: #fff;

        color: #fff;
        background-color: #000;
        border-color: #000;
      }

      .tag-more {
        cursor: default;
      }
    }

    .tag-more__list {
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 12px;
    }

    .tag-more__item {
      line-height: 1.4;
    }

    // 货期列：平时是虚线可编辑文本，点开变步进器
    .lead-value {
      display: inline-block;
      border-bottom: 1px dashed transparent;
      cursor: text;
      transition: color 0.15s;

      &:hover {
        color: var(--el-color-primary);
        border-bottom-color: var(--el-color-primary-light-5);
      }
    }

    .lead-edit-host {
      display: inline-flex;
      align-items: center;
    }

    .lead-edit__number {
      width: 88px;
    }

    .action-cell {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2px;
      line-height: 1.2;

      :deep(.el-button + .el-button) {
        margin-left: 0;
      }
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

      &.unreplenishable {
        color: var(--el-color-info);
      }
    }

    .out-count {
      font-size: 12px;
      color: var(--el-color-danger);
    }

    .suggest-head {
      border-bottom: 1px dashed var(--el-border-color-darker);
      cursor: help;
    }

    .suggest-qty {
      font-family: 'DIN', 'PingFang SC', sans-serif;
      font-weight: 600;
      color: var(--el-color-primary);
      font-variant-numeric: tabular-nums;
    }

    .muted-dash {
      color: var(--el-text-color-placeholder);
    }

    // 长文本列自动换行（三级分类 / 条码）
    .cell-wrap {
      white-space: normal;
      word-break: break-word;
      line-height: 1.35;
    }

    .barcode-wrap {
      font-variant-numeric: tabular-nums;
      word-break: break-all;
    }

    .stock-total {
      font-size: 15px;
      font-variant-numeric: tabular-nums;
      color: var(--el-text-color-primary);
    }

    .transit-cell {
      display: inline-block;
      min-width: 28px;
      text-align: right;
      font-variant-numeric: tabular-nums;

      &.is-editable {
        border-bottom: 1px dashed transparent;
        cursor: pointer;
        transition: color 0.15s;

        &:hover {
          color: var(--el-color-primary);
          border-bottom-color: var(--el-color-primary-light-5);

          .muted-dash {
            color: inherit;
          }
        }
      }
    }

    .sales-cell {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      line-height: 1.35;

      strong {
        font-family: 'DIN', 'PingFang SC', sans-serif;
        font-size: 13px;
        color: var(--el-text-color-primary);
      }

      span {
        font-size: 11px;
        color: var(--el-text-color-secondary);
      }
    }

    .detail-tip {
      margin-bottom: 8px;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    .detail-suggest {
      margin: -2px 0 10px;
      font-size: 12px;
      color: var(--el-text-color-regular);

      .suggest-qty,
      b {
        color: var(--el-color-primary);
      }

      &__off {
        color: var(--el-text-color-secondary);
      }
    }

    .barcode-empty {
      padding: 12px 0;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    .pager {
      flex-shrink: 0;
      margin-top: 12px;
      justify-content: flex-end;
    }
  }
</style>

<!-- 条码明细弹窗传送到 body，scoped 选择器无法命中，单独定义 -->
<style lang="scss">
  .barcode-detail-dialog {
    .cell-wrap {
      white-space: normal;
      word-break: break-word;
      line-height: 1.35;
    }

    .barcode-wrap {
      font-variant-numeric: tabular-nums;
      word-break: break-all;
    }
  }
</style>
