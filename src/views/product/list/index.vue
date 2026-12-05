<template>
  <div class="product-list">
    <!-- 导入对话框 -->
    <ImportDialog
      v-model:visible="importVisible"
      :mode="importMode"
      :filters="cleanSearch()"
      :filtered-count="total"
      @task-submitted="onTaskSubmitted"
    />

    <!-- 任务中心（导入 / 导出） -->
    <TaskCenterPanel ref="taskPanelRef" v-model:visible="taskPanelVisible" />

    <!-- 含税成本 / 唯品会底价导入 -->
    <PriceImportDialog v-model="priceImportVisible" @imported="onPriceImported" />

    <!-- 供应商字母索引筛选 -->
    <SupplierPickerDialog
      v-model:visible="supplierPickerVisible"
      :model-value="searchForm.supplier"
      :options="supplierOptions"
      @update:model-value="searchForm.supplier = $event"
    />

    <!-- 发布到爱库存对话框 -->
    <AikucunPublishDialog
      v-model:visible="publishVisible"
      :product-ids="publishIds"
      @published="onPublished"
    />

    <!-- 搜索栏 -->
    <ElCard class="search-card" shadow="never">
      <ElForm :model="searchForm" inline @submit.prevent>
        <ElFormItem :label="$t('page.productList.productName')">
          <ElInput
            v-model="searchForm.name"
            :placeholder="$t('page.productList.productNamePlaceholder')"
            clearable
            style="width: 160px"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.productList.osn')">
          <BatchSearchInput
            v-model="searchForm.osn"
            :title="$t('page.productList.osn')"
            :placeholder="$t('page.productList.batchPlaceholder')"
            @search="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.productList.msn')">
          <BatchSearchInput
            v-model="searchForm.msn"
            :title="$t('page.productList.msn')"
            :placeholder="$t('page.productList.batchPlaceholder')"
            @search="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.productList.category')">
          <ElSelect
            v-model="searchForm.category"
            multiple
            filterable
            clearable
            collapse-tags
            collapse-tags-tooltip
            :placeholder="$t('page.productList.allCategories')"
            style="width: 190px"
          >
            <ElOption v-for="item in categoryOptions" :key="item" :label="item" :value="item" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.productList.brand')">
          <ElSelect
            v-model="searchForm.brandSn"
            multiple
            filterable
            clearable
            collapse-tags
            collapse-tags-tooltip
            :placeholder="$t('page.productList.allBrands')"
            style="width: 190px"
          >
            <ElOption
              v-for="item in brandOptions"
              :key="item.brandSn"
              :label="item.brandName"
              :value="item.brandSn"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.productList.supplier')">
          <div class="supplier-filter-trigger" @click="openSupplierPicker">
            <ElInput
              :model-value="supplierFilterText"
              readonly
              :placeholder="$t('page.productList.allSuppliers')"
              style="width: 190px"
            />
          </div>
        </ElFormItem>
        <ElFormItem :label="$t('page.productList.supplierCode')">
          <BatchSearchInput
            v-model="searchForm.supplierCode"
            :title="$t('page.productList.supplierCode')"
            :placeholder="$t('page.productList.batchPlaceholder')"
            @search="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.productList.tags')">
          <ElSelect
            v-model="searchForm.tags"
            multiple
            filterable
            clearable
            collapse-tags
            collapse-tags-tooltip
            :placeholder="$t('page.productList.allTags')"
            style="width: 190px"
          >
            <ElOption v-for="item in tagOptions" :key="item" :label="item" :value="item" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.productList.vipStatus')">
          <ElSelect
            v-model="searchForm.status"
            :placeholder="$t('page.common.all')"
            clearable
            style="width: 110px"
          >
            <ElOption :label="$t('page.productList.published')" :value="1" />
            <ElOption :label="$t('page.productList.partiallyPublished')" :value="2" />
            <ElOption :label="$t('page.productList.unpublished')" :value="0" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.productList.aikucun')">
          <ElSelect
            v-model="searchForm.aikucunUploaded"
            :placeholder="$t('page.common.all')"
            clearable
            style="width: 110px"
          >
            <ElOption :label="$t('page.productList.uploaded')" :value="true" />
            <ElOption :label="$t('page.productList.notUploaded')" :value="false" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" @click="onSearch">{{ $t('page.common.search') }}</ElButton>
          <ElButton @click="onReset">{{ $t('page.common.reset') }}</ElButton>
        </ElFormItem>
      </ElForm>
    </ElCard>

    <!-- 表格 -->
    <ElCard shadow="never">
      <ArtTableHeader
        :loading="loading"
        layout="refresh,size,fullscreen,columns,settings"
        @refresh="onSearch"
      >
        <template #left>
          <div class="toolbar">
            <ElSpace>
              <ElTag
                v-if="selectedProducts.length"
                class="selection-count"
                type="primary"
                effect="plain"
              >
                {{ $t('page.productList.selectedCount', { count: selectedProducts.length }) }}
              </ElTag>
              <ElButton v-if="can('product:list:create')" type="primary" @click="openCreate">
                {{ $t('page.productList.addProduct') }}
              </ElButton>
              <ElDropdown
                v-if="can('product:list:import') || can('product:list:price-import')"
                placement="bottom-start"
                trigger="click"
                @command="onImportCommand"
              >
                <ElButton plain>
                  {{ $t('page.productList.importData') }}
                  <ElIcon><ArrowDown /></ElIcon>
                </ElButton>
                <template #dropdown>
                  <ElDropdownMenu>
                    <ElDropdownItem v-if="can('product:list:import')" command="excel">
                      {{ $t('page.productList.importExcel') }}
                    </ElDropdownItem>
                    <ElDropdownItem v-if="can('product:list:import')" command="size">
                      {{ $t('page.productList.importSize') }}
                    </ElDropdownItem>
                    <ElDropdownItem v-if="can('product:list:import')" command="supplier">
                      {{ $t('page.productList.importSupplier') }}
                    </ElDropdownItem>
                    <ElDropdownItem v-if="can('product:list:import')" command="zip">
                      {{ $t('page.productList.importZip') }}
                    </ElDropdownItem>
                    <ElDropdownItem v-if="can('product:list:price-import')" command="price">
                      {{ $t('page.productList.importPrice') }}
                    </ElDropdownItem>
                  </ElDropdownMenu>
                </template>
              </ElDropdown>
              <ElDropdown
                v-if="can('product:list:export')"
                placement="bottom-start"
                trigger="click"
                @command="(cmd) => onExportCommand('EXCEL', cmd)"
              >
                <ElButton plain :loading="submittingExport === 'EXCEL'">
                  {{ $t('page.productList.exportProducts') }}
                  <ElIcon><ArrowDown /></ElIcon>
                </ElButton>
                <template #dropdown>
                  <ElDropdownMenu>
                    <ElDropdownItem command="FILTER" :disabled="total === 0">
                      {{ $t('page.productList.exportByFilter', { count: total }) }}
                    </ElDropdownItem>
                    <ElDropdownItem command="SELECTED" :disabled="selectedProducts.length === 0">
                      {{
                        $t('page.productList.exportSelected', { count: selectedProducts.length })
                      }}
                    </ElDropdownItem>
                  </ElDropdownMenu>
                </template>
              </ElDropdown>
              <ElDropdown
                v-if="can('product:list:export')"
                placement="bottom-start"
                trigger="click"
                @command="(cmd) => onExportCommand('IMAGES', cmd)"
              >
                <ElButton plain :loading="submittingExport === 'IMAGES'">
                  {{ $t('page.productList.exportImages') }}
                  <ElIcon><ArrowDown /></ElIcon>
                </ElButton>
                <template #dropdown>
                  <ElDropdownMenu>
                    <ElDropdownItem command="FILTER" :disabled="total === 0">
                      {{ $t('page.productList.exportByFilter', { count: total }) }}
                    </ElDropdownItem>
                    <ElDropdownItem command="SELECTED" :disabled="selectedProducts.length === 0">
                      {{
                        $t('page.productList.exportSelected', { count: selectedProducts.length })
                      }}
                    </ElDropdownItem>
                  </ElDropdownMenu>
                </template>
              </ElDropdown>
              <ElButton
                v-if="can('product:list:edit')"
                plain
                :disabled="selectedProducts.length === 0"
                @click="openBatchReplenish"
              >
                {{ $t('page.productList.batchReplenish') }}
              </ElButton>
              <ElButton
                v-if="can('product:list:delete')"
                type="danger"
                plain
                :disabled="selectedProducts.length === 0"
                :loading="batchDeleting"
                @click="onBatchDelete"
              >
                {{ $t('page.common.batchDelete') }}
              </ElButton>
            </ElSpace>
            <ElBadge
              v-if="can('product:list:import') || can('product:list:export')"
              :value="activeTaskCount"
              :hidden="activeTaskCount === 0"
              :max="99"
            >
              <ElButton @click="openTaskCenter">{{ $t('page.productList.taskCenter') }}</ElButton>
            </ElBadge>
          </div>
        </template>
      </ArtTableHeader>

      <div ref="tableWrapRef">
        <ElTable
          v-loading="loading"
          :data="rows"
          border
          stripe
          :max-height="maxHeight"
          @selection-change="onSelectionChange"
        >
          <ElTableColumn type="selection" width="45" />
          <ElTableColumn :label="$t('page.productList.listImage')" width="100">
            <template #default="{ row }">
              <ProductThumb
                :thumb="row.listThumb || row.listImage"
                :src="row.listImage"
                :width="72"
                :placeholder="$t('page.productList.noImage')"
              />
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="product.name"
            :label="$t('page.productList.productName')"
            min-width="240"
          >
            <template #default="{ row }">
              <a
                class="product-name"
                :href="vipDetailUrl(row)"
                target="_blank"
                rel="noopener noreferrer"
              >
                {{ row.product.name }}
              </a>
              <div class="product-code">
                <span>{{ row.product.spuId || '-' }}</span>
                <ElTag
                  v-if="row.aikucunUploaded"
                  type="success"
                  size="small"
                  effect="plain"
                  class="aikucun-tag"
                >
                  {{ $t('page.productList.aikucunUploaded') }}
                </ElTag>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn prop="product.osn" :label="$t('page.productList.osn')" width="100" />
          <ElTableColumn :label="$t('page.productList.season')" width="80">
            <template #default="{ row }">
              {{ row.product?.seasons || '-' }}
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="product.category"
            :label="$t('page.productList.category')"
            width="110"
          />
          <ElTableColumn prop="product.brandName" :label="$t('page.productList.brand')" width="120">
            <template #default="{ row }">
              {{ row.product.brandName }}
              <ElTag size="small">{{ row.product.brandSn }}</ElTag>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="product.supplier"
            :label="$t('page.productList.supplier')"
            width="130"
            show-overflow-tooltip
          />
          <ElTableColumn
            prop="product.supplierCode"
            :label="$t('page.productList.supplierCode')"
            width="100"
            show-overflow-tooltip
          />
          <ElTableColumn :label="$t('page.productList.tags')" width="120">
            <template #default="{ row }">
              <ElTag size="small" v-for="tag in row.product.tags" :key="tag">
                {{ tag }}
              </ElTag>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.productList.marketPrice')" width="100">
            <template #default="{ row }">
              <ElPopover
                placement="top"
                :width="300"
                trigger="hover"
                popper-class="price-detail-popper"
                :disabled="!row.skuPrices?.length"
              >
                <template #reference>
                  <span
                    class="price-cell"
                    :class="{ 'is-empty': !hasSkuPrice(row, 'marketPrice') }"
                  >
                    {{ skuPriceText(row, 'marketPrice') }}
                  </span>
                </template>
                <div class="mini-table">
                  <div class="mini-table__head">
                    <span>{{ $t('page.productList.skuSpec') }}</span>
                    <span>{{ $t('page.productList.marketPrice') }}</span>
                  </div>
                  <div class="mini-table__body">
                    <div
                      v-for="p in row.skuPrices"
                      :key="p.id ?? p.barcode"
                      class="mini-table__row"
                    >
                      <span class="mini-table__spec">{{ skuPriceLabel(p) }}</span>
                      <strong>{{ money(p.marketPrice) }}</strong>
                    </div>
                  </div>
                </div>
              </ElPopover>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.productList.salePrice')" width="100">
            <template #default="{ row }">
              <ElPopover
                placement="top"
                :width="300"
                trigger="hover"
                popper-class="price-detail-popper"
                :disabled="!row.skuPrices?.length"
              >
                <template #reference>
                  <span
                    class="price-cell sale-price"
                    :class="{ 'is-empty': !hasSkuPrice(row, 'salePrice') }"
                  >
                    {{ skuPriceText(row, 'salePrice') }}
                  </span>
                </template>
                <div class="mini-table">
                  <div class="mini-table__head">
                    <span>{{ $t('page.productList.skuSpec') }}</span>
                    <span>{{ $t('page.productList.salePrice') }}</span>
                  </div>
                  <div class="mini-table__body">
                    <div
                      v-for="p in row.skuPrices"
                      :key="p.id ?? p.barcode"
                      class="mini-table__row"
                    >
                      <span class="mini-table__spec">{{ skuPriceLabel(p) }}</span>
                      <strong>{{ money(p.salePrice) }}</strong>
                    </div>
                  </div>
                </div>
              </ElPopover>
            </template>
          </ElTableColumn>
          <ElTableColumn
            v-if="canCostView"
            :label="$t('page.productList.costPrice')"
            width="100"
            align="left"
          >
            <template #default="{ row }">
              <ElPopover
                placement="top"
                :width="300"
                trigger="hover"
                popper-class="price-detail-popper"
                :disabled="!row.skuPrices?.length"
              >
                <template #reference>
                  <span class="price-cell" :class="{ 'is-empty': !hasSkuPrice(row, 'costPrice') }">
                    {{ skuPriceText(row, 'costPrice') }}
                  </span>
                </template>
                <div class="mini-table">
                  <div class="mini-table__head">
                    <span>{{ $t('page.productList.skuSpec') }}</span>
                    <span>{{ $t('page.productList.costPrice') }}</span>
                  </div>
                  <div class="mini-table__body">
                    <div
                      v-for="p in row.skuPrices"
                      :key="p.id ?? p.barcode"
                      class="mini-table__row"
                    >
                      <span class="mini-table__spec">{{ skuPriceLabel(p) }}</span>
                      <strong>{{ money(p.costPrice) }}</strong>
                    </div>
                  </div>
                </div>
              </ElPopover>
            </template>
          </ElTableColumn>
          <ElTableColumn
            v-if="canFloorView"
            :label="$t('page.productList.floorPrice')"
            width="100"
            align="left"
          >
            <template #default="{ row }">
              <ElPopover
                placement="top"
                :width="300"
                trigger="hover"
                popper-class="price-detail-popper"
                :disabled="!row.skuPrices?.length"
              >
                <template #reference>
                  <span class="price-cell" :class="{ 'is-empty': !hasSkuPrice(row, 'floorPrice') }">
                    {{ skuPriceText(row, 'floorPrice') }}
                  </span>
                </template>
                <div class="mini-table">
                  <div class="mini-table__head">
                    <span>{{ $t('page.productList.skuSpec') }}</span>
                    <span>{{ $t('page.productList.floorPrice') }}</span>
                  </div>
                  <div class="mini-table__body">
                    <div
                      v-for="p in row.skuPrices"
                      :key="p.id ?? p.barcode"
                      class="mini-table__row"
                    >
                      <span class="mini-table__spec">{{ skuPriceLabel(p) }}</span>
                      <strong>{{ money(p.floorPrice) }}</strong>
                    </div>
                  </div>
                </div>
              </ElPopover>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.productList.stockReplenish')" width="224">
            <template #default="{ row }">
              <div class="stock-combo">
                <div class="stock-combo__main">
                  <ElPopover
                    placement="top"
                    :width="500"
                    trigger="hover"
                    popper-class="stock-detail-popper"
                  >
                    <template #reference>
                      <span class="stock-cell stock-cell--hover">
                        {{ row.availableStock ?? 0 }}
                      </span>
                    </template>
                    <div class="stock-detail">
                      <div class="stock-detail__title">
                        {{ $t('page.productList.stockDetailTitle') }}
                      </div>
                      <div class="stock-detail__summary">
                        <div class="stock-detail__summary-item">
                          <span>{{ $t('page.productList.cloudStock') }}</span>
                          <strong>{{ stockSummary(row).cloud }}</strong>
                        </div>
                        <div class="stock-detail__summary-item">
                          <span>{{ $t('page.productList.boxMainStock') }}</span>
                          <strong>{{ stockSummary(row).main }}</strong>
                        </div>
                        <div class="stock-detail__summary-item">
                          <span>{{ $t('page.productList.boxPurchaseStock') }}</span>
                          <strong>{{ stockSummary(row).purchase }}</strong>
                        </div>
                        <div class="stock-detail__summary-item is-total">
                          <span>{{ $t('page.productList.stockTotal') }}</span>
                          <strong>{{ stockSummary(row).total }}</strong>
                        </div>
                      </div>
                      <div v-if="row.skuPrices?.length" class="stock-detail__table">
                        <div class="stock-detail__head">
                          <span>{{ $t('page.productList.skuSpec') }}</span>
                          <span>{{ $t('page.productList.barcode') }}</span>
                          <span>{{ $t('page.productList.cloudStock') }}</span>
                          <span>{{ $t('page.productList.boxMainStock') }}</span>
                          <span>{{ $t('page.productList.boxPurchaseStock') }}</span>
                          <span>{{ $t('page.productList.stockTotal') }}</span>
                        </div>
                        <div
                          v-for="s in row.skuPrices"
                          :key="s.id ?? s.barcode"
                          class="stock-detail__row"
                        >
                          <span class="stock-detail__spec">{{ skuPriceLabel(s) }}</span>
                          <span class="stock-detail__barcode">{{ s.barcode || '-' }}</span>
                          <strong>{{ s.cloudStock ?? 0 }}</strong>
                          <strong>{{ s.boxMainStock ?? 0 }}</strong>
                          <strong>{{ s.boxPurchaseStock ?? 0 }}</strong>
                          <strong>{{ s.stock ?? 0 }}</strong>
                        </div>
                      </div>
                      <div v-else class="stock-detail__empty">
                        {{ $t('page.productList.stockEmpty') }}
                      </div>
                    </div>
                  </ElPopover>

                  <!-- 补货状态：点击快速编辑 -->
                  <span
                    class="quick-edit-host"
                    :class="{ 'is-editing': isQuickEditing(row, 'replenishable') }"
                    :title="$t('page.productList.quickEditHint')"
                    @click="beginQuickEdit(row, 'replenishable', $event)"
                  >
                    <span
                      v-if="isQuickEditing(row, 'replenishable')"
                      class="quick-edit"
                      @click.stop
                      @keydown.enter.prevent="commitQuickEdit(row, 'replenishable')"
                      @keydown.esc.prevent="cancelQuickEdit"
                    >
                      <ElSwitch
                        v-model="quickDraft"
                        size="small"
                        @change="onQuickSwitchChange"
                      />
                    </span>
                    <ElTag
                      v-else
                      :type="replenishableOf(row) ? 'success' : 'danger'"
                      size="small"
                      effect="light"
                      disable-transitions
                      class="quick-tag"
                    >
                      {{
                        replenishableOf(row)
                          ? $t('page.productList.replenishableYes')
                          : $t('page.productList.replenishableNo')
                      }}
                    </ElTag>
                  </span>
                </div>

                <div class="stock-combo__meta">
                  <!-- 货期：点击快速编辑 -->
                  <span
                    class="quick-edit-host stock-combo__lead"
                    :class="{ 'is-editing': isQuickEditing(row, 'leadTimeDays') }"
                    :title="$t('page.productList.quickEditHint')"
                    @click="beginQuickEdit(row, 'leadTimeDays', $event)"
                  >
                    <span
                      v-if="isQuickEditing(row, 'leadTimeDays')"
                      class="quick-edit"
                      @click.stop
                      @keydown.enter.prevent="commitQuickEdit(row, 'leadTimeDays')"
                      @keydown.esc.prevent="cancelQuickEdit"
                    >
                      <ElInputNumber
                        v-model="quickDraft"
                        :min="0"
                        :max="365"
                        :precision="0"
                        size="small"
                        controls-position="right"
                        class="quick-edit__number"
                      />
                    </span>
                    <span v-else class="quick-text">
                      {{ $t('page.productList.leadTimeValue', { days: leadTimeOf(row) }) }}
                    </span>
                  </span>

                  <!-- 补货起订量：点击快速编辑 -->
                  <span
                    class="quick-edit-host stock-combo__moq"
                    :class="{ 'is-editing': isQuickEditing(row, 'replenishMoq') }"
                    :title="$t('page.productList.quickEditHint')"
                    @click="beginQuickEdit(row, 'replenishMoq', $event)"
                  >
                    <span
                      v-if="isQuickEditing(row, 'replenishMoq')"
                      class="quick-edit"
                      @click.stop
                      @keydown.enter.prevent="commitQuickEdit(row, 'replenishMoq')"
                      @keydown.esc.prevent="cancelQuickEdit"
                    >
                      <ElInputNumber
                        v-model="quickDraft"
                        :min="0"
                        :max="99999"
                        :precision="0"
                        size="small"
                        controls-position="right"
                        class="quick-edit__number"
                      />
                    </span>
                    <span v-else class="quick-text">
                      {{ $t('page.productList.moqValue', { qty: moqOf(row) }) }}
                    </span>
                  </span>

                  <ElTag v-if="isStockoutRisk(row)" type="danger" size="small" effect="light">
                    {{ $t('page.productList.stockoutWarning') }}
                  </ElTag>
                  <span v-else class="stock-combo__normal">
                    {{ $t('page.productList.stockNormal') }}
                  </span>
                </div>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.productList.sales7d')" width="100" align="right">
            <template #default="{ row }">
              <ElPopover
                placement="top"
                :width="260"
                trigger="hover"
                popper-class="sales-detail-popper"
                :disabled="!salesPlatforms(row, 'quantity7d').length"
              >
                <template #reference>
                  <span class="sales-qty" :class="{ 'is-zero': !row.sales?.quantity7d }">
                    {{ row.sales?.quantity7d ?? 0 }}
                  </span>
                </template>
                <div class="mini-table">
                  <div class="mini-table__head">
                    <span>{{ $t('page.productList.shopColumn') }}</span>
                    <span>{{ $t('page.productList.salesQty') }}</span>
                  </div>
                  <div class="mini-table__body">
                    <div
                      v-for="p in salesPlatforms(row, 'quantity7d')"
                      :key="`${p.platform}|${p.shopName || ''}`"
                      class="mini-table__row"
                    >
                      <span class="mini-table__shop-cell">
                        <span class="mini-table__shop">{{ p.shopName || p.platform }}</span>
                        <span v-if="p.shopName" class="mini-table__sub">{{ p.platform }}</span>
                      </span>
                      <strong>{{ p.quantity7d }}</strong>
                    </div>
                  </div>
                </div>
              </ElPopover>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.productList.sales30d')" width="100" align="right">
            <template #default="{ row }">
              <ElPopover
                placement="top"
                :width="260"
                trigger="hover"
                popper-class="sales-detail-popper"
                :disabled="!salesPlatforms(row, 'quantity30d').length"
              >
                <template #reference>
                  <span class="sales-qty" :class="{ 'is-zero': !row.sales?.quantity30d }">
                    {{ row.sales?.quantity30d ?? 0 }}
                  </span>
                </template>
                <div class="mini-table">
                  <div class="mini-table__head">
                    <span>{{ $t('page.productList.shopColumn') }}</span>
                    <span>{{ $t('page.productList.salesQty') }}</span>
                  </div>
                  <div class="mini-table__body">
                    <div
                      v-for="p in salesPlatforms(row, 'quantity30d')"
                      :key="`${p.platform}|${p.shopName || ''}`"
                      class="mini-table__row"
                    >
                      <span class="mini-table__shop-cell">
                        <span class="mini-table__shop">{{ p.shopName || p.platform }}</span>
                        <span v-if="p.shopName" class="mini-table__sub">{{ p.platform }}</span>
                      </span>
                      <strong>{{ p.quantity30d }}</strong>
                    </div>
                  </div>
                </div>
              </ElPopover>
            </template>
          </ElTableColumn>
          <!-- <ElTableColumn :label="$t('page.productList.vipShelfStatus')" width="130">
            <template #default="{ row }">
              <ElTag :type="skuStatusTag(row).type" effect="light">
                {{ skuStatusTag(row).label }}
              </ElTag>
            </template>
          </ElTableColumn> -->
          <ElTableColumn :label="$t('page.productList.createUpdateTime')" width="180">
            <template #default="{ row }">
              <div class="time-cell">
                <div class="time-line">
                  <span class="time-label">{{ $t('page.productList.createdShort') }}</span
                  >{{ formatDateTime(row.product.createTime) }}
                </div>
                <div class="time-line is-secondary">
                  <span class="time-label">{{ $t('page.productList.updatedShort') }}</span
                  >{{ formatDateTime(row.product.updateTime) }}
                </div>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.common.action')" width="150" fixed="right">
            <template #default="{ row }">
              <ElButton type="primary" link @click="openDetail(row)">
                {{ $t('page.common.detail') }}
              </ElButton>
              <ElButton v-if="can('product:list:edit')" type="primary" link @click="openEdit(row)">
                {{ $t('page.common.edit') }}
              </ElButton>
              <ElButton
                v-if="aikucunEnabled && can('product:list:publish')"
                type="success"
                link
                @click="openPublishRow(row)"
              >
                {{ $t('page.productList.uploadToAikucun') }}
              </ElButton>
              <ElButton v-if="can('product:list:delete')" type="danger" link @click="onDelete(row)">
                {{ $t('page.common.delete') }}
              </ElButton>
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

    <ElDialog
      v-model="batchReplenishVisible"
      :title="$t('page.productList.batchReplenishTitle')"
      width="420px"
      align-center
      destroy-on-close
    >
      <ElForm label-width="96px">
        <ElFormItem :label="$t('page.productList.replenishable')">
          <ElSelect v-model="batchReplenishForm.replenishable" class="w-full">
            <ElOption :label="$t('page.productList.keepUnchanged')" value="KEEP" />
            <ElOption :label="$t('page.productList.replenishableYes')" :value="true" />
            <ElOption :label="$t('page.productList.replenishableNo')" :value="false" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.productList.leadTimeDays')">
          <div style="display: flex; align-items: center; gap: 10px">
            <ElCheckbox v-model="batchReplenishForm.leadTimeEnabled">
              {{ $t('page.productList.modifyLeadTime') }}
            </ElCheckbox>
            <ElInputNumber
              v-model="batchReplenishForm.leadTimeDays"
              :min="0"
              :max="365"
              :precision="0"
              :disabled="!batchReplenishForm.leadTimeEnabled"
              controls-position="right"
            />
          </div>
        </ElFormItem>
        <ElFormItem :label="$t('page.productList.replenishMoq')">
          <div style="display: flex; align-items: center; gap: 10px">
            <ElCheckbox v-model="batchReplenishForm.moqEnabled">
              {{ $t('page.productList.modifyMoq') }}
            </ElCheckbox>
            <ElInputNumber
              v-model="batchReplenishForm.replenishMoq"
              :min="0"
              :max="99999"
              :precision="0"
              :disabled="!batchReplenishForm.moqEnabled"
              controls-position="right"
            />
          </div>
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="batchReplenishVisible = false">{{ $t('page.common.cancel') }}</ElButton>
        <ElButton type="primary" :loading="batchReplenishSaving" @click="submitBatchReplenish">
          {{ $t('page.common.confirm') }}
        </ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import {
    ElCard,
    ElForm,
    ElFormItem,
    ElInput,
    ElSelect,
    ElOption,
    ElButton,
    ElSpace,
    ElTable,
    ElTableColumn,
    ElImage,
    ElTag,
    ElPopover,
    ElPagination,
    ElBadge,
    ElDialog,
    ElCheckbox,
    ElInputNumber,
    ElSwitch,
    ElMessage,
    ElMessageBox
  } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import { nextTick, onBeforeUnmount, shallowRef } from 'vue'
  import {
    fetchProductList,
    fetchProductBrands,
    fetchProductCategories,
    fetchProductSuppliers,
    fetchProductTags,
    deleteProduct,
    batchDeleteProducts,
    batchPatchProducts,
    submitProductExportTask,
    type ProductBrand,
    type ProductSupplierOption,
    type ProductListVO,
    type ProductListParams,
    type ProductExportParams,
    type ProductExportType,
    type SkuPriceVO
  } from '@/api/product'
  import { fetchAikucunStatus } from '@/api/aikucun'
  import { useTableAutoHeight } from '@/hooks/core/useTableAutoHeight'
  import { usePageStaleStore, PAGE_STALE_KEYS } from '@/store/modules/page-stale'
  import { useUserStore } from '@/store/modules/user'
  import { resolveAssetUrl } from '@/utils/asset'
  import BatchSearchInput from '@/components/business/batch-search-input.vue'
  import ProductThumb from '@/components/business/product-thumb.vue'
  import ImportDialog from './modules/import-dialog.vue'
  import PriceImportDialog from './modules/price-import-dialog.vue'
  import SupplierPickerDialog from './modules/supplier-picker-dialog.vue'
  import TaskCenterPanel from './modules/task-center-panel.vue'
  import AikucunPublishDialog from './modules/aikucun-publish-dialog.vue'
  import { ArrowDown } from '@element-plus/icons-vue'

  import ArtTableHeader from '@/components/core/tables/art-table-header/index.vue'
  defineOptions({ name: 'ProductList' })

  const { t } = useI18n()

  const pageStaleStore = usePageStaleStore()
  const userStore = useUserStore()
  const can = (code: string) => userStore.info.permissions?.includes(code) === true
  /** 成本、底价各自独立权限（旧的「查看成本底价」继续兼容两边） */
  const canCostView = computed(
    () => can('product:list:cost-view') || can('product:list:price-view')
  )
  const canFloorView = computed(
    () => can('product:list:floor-view') || can('product:list:price-view')
  )
  const loading = ref(false)
  const rows = ref<ProductListVO[]>([])
  const total = ref(0)
  const pageNum = ref(1)
  const pageSize = ref(20)
  const tableWrapRef = ref<HTMLElement>()
  const { maxHeight, recompute: recomputeTable } = useTableAutoHeight(tableWrapRef)

  /** 默认打开上架货号的 MID，无 MID 时回退商品编码 */
  const vipDetailUrl = (row: ProductListVO) => {
    const mid = row.shelfProductCode || row.product.productCode
    return mid ? `https://detail.vip.com/detail-1234-${mid}.html` : undefined
  }

  /** 气泡内仅展示该时间窗口有销量的平台 */
  const salesPlatforms = (row: ProductListVO, field: 'quantity7d' | 'quantity30d') =>
    (row.sales?.platforms ?? []).filter((p) => p[field] > 0)

  /** 列表时间精确到分钟，去掉后端 ISO 的 T 分隔符 */
  const formatDateTime = (v?: string | null) => (v ? v.replace('T', ' ').slice(0, 16) : '-')

  /** 唯品会状态使用后端按款内 SKU 实际上下架聚合的结果，与状态筛选口径一致 */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- 仅在模板插槽中调用，ESLint 未识别
  const skuStatusTag = (
    row: ProductListVO
  ): { label: string; type: 'info' | 'warning' | 'success' } => {
    if (row.skuStatus === 1) return { label: t('page.productList.published'), type: 'success' }
    if (row.skuStatus === 2)
      return { label: t('page.productList.partiallyPublished'), type: 'warning' }
    return { label: t('page.productList.unpublished'), type: 'info' }
  }

  /** 金额展示：空值显示 -，两位小数 */
  const money = (v?: number | null) =>
    v === null || v === undefined ? '-' : `¥${Number(v).toFixed(2)}`

  type PriceField = 'marketPrice' | 'salePrice' | 'costPrice' | 'floorPrice'

  /** 款内已维护该价格字段的 SKU 值 */
  const priceValues = (row: ProductListVO, field: PriceField) =>
    (row.skuPrices ?? [])
      .map((p) => p[field])
      .filter((v): v is number => v !== null && v !== undefined)

  const hasSkuPrice = (row: ProductListVO, field: PriceField) => priceValues(row, field).length > 0

  /** SKU 气泡里的规格文案：颜色 / 尺码，缺失时回退条码 */
  const skuPriceLabel = (sku: SkuPriceVO) => {
    const spec = [sku.color, sku.size].filter((v) => (v ?? '').trim()).join(' / ')
    return spec || sku.barcode || '-'
  }

  /** 断货预警：无可售库存且近 7 天有销量 */
  const isStockoutRisk = (row: ProductListVO) =>
    (row.availableStock ?? 0) <= 0 && (row.sales?.quantity7d ?? 0) > 0

  /** 补货属性：兼容旧数据里缺字段的情况 */
  const replenishableOf = (row: ProductListVO) => row.product?.replenishable !== false
  const leadTimeOf = (row: ProductListVO) => row.product?.leadTimeDays ?? 10
  const moqOf = (row: ProductListVO) => row.product?.replenishMoq ?? 0

  /** 库存气泡：按云仓 / 箱主仓 / 箱进货仓汇总整款 */
  const stockSummary = (row: ProductListVO) => {
    const list = row.skuPrices ?? []
    return list.reduce(
      (acc, sku) => {
        acc.cloud += sku.cloudStock ?? 0
        acc.main += sku.boxMainStock ?? 0
        acc.purchase += sku.boxPurchaseStock ?? 0
        acc.total += sku.stock ?? 0
        return acc
      },
      { cloud: 0, main: 0, purchase: 0, total: 0 }
    )
  }

  /**
   * 款级汇总展示：全部 SKU 一致显示单值，不一致显示区间；
   * 仅部分 SKU 维护时追加「已维护数/SKU数」，明细看气泡。
   */
  const skuPriceText = (row: ProductListVO, field: PriceField) => {
    const values = priceValues(row, field)
    if (!values.length) return '-'
    const min = Math.min(...values)
    const max = Math.max(...values)
    const base = min === max ? money(min) : `${money(min)} ~ ${money(max)}`
    const total = (row.skuPrices ?? []).length
    return values.length < total ? `${base}（${values.length}/${total}）` : base
  }

  interface ProductSearchForm {
    name?: string
    osn: string[]
    msn: string[]
    category: string[]
    brandSn: string[]
    supplier: string[]
    supplierCode: string[]
    tags: string[]
    status?: number | '' | null
    aikucunUploaded?: boolean | '' | null
  }

  const createEmptySearch = (): ProductSearchForm => ({
    osn: [],
    msn: [],
    category: [],
    brandSn: [],
    supplier: [],
    supplierCode: [],
    tags: []
  })

  const searchForm = ref<ProductSearchForm>(createEmptySearch())
  const brandOptions = ref<ProductBrand[]>([])
  const categoryOptions = ref<string[]>([])
  const supplierOptions = ref<ProductSupplierOption[]>([])
  const supplierPickerVisible = ref(false)
  const tagOptions = ref<string[]>([])

  const supplierFilterText = computed(() => {
    const selected = searchForm.value.supplier
    if (!selected.length) return ''
    return selected.length <= 2
      ? selected.join('、')
      : `${selected.slice(0, 2).join('、')} 等 ${selected.length} 个`
  })

  const loadFilterOptions = async () => {
    const [brands, categories, suppliers, tags] = await Promise.allSettled([
      fetchProductBrands(),
      fetchProductCategories(),
      fetchProductSuppliers(),
      fetchProductTags()
    ])
    if (brands.status === 'fulfilled') brandOptions.value = brands.value || []
    if (categories.status === 'fulfilled') categoryOptions.value = categories.value || []
    if (suppliers.status === 'fulfilled') supplierOptions.value = suppliers.value || []
    if (tags.status === 'fulfilled') tagOptions.value = tags.value || []
  }

  /** 打开前刷新供应商，确保编辑/导入后的新供应商立即可选 */
  const openSupplierPicker = async () => {
    try {
      const data = await fetchProductSuppliers()
      supplierOptions.value = data || []
    } catch {
      // 保留上次选项，弹窗仍可展示已有供应商
    }
    supplierPickerVisible.value = true
  }

  const importVisible = ref(false)
  const importMode = ref<'excel' | 'size' | 'supplier' | 'zip'>('excel')
  const priceImportVisible = ref(false)

  const onPriceImported = () => {
    loadList()
    loadFilterOptions()
  }

  const taskPanelVisible = ref(false)
  const taskPanelRef = ref<InstanceType<typeof TaskCenterPanel>>()
  const activeTaskCount = computed(() => taskPanelRef.value?.activeCount ?? 0)

  // 爱库存发布
  const selectedProducts = ref<ProductListVO[]>([])
  const publishVisible = ref(false)
  const publishIds = ref<number[]>([])
  /** 总开关未拉取前先隐藏入口；状态接口异常时 fail-open 展示 */
  const aikucunEnabled = ref(false)

  // 导出 / 批量删除
  const submittingExport = ref<ProductExportType>()
  const batchDeleting = ref(false)

  // ===== 单元格快速编辑（补货状态 / 货期 / 起订量）：默认只读，点击才进入编辑 =====
  type QuickField = 'replenishable' | 'leadTimeDays' | 'replenishMoq'

  /** 当前处于编辑态的单元格：`商品ID:字段` */
  const quickEditingKey = ref('')
  const quickEditingRow = shallowRef<ProductListVO | null>(null)
  const quickEditingField = ref<QuickField | null>(null)
  const quickDraft = ref<boolean | number>(0)
  const quickSaving = ref(false)
  /** 进入编辑后的短暂保护，避免进入时那次点击被当成提交 */
  const quickReady = ref(false)
  let quickReadyTimer: ReturnType<typeof setTimeout> | null = null

  const quickKeyOf = (row: ProductListVO, field: QuickField) =>
    `${row.product?.id ?? row.product?.productCode ?? row.product?.osn ?? ''}:${field}`

  const isQuickEditing = (row: ProductListVO, field: QuickField) =>
    quickEditingKey.value === quickKeyOf(row, field)

  /** 单元格当前值 */
  const quickValueOf = (row: ProductListVO, field: QuickField) => {
    if (field === 'replenishable') return replenishableOf(row)
    if (field === 'leadTimeDays') return leadTimeOf(row)
    return moqOf(row)
  }

  const clearQuickTimers = () => {
    if (quickReadyTimer) {
      clearTimeout(quickReadyTimer)
      quickReadyTimer = null
    }
  }

  /** 点击编辑区以外才落库，避免点步进器 / 开关时被立刻提交 */
  const onQuickOutside = (e: MouseEvent) => {
    if (!quickEditingKey.value) return
    const target = e.target as Element | null
    if (target?.closest?.('.quick-edit-host.is-editing')) return
    const row = quickEditingRow.value
    const field = quickEditingField.value
    if (!row || !field) {
      finishQuickEdit()
      return
    }
    void commitQuickEdit(row, field)
  }

  const bindQuickOutside = () => {
    document.removeEventListener('mousedown', onQuickOutside, true)
    document.addEventListener('mousedown', onQuickOutside, true)
  }

  const finishQuickEdit = () => {
    clearQuickTimers()
    document.removeEventListener('mousedown', onQuickOutside, true)
    quickEditingKey.value = ''
    quickEditingRow.value = null
    quickEditingField.value = null
    quickReady.value = false
  }

  const beginQuickEdit = (row: ProductListVO, field: QuickField, ev?: MouseEvent) => {
    if (quickSaving.value) return
    if (isQuickEditing(row, field)) return
    // 只在本单元格内取焦点，避免全局查询把别处的输入框聚焦导致表格滚动
    const host = (ev?.currentTarget as HTMLElement | null) ?? null
    quickEditingRow.value = row
    quickEditingField.value = field
    quickDraft.value = quickValueOf(row, field)
    quickEditingKey.value = quickKeyOf(row, field)
    quickReady.value = false
    clearQuickTimers()
    quickReadyTimer = setTimeout(() => {
      quickReady.value = true
    }, 200)
    bindQuickOutside()
    // 开关本身可点击切换，不需要抢焦点
    if (field === 'replenishable') return
    nextTick(() => {
      const input = host?.querySelector<HTMLInputElement>('.quick-edit input')
      if (!input) return
      input.focus({ preventScroll: true })
      input.select?.()
    })
  }

  const cancelQuickEdit = () => {
    finishQuickEdit()
  }

  /** 开关只更新草稿，提交交给点击外部 / 回车，避免一碰就保存 */
  const onQuickSwitchChange = () => {
    if (!quickReady.value) return
  }

  const applyQuickValue = (row: ProductListVO, field: QuickField, value: boolean | number) => {
    if (!row.product) return
    ;(row.product as any)[field] = value
  }

  const commitQuickEdit = async (row: ProductListVO, field: QuickField) => {
    if (!isQuickEditing(row, field)) return
    const id = row.product?.id
    const raw = quickDraft.value
    finishQuickEdit()
    if (!id) return

    let value: boolean | number
    if (field === 'replenishable') {
      value = !!raw
    } else if (field === 'leadTimeDays') {
      const n = Number(raw)
      if (!Number.isFinite(n) || n < 0 || n > 365) {
        ElMessage.warning(t('page.productList.leadTimeRange'))
        return
      }
      value = Math.trunc(n)
    } else {
      const n = Number(raw)
      if (!Number.isFinite(n) || n < 0 || n > 99999) {
        ElMessage.warning(t('page.productList.moqRange'))
        return
      }
      value = Math.trunc(n)
    }

    const prev = quickValueOf(row, field)
    if (prev === value) return

    quickSaving.value = true
    applyQuickValue(row, field, value)
    try {
      await batchPatchProducts({ ids: [id], [field]: value } as any)
      ElMessage.success(t('page.productList.quickEditDone'))
    } catch (e: any) {
      applyQuickValue(row, field, prev)
      ElMessage.error(e?.message || t('page.productList.quickEditFailed'))
    } finally {
      quickSaving.value = false
    }
  }

  onBeforeUnmount(() => {
    clearQuickTimers()
    document.removeEventListener('mousedown', onQuickOutside, true)
  })

  // 批量设置补货属性（款维度）
  const batchReplenishVisible = ref(false)
  const batchReplenishSaving = ref(false)
  const batchReplenishForm = reactive<{
    replenishable: boolean | 'KEEP'
    leadTimeEnabled: boolean
    leadTimeDays: number
    moqEnabled: boolean
    replenishMoq: number
  }>({
    replenishable: 'KEEP',
    leadTimeEnabled: false,
    leadTimeDays: 10,
    moqEnabled: false,
    replenishMoq: 0
  })

  const openBatchReplenish = () => {
    if (!selectedProducts.value.length) return
    batchReplenishForm.replenishable = 'KEEP'
    batchReplenishForm.leadTimeEnabled = false
    batchReplenishForm.leadTimeDays = 10
    batchReplenishForm.moqEnabled = false
    batchReplenishForm.replenishMoq = 0
    batchReplenishVisible.value = true
  }

  const submitBatchReplenish = async () => {
    const ids = selectedProducts.value.map((row) => row.product.id!).filter(Boolean)
    if (!ids.length) return
    const payload: {
      ids: number[]
      replenishable?: boolean
      leadTimeDays?: number
      replenishMoq?: number
    } = { ids }
    if (batchReplenishForm.replenishable !== 'KEEP') {
      payload.replenishable = batchReplenishForm.replenishable
    }
    if (batchReplenishForm.leadTimeEnabled) {
      const days = Number(batchReplenishForm.leadTimeDays)
      if (!Number.isFinite(days) || days < 0 || days > 365) {
        ElMessage.warning(t('page.productList.leadTimeRange'))
        return
      }
      payload.leadTimeDays = Math.trunc(days)
    }
    if (batchReplenishForm.moqEnabled) {
      const moq = Number(batchReplenishForm.replenishMoq)
      if (!Number.isFinite(moq) || moq < 0 || moq > 99999) {
        ElMessage.warning(t('page.productList.moqRange'))
        return
      }
      payload.replenishMoq = Math.trunc(moq)
    }
    if (
      payload.replenishable === undefined &&
      payload.leadTimeDays === undefined &&
      payload.replenishMoq === undefined
    ) {
      ElMessage.warning(t('page.productList.nothingToUpdate'))
      return
    }
    batchReplenishSaving.value = true
    try {
      const count = await batchPatchProducts(payload)
      ElMessage.success(t('page.productList.batchReplenishDone', { count }))
      batchReplenishVisible.value = false
      await loadList()
    } catch (e: any) {
      ElMessage.error(e?.message || t('page.productList.batchReplenishFailed'))
    } finally {
      batchReplenishSaving.value = false
    }
  }

  type ExportScope = 'FILTER' | 'SELECTED'

  const loadAikucunStatus = async () => {
    try {
      const s = await fetchAikucunStatus()
      aikucunEnabled.value = !!s?.enabled
    } catch {
      aikucunEnabled.value = true
    }
  }

  const onSelectionChange = (rows: ProductListVO[]) => {
    selectedProducts.value = rows
  }

  const openPublish = (ids: number[]) => {
    if (!ids.length) {
      ElMessage.warning(t('page.productList.selectProductsToPublish'))
      return
    }
    publishIds.value = ids
    publishVisible.value = true
  }

  const openPublishRow = (row: ProductListVO) => {
    if (row.product.id === undefined) return
    openPublish([row.product.id])
  }

  const onPublished = () => {
    loadList()
  }

  const router = useRouter()

  const loadList = async () => {
    loading.value = true
    try {
      const params = {
        pageNum: pageNum.value,
        pageSize: pageSize.value,
        ...cleanSearch()
      }
      const res = await fetchProductList(params)
      rows.value = res.records || []
      total.value = res.total || 0
    } finally {
      loading.value = false
    }
  }

  const cleanSearch = (): ProductListParams => {
    const s = searchForm.value
    const out: ProductListParams = {}
    if (s.name?.trim()) out.name = s.name.trim()
    if (s.osn?.length) out.osn = s.osn
    if (s.msn?.length) out.msn = s.msn
    if (s.category?.length) out.category = s.category
    if (s.brandSn?.length) out.brandSn = s.brandSn
    if (s.supplier?.length) out.supplier = s.supplier
    if (s.supplierCode?.length) out.supplierCode = s.supplierCode
    if (s.tags?.length) out.tags = s.tags
    if (s.status !== undefined && s.status !== null && s.status !== '') out.status = s.status
    if (s.aikucunUploaded !== undefined && s.aikucunUploaded !== null && s.aikucunUploaded !== '') {
      out.aikucunUploaded = s.aikucunUploaded
    }
    return out
  }

  const buildExportParams = (scope: ExportScope): ProductExportParams => {
    if (scope === 'SELECTED') {
      return { ids: selectedProducts.value.map((r) => r.product.id!).filter(Boolean) }
    }
    return cleanSearch()
  }

  const onSubmitExport = async (exportType: ProductExportType, scope: ExportScope) => {
    if (scope === 'SELECTED' && selectedProducts.value.length === 0) {
      ElMessage.warning(t('page.productList.selectProductsToExport'))
      return
    }
    if (scope === 'FILTER' && total.value === 0) {
      ElMessage.warning(t('page.productList.noProductsInFilter'))
      return
    }
    submittingExport.value = exportType
    try {
      await submitProductExportTask({ exportType, ...buildExportParams(scope) })
      ElMessage.success(t('page.productList.exportSubmitted'))
      taskPanelRef.value?.openTaskCenter('export')
    } catch {
      // 拦截器已提示
    } finally {
      submittingExport.value = undefined
    }
  }

  const onExportCommand = (exportType: ProductExportType, command: string | number | object) => {
    onSubmitExport(exportType, command as ExportScope)
  }

  const openTaskCenter = () => {
    taskPanelRef.value?.openTaskCenter('import')
  }

  const onSearch = () => {
    pageNum.value = 1
    loadList()
  }

  const onReset = () => {
    searchForm.value = createEmptySearch()
    pageNum.value = 1
    nextTick(recomputeTable)
    loadList()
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

  const openDetail = (row: ProductListVO) => {
    if (row.product.id) router.push(`/product/detail/${row.product.id}`)
  }

  const openCreate = () => {
    router.push('/product/edit/new')
  }

  const openEdit = (row: ProductListVO) => {
    router.push(`/product/edit/${row.product.id}`)
  }

  const reloadAfterDelete = async () => {
    await loadList()
    if (pageNum.value > 1 && rows.value.length === 0) {
      pageNum.value -= 1
      await loadList()
    }
  }

  const onDelete = async (row: ProductListVO) => {
    try {
      await ElMessageBox.confirm(
        t('page.productList.deleteConfirm', { name: row.product.name }),
        t('page.productList.deleteProductTitle'),
        {
          type: 'warning',
          confirmButtonText: t('page.common.delete'),
          cancelButtonText: t('page.common.cancel')
        }
      )
    } catch {
      return
    }
    loading.value = true
    try {
      await deleteProduct(row.product.id!)
      ElMessage.success(t('page.productList.deleted'))
      await reloadAfterDelete()
    } catch (e: any) {
      ElMessage.error(e?.message || t('page.productList.deleteFailed'))
    } finally {
      loading.value = false
    }
  }

  const onBatchDelete = async () => {
    const ids = selectedProducts.value.map((r) => r.product.id!).filter(Boolean)
    if (!ids.length) {
      ElMessage.warning(t('page.productList.selectProductsToDelete'))
      return
    }
    try {
      await ElMessageBox.confirm(
        t('page.productList.batchDeleteConfirm', { count: ids.length }),
        t('page.productList.batchDeleteTitle'),
        {
          type: 'warning',
          confirmButtonText: t('page.common.delete'),
          cancelButtonText: t('page.common.cancel')
        }
      )
    } catch {
      return
    }
    batchDeleting.value = true
    try {
      const count = await batchDeleteProducts(ids)
      ElMessage.success(t('page.productList.batchDeleted', { count }))
      selectedProducts.value = []
      await reloadAfterDelete()
    } catch (e: any) {
      ElMessage.error(e?.message || t('page.productList.batchDeleteFailed'))
    } finally {
      batchDeleting.value = false
    }
  }

  const openImport = (mode: 'excel' | 'size' | 'supplier' | 'zip') => {
    importMode.value = mode
    importVisible.value = true
  }

  const onImportCommand = (command: string | number | object) => {
    if (command === 'price') {
      priceImportVisible.value = true
      return
    }
    if (command === 'excel' || command === 'size' || command === 'supplier' || command === 'zip') {
      openImport(command)
    }
  }

  const onTaskSubmitted = () => {
    taskPanelRef.value?.load()
  }

  onMounted(() => {
    pageStaleStore.clear(PAGE_STALE_KEYS.productList)
    loadList()
    loadFilterOptions()
    taskPanelRef.value?.load()
    loadAikucunStatus()
  })

  onActivated(() => {
    if (pageStaleStore.consume(PAGE_STALE_KEYS.productList)) loadList()
  })
</script>

<style scoped lang="scss" src="./index.scss"></style>
