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

    <!-- 导出商品 / 货盘表：勾选导出维度 -->
    <OfferingExportDialog
      v-model:visible="offeringVisible"
      :count="offeringCount"
      @confirm="onOfferingConfirm"
    />
    <OfferingExportDialog
      v-model:visible="excelVisible"
      export-type="EXCEL"
      :count="excelCount"
      @confirm="onExcelConfirm"
    />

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
      <ElForm :model="searchForm" inline class="search-form" @submit.prevent>
        <!-- 精简筛选：款号 / 货号 / 三级分类常驻 -->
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
        <ElFormItem :label="$t('page.productList.categoryLevel3')">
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
        <ElFormItem class="search-form__actions">
          <ElButton type="primary" @click="onSearch">{{ $t('page.common.search') }}</ElButton>
          <ElButton @click="onReset">{{ $t('page.common.reset') }}</ElButton>
          <ElButton link type="primary" class="filter-toggle" @click="toggleFilters">
            {{
              filtersExpanded
                ? $t('page.productList.collapseFilters')
                : $t('page.productList.expandFilters')
            }}
            <ElIcon class="filter-toggle__icon" :class="{ 'is-expanded': filtersExpanded }">
              <ArrowDown />
            </ElIcon>
          </ElButton>
        </ElFormItem>
        <div v-show="filtersExpanded" class="more-filters">
          <ElFormItem :label="$t('page.productList.productName')">
            <ElInput
              v-model="searchForm.name"
              :placeholder="$t('page.productList.productNamePlaceholder')"
              clearable
              style="width: 160px"
            />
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
          <ElFormItem :label="$t('page.productList.season')">
            <ElSelect
              v-model="searchForm.seasons"
              multiple
              filterable
              clearable
              collapse-tags
              collapse-tags-tooltip
              :placeholder="$t('page.productList.allSeasons')"
              style="width: 150px"
            >
              <ElOption v-for="item in seasonOptions" :key="item" :label="item" :value="item" />
            </ElSelect>
          </ElFormItem>
          <ElFormItem :label="$t('page.productList.platformStatusFilter')">
            <div class="platform-status-filter">
              <ElSelect
                v-model="searchForm.platform"
                :placeholder="$t('page.productList.selectPlatform')"
                clearable
                style="width: 110px"
                @change="onPlatformChange"
              >
                <ElOption :label="$t('page.productList.platformVip')" value="vip" />
                <ElOption :label="$t('page.productList.platformTmall')" value="tmall" />
                <ElOption :label="$t('page.productList.platformJd')" value="jd" />
                <ElOption
                  v-if="pddEnabled"
                  :label="$t('page.productList.platformPdd')"
                  value="pdd"
                />
                <ElOption :label="$t('page.productList.platformAikucun')" value="aikucun" />
              </ElSelect>
              <ElSelect
                v-model="searchForm.platformStatus"
                multiple
                collapse-tags
                collapse-tags-tooltip
                :placeholder="$t('page.productList.selectPlatformStatus')"
                :disabled="!searchForm.platform"
                clearable
                style="width: 150px"
              >
                <ElOption
                  v-for="opt in platformStatusOptions"
                  :key="String(opt.value)"
                  :label="opt.label"
                  :value="opt.value"
                />
              </ElSelect>
            </div>
          </ElFormItem>
          <ElFormItem :label="$t('page.productList.salesTierFilter')">
            <ElSelect
              v-model="searchForm.salesTier"
              multiple
              filterable
              clearable
              collapse-tags
              collapse-tags-tooltip
              :placeholder="$t('page.productList.allTiers')"
              style="width: 170px"
            >
              <ElOptionGroup :label="$t('page.productList.tierGroupLevel')">
                <ElOption :label="$t('page.productList.tier1')" value="1" />
                <ElOption :label="$t('page.productList.tier2')" value="2" />
                <ElOption :label="$t('page.productList.tier3')" value="3" />
                <ElOption :label="$t('page.productList.tier4')" value="4" />
                <ElOption :label="$t('page.productList.tier5')" value="5" />
                <ElOption :label="$t('page.productList.tier6')" value="6" />
                <ElOption :label="$t('page.productList.tierUncalculated')" value="0" />
              </ElOptionGroup>
              <ElOptionGroup :label="$t('page.productList.tierGroupTag')">
                <ElOption :label="$t('page.productList.tierOffSeason')" value="过季下架款" />
                <ElOption :label="$t('page.productList.tierOffSeasonHot')" value="非应季爆款" />
                <ElOption :label="$t('page.productList.tierInSeason')" value="应季款" />
              </ElOptionGroup>
            </ElSelect>
          </ElFormItem>
          <ElFormItem :label="$t('page.productList.exclusiveFilter')">
            <ElSelect
              v-model="searchForm.exclusivePlatform"
              multiple
              clearable
              collapse-tags
              collapse-tags-tooltip
              :placeholder="$t('page.productList.allLockPlatforms')"
              style="width: 150px"
            >
              <ElOption v-for="item in lockPlatforms" :key="item" :label="item" :value="item" />
              <ElOption :label="$t('page.productList.lockNone')" value="NONE" />
            </ElSelect>
          </ElFormItem>
          <ElFormItem :label="$t('page.productList.reservedFilter')">
            <ElSelect
              v-model="searchForm.reservedPlatform"
              multiple
              clearable
              collapse-tags
              collapse-tags-tooltip
              :placeholder="$t('page.productList.allLockPlatforms')"
              style="width: 150px"
            >
              <ElOption v-for="item in lockPlatforms" :key="item" :label="item" :value="item" />
              <ElOption :label="$t('page.productList.lockNone')" value="NONE" />
            </ElSelect>
          </ElFormItem>
          <ElFormItem :label="$t('page.productList.clearanceFilter')">
            <ElSelect
              v-model="searchForm.clearance"
              :placeholder="$t('page.common.all')"
              clearable
              style="width: 120px"
            >
              <ElOption :label="$t('page.productList.clearanceOnly')" :value="true" />
              <ElOption :label="$t('page.productList.clearanceExclude')" :value="false" />
            </ElSelect>
          </ElFormItem>
          <ElFormItem :label="$t('page.productList.replenishableFilter')">
            <ElSelect
              v-model="searchForm.replenishable"
              :placeholder="$t('page.common.all')"
              clearable
              style="width: 110px"
            >
              <ElOption :label="$t('page.productList.replenishableYes')" :value="true" />
              <ElOption :label="$t('page.productList.replenishableNo')" :value="false" />
            </ElSelect>
          </ElFormItem>
          <ElFormItem :label="$t('page.productList.leadTimeRange')">
            <div class="range-input">
              <ElInputNumber
                v-model="searchForm.leadTimeMin"
                :min="0"
                :max="365"
                :controls="false"
                :placeholder="$t('page.productList.rangeMin')"
                class="range-input__item"
              />
              <span class="range-input__sep">-</span>
              <ElInputNumber
                v-model="searchForm.leadTimeMax"
                :min="0"
                :max="365"
                :controls="false"
                :placeholder="$t('page.productList.rangeMax')"
                class="range-input__item"
              />
            </div>
          </ElFormItem>
          <ElFormItem :label="$t('page.productList.moqRange')">
            <div class="range-input">
              <ElInputNumber
                v-model="searchForm.moqMin"
                :min="0"
                :max="99999"
                :controls="false"
                :placeholder="$t('page.productList.rangeMin')"
                class="range-input__item"
              />
              <span class="range-input__sep">-</span>
              <ElInputNumber
                v-model="searchForm.moqMax"
                :min="0"
                :max="99999"
                :controls="false"
                :placeholder="$t('page.productList.rangeMax')"
                class="range-input__item"
              />
            </div>
          </ElFormItem>
          <ElFormItem :label="$t('page.productList.stockRange')">
            <div class="range-input">
              <ElInputNumber
                v-model="searchForm.stockMin"
                :min="0"
                :max="9999999"
                :controls="false"
                :placeholder="$t('page.productList.rangeMin')"
                class="range-input__item"
              />
              <span class="range-input__sep">-</span>
              <ElInputNumber
                v-model="searchForm.stockMax"
                :min="0"
                :max="9999999"
                :controls="false"
                :placeholder="$t('page.productList.rangeMax')"
                class="range-input__item"
              />
            </div>
          </ElFormItem>
        </div>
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
                size="small"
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
                v-if="
                  can('product:list:import') ||
                  can('product:list:price-import') ||
                  can('product:list:supplier-edit') ||
                  can('product:list:jd-import') ||
                  can('product:list:pdd-import')
                "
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
                    <ElDropdownItem v-if="can('product:list:supplier-edit')" command="supplier">
                      {{ $t('page.productList.importSupplier') }}
                    </ElDropdownItem>
                    <ElDropdownItem v-if="can('product:list:import')" command="zip">
                      {{ $t('page.productList.importZip') }}
                    </ElDropdownItem>
                    <ElDropdownItem v-if="can('product:list:import')" command="tmall">
                      {{ $t('page.productList.importTmall') }}
                    </ElDropdownItem>
                    <ElDropdownItem v-if="can('product:list:jd-import')" command="jd">
                      {{ $t('page.productList.importJd') }}
                    </ElDropdownItem>
                    <ElDropdownItem v-if="can('product:list:pdd-import')" command="pdd">
                      {{ $t('page.productList.importPdd') }}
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
                @command="onExcelCommand"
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
              <ElDropdown
                v-if="can('product:list:offering-export')"
                placement="bottom-start"
                trigger="click"
                @command="onOfferingCommand"
              >
                <ElButton plain :loading="submittingExport === 'OFFERING'">
                  {{ $t('page.productList.exportOffering') }}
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
                v-if="can('product:list:replenish-edit')"
                plain
                :disabled="selectedProducts.length === 0"
                @click="openBatchReplenish"
              >
                {{ $t('page.productList.batchReplenish') }}
              </ElButton>
              <ElButton
                v-if="can('product:list:edit')"
                plain
                :disabled="selectedProducts.length === 0"
                @click="openBatchLock"
              >
                {{ $t('page.productList.batchLock') }}
              </ElButton>
              <ElButton v-if="can('product:list:tier-calc')" plain @click="openSalesTierCalc">
                {{ $t('page.productList.calcSalesTier') }}
                <span v-if="salesTierLastCalcText" class="tier-last-calc">
                  {{ salesTierLastCalcText }}
                </span>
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
              v-if="
                can('product:list:import') ||
                can('product:list:supplier-edit') ||
                can('product:list:jd-import') ||
                can('product:list:pdd-import') ||
                can('product:list:export') ||
                can('product:list:offering-export')
              "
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
          :default-sort="defaultSort"
          :max-height="maxHeight"
          :row-key="rowKey"
          @selection-change="onSelectionChange"
          @sort-change="onSortChange"
        >
          <ElTableColumn type="selection" width="45" />
          <ElTableColumn :label="$t('page.productList.listImage')" width="90">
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
              <div class="product-code">
                <ElTag size="small" v-if="row.product.brandName" effect="plain" class="brand-tag">
                  {{ row.product.brandName }}
                </ElTag>
                <div class="product-title-row">
                  <span class="product-name">
                    {{ row.product.name }}
                    <ElDropdown
                      v-if="productLinks(row).length"
                      class="product-link-dropdown"
                      placement="bottom"
                      trigger="click"
                    >
                      <span
                        class="product-link"
                        :title="$t('page.productList.openExternal')"
                        :aria-label="$t('page.productList.openExternal')"
                        @click.stop
                      >
                        <Icon icon="ri:links-line" width="14" />
                      </span>
                      <template #dropdown>
                        <ElDropdownMenu>
                          <ElDropdownItem
                            v-for="link in productLinks(row)"
                            :key="link.url"
                            @click="openExternal(link.url)"
                          >
                            {{ link.label }}
                          </ElDropdownItem>
                        </ElDropdownMenu>
                      </template>
                    </ElDropdown>
                  </span>
                </div>
                <div class="product-meta-row">
                  <span class="product-spu">{{ row.product.spuId || '-' }}</span>
                </div>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn prop="product.osn" :label="$t('page.productList.osn')" width="105">
            <template #default="{ row }">
              <div class="osn-cell">
                <span>{{ row.product.osn || '-' }}</span>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.productList.msn')" width="110">
            <template #default="{ row }">
              <div class="color-cell">
                <span class="color-cell__msn">{{ row.msn || '-' }}</span>
                <ElTag v-if="row.color" size="small" effect="plain" class="color-cell__tag">{{
                  row.color
                }}</ElTag>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.productList.season')" width="90">
            <template #default="{ row }">
              {{ row.product?.seasons || '-' }}
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="product.category"
            :label="$t('page.productList.category')"
            width="110"
          />
          <ElTableColumn :label="$t('page.productList.platformStatus')" width="230">
            <template #default="{ row }">
              <div class="platform-status">
                <ElTag size="small" :type="skuStatusTag(row).type" effect="light">
                  <img class="platform-logo" :src="vipLogo" alt="" />
                  {{ $t('page.productList.platformVip') }}:{{ skuStatusTag(row).label }}
                </ElTag>
                <ElTag
                  size="small"
                  v-if="tmallStatusTag(row)"
                  :type="tmallStatusTag(row)!.type"
                  effect="light"
                >
                  <img class="platform-logo" :src="tmallLogo" alt="" />
                  {{ $t('page.productList.platformTmall') }}:{{ tmallStatusTag(row)!.label }}
                </ElTag>
                <ElTag
                  size="small"
                  v-if="jdStatusTag(row)"
                  :type="jdStatusTag(row)!.type"
                  effect="light"
                >
                  <img class="platform-logo" :src="jdLogo" alt="" />
                  {{ $t('page.productList.platformJd') }}:{{ jdStatusTag(row)!.label }}
                </ElTag>
                <ElTag
                  size="small"
                  v-if="pddEnabled && pddStatusTag(row)"
                  :type="pddStatusTag(row)!.type"
                  effect="light"
                >
                  <img class="platform-logo" :src="pddLogo" alt="" />
                  {{ $t('page.productList.platformPdd') }}:{{ pddStatusTag(row)!.label }}
                </ElTag>
                <ElTag size="small" :type="aikucunStatusTag(row).type" effect="light">
                  <img class="platform-logo" :src="aikucunLogo" alt="" />
                  {{ $t('page.productList.platformAikucun') }}:{{ aikucunStatusTag(row).label }}
                </ElTag>
              </div>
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
            width="90"
            show-overflow-tooltip
          />
          <ElTableColumn :label="$t('page.productList.tags')" width="210">
            <template #default="{ row }">
              <div class="lock-tags">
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
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="marketPrice"
            sortable="custom"
            :label="$t('page.productList.marketPrice')"
            width="90"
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
          <ElTableColumn
            prop="salePrice"
            sortable="custom"
            :label="$t('page.productList.salePrice')"
            width="90"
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
            prop="costPrice"
            sortable="custom"
            :label="$t('page.productList.costPrice')"
            width="90"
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
            prop="floorPrice"
            sortable="custom"
            :label="$t('page.productList.floorPrice')"
            width="90"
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
          <ElTableColumn
            prop="stock"
            sortable="custom"
            :label="$t('page.productList.stockReplenish')"
            width="200"
          >
            <template #default="{ row }">
              <div class="stock-combo">
                <div class="stock-combo__main">
                  <ElPopover
                    placement="top"
                    :width="560"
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
                        <div class="stock-detail__summary-item">
                          <span>{{ $t('page.productList.boxTmallStock') }}</span>
                          <strong>{{ stockSummary(row).tmall }}</strong>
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
                          <span>{{ $t('page.productList.boxTmallStock') }}</span>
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
                          <strong>{{ s.boxTmallStock ?? 0 }}</strong>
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
                    :class="{
                      'is-editing': isQuickEditing(row, 'replenishable'),
                      'is-readonly': !can('product:list:replenish-edit')
                    }"
                    :title="
                      can('product:list:replenish-edit') ? $t('page.productList.quickEditHint') : ''
                    "
                    @click="beginQuickEdit(row, 'replenishable', $event)"
                  >
                    <span
                      v-if="isQuickEditing(row, 'replenishable')"
                      class="quick-edit"
                      @click.stop
                      @keydown.enter.prevent="commitQuickEdit(row, 'replenishable')"
                      @keydown.esc.prevent="cancelQuickEdit"
                    >
                      <ElSwitch v-model="quickDraft" size="small" @change="onQuickSwitchChange" />
                    </span>
                    <ElTag
                      size="small"
                      v-else
                      :type="replenishableOf(row) ? 'success' : 'danger'"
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
                    :class="{
                      'is-editing': isQuickEditing(row, 'leadTimeDays'),
                      'is-readonly': !can('product:list:replenish-edit')
                    }"
                    :title="
                      can('product:list:replenish-edit') ? $t('page.productList.quickEditHint') : ''
                    "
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
                    :class="{
                      'is-editing': isQuickEditing(row, 'replenishMoq'),
                      'is-readonly': !can('product:list:replenish-edit')
                    }"
                    :title="
                      can('product:list:replenish-edit') ? $t('page.productList.quickEditHint') : ''
                    "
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

                  <ElTag size="small" v-if="isStockoutRisk(row)" type="danger" effect="light">
                    {{ $t('page.productList.stockoutWarning') }}
                  </ElTag>
                  <span v-else class="stock-combo__normal">
                    {{ $t('page.productList.stockNormal') }}
                  </span>
                </div>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="sales7d"
            sortable="custom"
            :label="$t('page.productList.sales7d')"
            width="90"
            align="right"
          >
            <template #default="{ row }">
              <ElPopover
                placement="top"
                :width="380"
                trigger="hover"
                popper-class="sales-detail-popper"
                :disabled="!salesPlatforms(row, 'quantity7d').length"
              >
                <template #reference>
                  <span class="sales-qty" :class="{ 'is-zero': !row.sales?.quantity7d }">
                    {{ row.sales?.quantity7d ?? 0 }}
                  </span>
                </template>
                <div class="sales-panel">
                  <SalesRingChart
                    :total="salesRingData(row, 'quantity7d').total"
                    :label="$t('page.productList.salesRingTotal')"
                    :segments="salesRingData(row, 'quantity7d').segments"
                  />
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
                </div>
              </ElPopover>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="sales30d"
            sortable="custom"
            :label="$t('page.productList.sales30d')"
            width="90"
            align="right"
          >
            <template #default="{ row }">
              <ElPopover
                placement="top"
                :width="380"
                trigger="hover"
                popper-class="sales-detail-popper"
                :disabled="!salesPlatforms(row, 'quantity30d').length"
              >
                <template #reference>
                  <span class="sales-qty" :class="{ 'is-zero': !row.sales?.quantity30d }">
                    {{ row.sales?.quantity30d ?? 0 }}
                  </span>
                </template>
                <div class="sales-panel">
                  <SalesRingChart
                    :total="salesRingData(row, 'quantity30d').total"
                    :label="$t('page.productList.salesRingTotal')"
                    :segments="salesRingData(row, 'quantity30d').segments"
                  />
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
                </div>
              </ElPopover>
            </template>
          </ElTableColumn>
          <!-- <ElTableColumn :label="$t('page.productList.vipShelfStatus')" width="130">
            <template #default="{ row }">
              <ElTag size="small" :type="skuStatusTag(row).type" effect="light">
                {{ skuStatusTag(row).label }}
              </ElTag>
            </template>
          </ElTableColumn> -->
          <ElTableColumn :label="$t('page.productList.createUpdateTime')" width="190">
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
          <ElTableColumn :label="$t('page.common.action')" width="220" fixed="right">
            <template #default="{ row }">
              <ElButton type="primary" link @click="openDetail(row)">
                {{ $t('page.common.detail') }}
              </ElButton>
              <ElButton v-if="can('product:list:edit')" type="primary" link @click="openEdit(row)">
                {{ $t('page.common.edit') }}
              </ElButton>
              <ElButton v-if="can('product:list:edit')" type="primary" link @click="openLock(row)">
                {{ $t('page.productList.lockSetEntry') }}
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

    <!-- 计算销售分层：先展示标准，确认后再计算 -->
    <ElDialog
      v-model="salesTierVisible"
      :title="$t('page.productList.calcSalesTierTitle')"
      width="760px"
      :close-on-click-modal="false"
    >
      <div class="tier-dialog">
        <ElAlert type="info" :closable="false" :title="$t('page.productList.calcSalesTierTip')" />
        <div class="tier-last-row">
          <span v-if="salesTierLastCalcAt">
            {{
              $t('page.productList.salesTierLastCalc', {
                time: formatDateTime(salesTierLastCalcAt),
                total: salesTierLastTotal
              })
            }}
          </span>
          <span v-else>{{ $t('page.productList.salesTierNeverCalc') }}</span>
        </div>
        <ElTable :data="salesTierStandards" border size="small" class="tier-standards">
          <ElTableColumn
            prop="name"
            :label="$t('page.productList.salesTierNameLabel')"
            width="150"
          />
          <ElTableColumn
            prop="level"
            :label="$t('page.productList.salesTierLevelLabel')"
            width="90"
          />
          <ElTableColumn prop="rule" :label="$t('page.productList.salesTierRuleLabel')" />
        </ElTable>
      </div>
      <template #footer>
        <ElButton :disabled="salesTierCalc" @click="salesTierVisible = false">
          {{ $t('page.common.cancel') }}
        </ElButton>
        <ElButton type="primary" :loading="salesTierCalc" @click="confirmSalesTierCalc">
          {{ $t('page.productList.salesTierConfirm') }}
        </ElButton>
      </template>
    </ElDialog>

    <!-- 独占款 / 保留款设置 -->
    <ElDialog
      v-model="lockVisible"
      :title="$t('page.productList.lockTitle')"
      width="490px"
      align-center
      destroy-on-close
    >
      <div v-loading="lockLoading" class="lock-body">
        <div class="lock-section">
          <div class="lock-section__title">{{ $t('page.productList.lockCurrent') }}</div>
          <div v-if="lockRow?.exclusive" class="lock-current__row">
            <ElTag size="small" type="danger" effect="dark">{{
              lockLabel(lockRow.exclusive)
            }}</ElTag>
            <span class="lock-current__meta">{{ lockRow.exclusive.creator }}</span>
          </div>
          <div
            v-for="item in lockRow?.reserved || []"
            :key="`mine-reserved-${item.creator}`"
            class="lock-current__row"
          >
            <ElTag size="small" type="warning" effect="plain">{{ lockLabel(item) }}</ElTag>
            <span class="lock-current__meta">{{ item.creator }}</span>
          </div>
          <div v-if="!lockRow?.exclusive && !(lockRow?.reserved || []).length" class="lock-empty">
            {{ $t('page.productList.lockEmpty') }}
          </div>
        </div>

        <ElForm label-width="72px" class="lock-form">
          <ElFormItem :label="$t('page.productList.batchLockAction')">
            <ElRadioGroup v-model="lockForm.action">
              <ElRadioButton value="set">
                {{ $t('page.productList.batchLockSet') }}
              </ElRadioButton>
              <ElRadioButton value="remove">
                {{ $t('page.productList.batchLockRemove') }}
              </ElRadioButton>
            </ElRadioGroup>
          </ElFormItem>
          <ElFormItem :label="$t('page.productList.lockKind')">
            <ElRadioGroup v-model="lockForm.kind">
              <ElRadioButton value="exclusive">
                {{ $t('page.productList.lockExclusive') }}
              </ElRadioButton>
              <ElRadioButton value="reserved">
                {{ $t('page.productList.lockReserved') }}
              </ElRadioButton>
            </ElRadioGroup>
          </ElFormItem>
          <ElFormItem v-if="lockForm.action === 'set'" :label="$t('page.productList.lockPlatform')">
            <ElSelect
              v-model="lockForm.platform"
              class="w-full"
              :disabled="!!lockLockedPlatform || !lockCanSet"
              :placeholder="$t('page.productList.lockPlatformPlaceholder')"
            >
              <ElOption v-for="p in lockPlatforms" :key="p" :label="p" :value="p" />
            </ElSelect>
          </ElFormItem>
          <ElAlert
            v-if="lockForm.action === 'set' && lockLockedPlatform"
            type="info"
            :closable="false"
            show-icon
            :title="$t('page.productList.lockPlatformGranted', { platform: lockLockedPlatform })"
          />
          <ElAlert
            v-if="lockForm.action === 'set' && !lockCanSet"
            type="warning"
            :closable="false"
            show-icon
            :title="$t('page.productList.lockNoPermission')"
          />
          <ElAlert
            v-if="lockForm.action === 'remove'"
            type="info"
            :closable="false"
            show-icon
            :title="
              lockRemovable
                ? $t('page.productList.lockRemoveTip')
                : $t('page.productList.lockRemoveNothing', {
                    kind:
                      lockForm.kind === 'exclusive'
                        ? $t('page.productList.lockExclusive')
                        : $t('page.productList.lockReserved')
                  })
            "
          />
        </ElForm>
      </div>
      <template #footer>
        <ElButton @click="lockVisible = false">{{ $t('page.common.cancel') }}</ElButton>
        <ElButton
          type="primary"
          :loading="lockSaving"
          :disabled="lockForm.action === 'set' ? !lockCanSet : !lockRemovable"
          @click="saveLock"
        >
          {{ $t('page.common.confirm') }}
        </ElButton>
      </template>
    </ElDialog>

    <!-- 批量设置独占 / 保留 -->
    <ElDialog
      v-model="batchLockVisible"
      :title="$t('page.productList.batchLockTitle')"
      width="460px"
      align-center
      destroy-on-close
    >
      <ElForm label-width="96px">
        <ElFormItem :label="$t('page.productList.batchLockAction')">
          <ElRadioGroup v-model="batchLockForm.action">
            <ElRadioButton value="set">{{ $t('page.productList.batchLockSet') }}</ElRadioButton>
            <ElRadioButton value="remove">
              {{ $t('page.productList.batchLockRemove') }}
            </ElRadioButton>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem :label="$t('page.productList.lockKind')">
          <ElRadioGroup v-model="batchLockForm.kind">
            <ElRadioButton value="exclusive">
              {{ $t('page.productList.lockExclusive') }}
            </ElRadioButton>
            <ElRadioButton value="reserved">
              {{ $t('page.productList.lockReserved') }}
            </ElRadioButton>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem
          v-if="batchLockForm.action === 'set'"
          :label="$t('page.productList.lockPlatform')"
        >
          <ElSelect
            v-model="batchLockForm.platform"
            class="w-full"
            :disabled="!!lockLockedPlatform || !lockCanSet"
            :placeholder="$t('page.productList.lockPlatformPlaceholder')"
          >
            <ElOption v-for="p in lockPlatforms" :key="p" :label="p" :value="p" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem>
          <span class="batch-lock__hint">
            {{ $t('page.productList.batchLockCount', { count: selectedProducts.length }) }}
          </span>
        </ElFormItem>
        <ElAlert
          v-if="batchLockForm.action === 'remove'"
          type="info"
          :closable="false"
          show-icon
          :title="$t('page.productList.batchLockRemoveTip')"
        />
        <ElAlert
          v-if="batchLockForm.action === 'set' && lockLockedPlatform"
          type="info"
          :closable="false"
          show-icon
          :title="$t('page.productList.lockPlatformGranted', { platform: lockLockedPlatform })"
        />
        <ElAlert
          v-if="batchLockForm.action === 'set' && !lockCanSet"
          type="warning"
          :closable="false"
          show-icon
          :title="$t('page.productList.lockNoPermission')"
        />
      </ElForm>
      <template #footer>
        <ElButton @click="batchLockVisible = false">{{ $t('page.common.cancel') }}</ElButton>
        <ElButton
          type="primary"
          :loading="batchLockSaving"
          :disabled="batchLockForm.action === 'set' && !lockCanSet"
          @click="submitBatchLock"
        >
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
    ElTag,
    ElPopover,
    ElPagination,
    ElBadge,
    ElDialog,
    ElIcon,
    ElCheckbox,
    ElInputNumber,
    ElSwitch,
    ElMessage,
    ElMessageBox,
    ElAlert,
    ElTooltip,
    ElRadioGroup,
    ElRadioButton
  } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import { nextTick, onBeforeUnmount, shallowRef } from 'vue'
  import {
    fetchProductList,
    fetchProductBrands,
    fetchProductCategories,
    fetchProductSuppliers,
    fetchProductTags,
    fetchProductSeasons,
    deleteProduct,
    batchDeleteProducts,
    batchPatchProducts,
    calcProductSalesTier,
    fetchProductSalesTierStatus,
    fetchProductLockPlatforms,
    setProductExclusive,
    cancelProductExclusive,
    setProductReserved,
    cancelProductReserved,
    batchSetProductLock,
    submitProductExportTask,
    SUPPLIER_UNSET,
    type ProductBrand,
    type ProductSupplierOption,
    type ProductListVO,
    type ProductListParams,
    type ProductLockTagVO,
    type ProductExportParams,
    type ProductExportType,
    type SkuPriceVO
  } from '@/api/product'
  import { fetchAikucunStatus } from '@/api/aikucun'
  import { fetchPddProductStatus } from '@/api/pdd'
  import { useTableAutoHeight } from '@/hooks/core/useTableAutoHeight'
  import { usePageStaleStore, PAGE_STALE_KEYS } from '@/store/modules/page-stale'
  import { useUserStore } from '@/store/modules/user'
  import BatchSearchInput from '@/components/business/batch-search-input.vue'
  import ProductThumb from '@/components/business/product-thumb.vue'
  import ImportDialog from './modules/import-dialog.vue'
  import PriceImportDialog from './modules/price-import-dialog.vue'
  import SupplierPickerDialog from '@/components/business/supplier-picker-dialog.vue'
  import TaskCenterPanel from './modules/task-center-panel.vue'
  import AikucunPublishDialog from './modules/aikucun-publish-dialog.vue'
  import OfferingExportDialog from './modules/offering-export-dialog.vue'
  import { ArrowDown, CircleClose } from '@element-plus/icons-vue'
  import { Icon } from '@iconify/vue'
  import vipLogo from '@/assets/images/platform/vipshop.png'
  import tmallLogo from '@/assets/images/platform/tmall.png'
  import jdLogo from '@/assets/images/platform/jd.png'
  import pddLogo from '@/assets/images/platform/pdd.png'
  import aikucunLogo from '@/assets/images/platform/aikucun.png'

  import ArtTableHeader from '@/components/core/tables/art-table-header/index.vue'
  import SalesRingChart from './modules/sales-ring-chart.vue'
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

  /** 商品外链下拉：唯品会详情 + 天猫详情 + 京东详情 + 拼多多详情 */
  const productLinks = (row: ProductListVO): { label: string; url: string }[] => {
    const links: { label: string; url: string }[] = []
    const vip = vipDetailUrl(row)
    if (vip) links.push({ label: t('page.productList.openInVip'), url: vip })
    const tmall = row.tmallItemUrl
    if (tmall) links.push({ label: t('page.productList.openInTmall'), url: tmall })
    if (row.jdFirstSkuId)
      links.push({
        label: t('page.productList.openInJd'),
        url: `https://item.jd.com/${row.jdFirstSkuId}.html`
      })
    if (row.pddGoodsId)
      links.push({
        label: t('page.productList.openInPdd'),
        url: `https://mobile.yangkeduo.com/goods.html?goods_id=${row.pddGoodsId}`
      })
    return links
  }

  /** 新窗口打开外部链接 */
  const openExternal = (url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  /** 气泡内仅展示该时间窗口有销量的平台 */
  const salesPlatforms = (row: ProductListVO, field: 'quantity7d' | 'quantity30d') =>
    (row.sales?.platforms ?? []).filter((p) => p[field] > 0)

  /** 列表时间精确到分钟，去掉后端 ISO 的 T 分隔符 */
  const formatDateTime = (v?: string | null) => (v ? v.replace('T', ' ').slice(0, 16) : '-')

  /** 唯品会状态使用后端按款内 SKU 实际上下架聚合的结果，与状态筛选口径一致 */
  const skuStatusTag = (
    row: ProductListVO
  ): { label: string; type: 'info' | 'warning' | 'success' } => {
    if (row.skuStatus === 1) return { label: t('page.productList.published'), type: 'success' }
    if (row.skuStatus === 2)
      return { label: t('page.productList.partiallyPublished'), type: 'warning' }
    return { label: t('page.productList.unpublished'), type: 'info' }
  }

  /** 天猫出售状态标签：出售 / 仓库；未匹配到天猫商品时返回 null（不展示） */
  const tmallStatusTag = (
    row: ProductListVO
  ): { label: string; type: 'success' | 'info' } | null => {
    if (!row.tmallStatus) return null
    if (row.tmallStatus === '出售')
      return { label: t('page.productList.tmallOnSale'), type: 'success' }
    return { label: t('page.productList.tmallWarehouse'), type: 'info' }
  }

  /** 京东商品状态标签：上架 / 部分上架 / 下架；未匹配到京东商品时返回 null（不展示） */
  const jdStatusTag = (
    row: ProductListVO
  ): { label: string; type: 'success' | 'info' | 'warning' } | null => {
    if (!row.jdStatus) return null
    if (row.jdStatus === '上架') return { label: t('page.productList.jdOnShelf'), type: 'success' }
    if (row.jdStatus === '部分上架')
      return { label: t('page.productList.partiallyPublished'), type: 'warning' }
    return { label: t('page.productList.jdOffShelf'), type: 'info' }
  }

  /** 拼多多商品状态标签：上架 / 部分上架 / 下架；未匹配到拼多多商品时返回 null（不展示） */
  const pddStatusTag = (
    row: ProductListVO
  ): { label: string; type: 'success' | 'info' | 'warning' } | null => {
    if (!row.pddStatus) return null
    if (row.pddStatus === '上架')
      return { label: t('page.productList.pddOnShelf'), type: 'success' }
    if (row.pddStatus === '部分上架')
      return { label: t('page.productList.partiallyPublished'), type: 'warning' }
    return { label: t('page.productList.pddOffShelf'), type: 'info' }
  }

  /** 爱库存状态标签：未上传 / 在线 / 离线（已上传但未上架） */
  const aikucunStatusTag = (
    row: ProductListVO
  ): { label: string; type: 'success' | 'info' | 'warning' } => {
    if (!row.aikucunUploaded)
      return { label: t('page.productList.aikucunNotUploaded'), type: 'info' }
    if (row.aikucunOnline) return { label: t('page.productList.aikucunOnline'), type: 'success' }
    return { label: t('page.productList.aikucunOffline'), type: 'warning' }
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
  const replenishableOf = (row: ProductListVO) =>
    (row.replenishable ?? row.product?.replenishable) !== false
  const leadTimeOf = (row: ProductListVO) => row.product?.leadTimeDays ?? 10
  const moqOf = (row: ProductListVO) => row.product?.replenishMoq ?? 0

  /** 库存气泡：按云仓 / 箱主仓 / 箱进货仓 / 箱天猫仓汇总整款 */
  const stockSummary = (row: ProductListVO) => {
    const list = row.skuPrices ?? []
    return list.reduce(
      (acc, sku) => {
        acc.cloud += sku.cloudStock ?? 0
        acc.main += sku.boxMainStock ?? 0
        acc.purchase += sku.boxPurchaseStock ?? 0
        acc.tmall += sku.boxTmallStock ?? 0
        acc.total += sku.stock ?? 0
        return acc
      },
      { cloud: 0, main: 0, purchase: 0, tmall: 0, total: 0 }
    )
  }

  /** 悬浮气泡圆环图：按「平台 + 店铺」汇总窗口内销量，平台用代表色，同平台多店铺用深浅区分 */
  const PLATFORM_RING_COLORS: Record<string, string> = {
    唯品会: '#F10180',
    爱库存: '#7C3AED',
    淘宝天猫: '#FF7A00',
    天猫: '#FF7A00',
    淘宝: '#FF7A00',
    拼多多: '#E5484D',
    京东商城: '#9F1239',
    京东: '#9F1239',
    小红书: '#06B6D4',
    // 头条放心购即抖店，使用抖店蓝，避免与唯品会 / 拼多多等红系混在一起
    头条放心购: '#2F6BFF',
    抖音: '#2F6BFF',
    快手: '#EAB308',
    视频号: '#10B981',
    线下店铺: '#6B7280',
    其他平台: '#A1A5AB',
    未知平台: '#A1A5AB'
  }

  const SALES_RING_COLORS = [
    '#3B82F6',
    '#10B981',
    '#F59E0B',
    '#8B5CF6',
    '#EF4444',
    '#06B6D4',
    '#F97316',
    '#84CC16',
    '#EC4899',
    '#14B8A6'
  ]

  /** 同平台内店铺按序号在原色上提亮/加深，避免同平台店铺看不出区别 */
  const SHOP_COLOR_STEPS = [0, 0.32, -0.24, 0.55, -0.4, 0.75, -0.55, 0.16]

  const blendHex = (hex: string, ratio: number): string => {
    const value = Number.parseInt(hex.slice(1), 16)
    const target = ratio >= 0 ? 255 : 0
    const weight = Math.abs(ratio)
    const channel = (shift: number) => {
      const base = (value >> shift) & 0xff
      return Math.round(base + (target - base) * weight)
    }
    return `#${((channel(16) << 16) | (channel(8) << 8) | channel(0))
      .toString(16)
      .padStart(6, '0')}`
  }

  const platformRingColor = (platform: string): string => {
    const mapped = PLATFORM_RING_COLORS[platform]
    if (mapped) return mapped
    let hash = 0
    for (const ch of platform) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
    return SALES_RING_COLORS[hash % SALES_RING_COLORS.length]
  }

  const ringKey = (platform: string, shopName: string) => `${platform}::${shopName}`

  /** 同一款内同平台店铺按名称排序后分配颜色，7 天 / 30 天两个气泡颜色保持一致 */
  const shopRingColors = (row: ProductListVO): Map<string, string> => {
    const shopsByPlatform = new Map<string, string[]>()
    ;(row.sales?.platforms ?? []).forEach((p) => {
      const shop = (p.shopName ?? '').trim()
      if (!shop) return
      const list = shopsByPlatform.get(p.platform) ?? []
      if (!list.includes(shop)) list.push(shop)
      shopsByPlatform.set(p.platform, list)
    })
    const colors = new Map<string, string>()
    shopsByPlatform.forEach((shops, platform) => {
      const base = platformRingColor(platform)
      shops
        .sort((a, b) => a.localeCompare(b, 'zh-CN'))
        .forEach((shop, index) => {
          const ratio = SHOP_COLOR_STEPS[index % SHOP_COLOR_STEPS.length]
          colors.set(ringKey(platform, shop), ratio === 0 ? base : blendHex(base, ratio))
        })
    })
    return colors
  }

  const salesRingData = (row: ProductListVO, field: 'quantity7d' | 'quantity30d') => {
    const totals = new Map<string, { platform: string; shopName: string; qty: number }>()
    salesPlatforms(row, field).forEach((p) => {
      const platform = p.platform || '未知平台'
      const shopName = (p.shopName ?? '').trim()
      const key = ringKey(platform, shopName)
      const current = totals.get(key)
      const qty = p[field] ?? 0
      if (current) {
        current.qty += qty
      } else {
        totals.set(key, { platform, shopName, qty })
      }
    })
    const shopColors = shopRingColors(row)
    const entries = [...totals.values()].sort((a, b) => b.qty - a.qty)
    const total = entries.reduce((sum, entry) => sum + entry.qty, 0)
    let start = 0
    const segments = entries.map((entry) => {
      const percent = total > 0 ? (entry.qty / total) * 100 : 0
      const key = ringKey(entry.platform, entry.shopName)
      const segment = {
        key,
        label: entry.shopName || entry.platform,
        qty: entry.qty,
        percent,
        start,
        color: shopColors.get(key) ?? platformRingColor(entry.platform)
      }
      start += percent
      return segment
    })
    return { total, segments }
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

  type PlatformFilter = 'vip' | 'tmall' | 'jd' | 'pdd' | 'aikucun'

  interface ProductSearchForm {
    name?: string
    osn: string[]
    msn: string[]
    category: string[]
    brandSn: string[]
    supplier: string[]
    supplierCode: string[]
    tags: string[]
    /** 季节（多选，按款号推导，如 2026冬） */
    seasons: string[]
    /** 平台状态筛选：先选择平台 */
    platform?: PlatformFilter | null
    /** 平台状态筛选：再选择该平台对应状态（支持多选） */
    platformStatus: (string | number)[]
    salesTier: string[]
    exclusivePlatform: string[]
    reservedPlatform: string[]
    clearance?: boolean | '' | null
    replenishable?: boolean | '' | null
    leadTimeMin?: number | null
    leadTimeMax?: number | null
    moqMin?: number | null
    moqMax?: number | null
    stockMin?: number | null
    stockMax?: number | null
  }

  const createEmptySearch = (): ProductSearchForm => ({
    osn: [],
    msn: [],
    category: [],
    brandSn: [],
    supplier: [],
    supplierCode: [],
    tags: [],
    seasons: [],
    platform: null,
    platformStatus: [],
    salesTier: [],
    exclusivePlatform: [],
    reservedPlatform: [],
    replenishable: null,
    leadTimeMin: null,
    leadTimeMax: null,
    moqMin: null,
    moqMax: null,
    stockMin: null,
    stockMax: null
  })

  const searchForm = ref<ProductSearchForm>(createEmptySearch())

  /** 平台对应状态选项 */
  const platformStatusOptions = computed<{ label: string; value: string | number }[]>(() => {
    switch (searchForm.value.platform) {
      case 'vip':
        return [
          { label: t('page.productList.published'), value: 1 },
          { label: t('page.productList.partiallyPublished'), value: 2 },
          { label: t('page.productList.unpublished'), value: 0 }
        ]
      case 'tmall':
        return [
          { label: t('page.productList.tmallOnSale'), value: '出售' },
          { label: t('page.productList.tmallWarehouse'), value: '仓库' }
        ]
      case 'jd':
        return [
          { label: t('page.productList.jdOnShelf'), value: '上架' },
          { label: t('page.productList.partiallyPublished'), value: '部分上架' },
          { label: t('page.productList.jdOffShelf'), value: '下架' }
        ]
      case 'pdd':
        return [
          { label: t('page.productList.pddOnShelf'), value: '上架' },
          { label: t('page.productList.partiallyPublished'), value: '部分上架' },
          { label: t('page.productList.pddOffShelf'), value: '下架' }
        ]
      case 'aikucun':
        return [
          { label: t('page.productList.aikucunOnline'), value: 'ONLINE' },
          { label: t('page.productList.aikucunOffline'), value: 'OFFLINE' },
          { label: t('page.productList.aikucunNotUploaded'), value: 'NOT_UPLOADED' }
        ]
      default:
        return []
    }
  })

  /** 切换平台时重置已选状态 */
  const onPlatformChange = () => {
    searchForm.value.platformStatus = []
  }
  /** 更多筛选项默认收起，仅保留款号/货号/三级分类常驻 */
  const filtersExpanded = ref(false)
  const toggleFilters = () => {
    filtersExpanded.value = !filtersExpanded.value
    // 展开/收起会改变表格上方内容高度，重新计算表格可用高度
    nextTick(recomputeTable)
  }
  const brandOptions = ref<ProductBrand[]>([])
  const categoryOptions = ref<string[]>([])
  const supplierOptions = ref<ProductSupplierOption[]>([])
  const supplierPickerVisible = ref(false)
  const tagOptions = ref<string[]>([])
  const seasonOptions = ref<string[]>([])
  /** 排序状态持久化：刷新后仍按上次选择的字段与方向展示 */
  const SORT_STORAGE_KEY = 'mpt.productList.sort'

  const readStoredSort = (): { field: string; order: 'asc' | 'desc' } | null => {
    try {
      const raw = localStorage.getItem(SORT_STORAGE_KEY)
      if (!raw) return null
      const parsed = JSON.parse(raw)
      if (
        typeof parsed?.field === 'string' &&
        (parsed.order === 'asc' || parsed.order === 'desc')
      ) {
        return { field: parsed.field, order: parsed.order }
      }
    } catch {
      // 本地数据损坏时回到默认排序
    }
    return null
  }

  const sortState = ref(readStoredSort())

  const defaultSort = computed(() =>
    sortState.value
      ? {
          prop: sortState.value.field,
          order: sortState.value.order === 'asc' ? ('ascending' as const) : ('descending' as const)
        }
      : undefined
  )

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
    const [brands, categories, suppliers, tags, seasons, platforms] = await Promise.allSettled([
      fetchProductBrands(),
      fetchProductCategories(),
      fetchProductSuppliers(),
      fetchProductTags(),
      fetchProductSeasons(),
      fetchProductLockPlatforms()
    ])
    if (brands.status === 'fulfilled') brandOptions.value = brands.value || []
    if (categories.status === 'fulfilled') categoryOptions.value = categories.value || []
    if (suppliers.status === 'fulfilled') supplierOptions.value = suppliers.value || []
    if (tags.status === 'fulfilled') tagOptions.value = tags.value || []
    if (seasons.status === 'fulfilled') seasonOptions.value = seasons.value || []
    if (platforms.status === 'fulfilled') {
      const list = platforms.value?.platforms || []
      if (list.length) lockPlatforms.value = list
    }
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

  /** 仅清空供应商筛选，不立即查询（查询由「查询」按钮触发） */
  const clearSupplierFilter = () => {
    searchForm.value.supplier = []
  }

  const importVisible = ref(false)
  const importMode = ref<'excel' | 'size' | 'supplier' | 'zip' | 'tmall' | 'jd' | 'pdd'>('excel')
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
  /** 拼多多已授权或已有导入数据后展示状态列与筛选；接口异常时隐藏 */
  const pddEnabled = ref(false)

  // 导出 / 批量删除
  const submittingExport = ref<ProductExportType>()
  const batchDeleting = ref(false)

  // 导出货盘表（先弹窗勾选维度再提交）
  const offeringVisible = ref(false)
  const offeringScope = ref<'FILTER' | 'SELECTED'>('FILTER')
  const offeringCount = computed(() =>
    offeringScope.value === 'SELECTED' ? selectedProducts.value.length : total.value
  )
  // 导出商品（Excel，先弹窗勾选维度再提交）
  const excelVisible = ref(false)
  const excelScope = ref<'FILTER' | 'SELECTED'>('FILTER')
  const excelCount = computed(() =>
    excelScope.value === 'SELECTED' ? selectedProducts.value.length : total.value
  )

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
    if (!can('product:list:replenish-edit')) return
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
    // 是否可补展示取 SKU 聚合值（后端批量修改已同步全部 SKU）
    if (field === 'replenishable') row.replenishable = !!value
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

  /** 销售分层：先弹窗展示标准，用户确认后才全量计算并落库 */
  const salesTierVisible = ref(false)
  const salesTierCalc = ref(false)
  const salesTierStandards = computed(() => [
    { name: t('page.productList.tier1'), level: '1', rule: t('page.productList.tierRule1') },
    { name: t('page.productList.tier2'), level: '2', rule: t('page.productList.tierRule2') },
    { name: t('page.productList.tier3'), level: '3', rule: t('page.productList.tierRule3') },
    { name: t('page.productList.tier4'), level: '4', rule: t('page.productList.tierRule4') },
    { name: t('page.productList.tier5'), level: '5', rule: t('page.productList.tierRule5') },
    { name: t('page.productList.tier6'), level: '6', rule: t('page.productList.tierRule6') },
    {
      name: t('page.productList.tierOffSeason'),
      level: '-',
      rule: t('page.productList.tierRuleOffSeason')
    },
    {
      name: t('page.productList.tierOffSeasonHot'),
      level: '-',
      rule: t('page.productList.tierRuleOffSeasonHot')
    },
    {
      name: t('page.productList.tierInSeason'),
      level: '-',
      rule: t('page.productList.tierRuleInSeason')
    }
  ])

  const tierLabel = (tier: number) => {
    const key = `page.productList.tier${tier}`
    const text = t(key)
    return text === key ? '' : text
  }

  /** 等级配色：爆款危险 / 畅销成功 / 平销·动销警告 / 滞销普通（灰） */
  const tierTagType = (tier: number): TagTone => {
    if (tier === 1) return 'danger'
    if (tier === 2) return 'success'
    if (tier === 3) return 'warning'
    if (tier === 4) return 'warning'
    if (tier === 6) return 'primary'
    return 'info'
  }

  /** 附加分层配色：应季款主要 / 非应季爆款、过季下架款普通（灰） */
  const tierExtraTagType = (tag: string): TagTone => {
    if (tag === '应季款') return 'primary'
    return 'info'
  }

  /** 附加分层（后端固定中文）→ 文案 key */
  const TIER_TAG_KEYS: Record<string, string> = {
    过季下架款: 'tierOffSeason',
    非应季爆款: 'tierOffSeasonHot',
    应季款: 'tierInSeason'
  }

  const tierTagLabel = (tag: string) => {
    const key = TIER_TAG_KEYS[tag]
    return key ? t(`page.productList.${key}`) : tag
  }

  type TagTone = 'primary' | 'success' | 'warning' | 'info' | 'danger'

  interface RowTagItem {
    key: string
    label: string
    type?: TagTone
    effect?: 'dark' | 'light' | 'plain'
    /** 悬停提示（独占/保留显示设置人） */
    tip?: string
    /** 黑白朴素样式：白底、深色字、灰边（滞销款 / 非应季爆款 / 过季下架款 / 商品标签） */
    bw?: boolean
    /** 黑底白字（清仓标签） */
    black?: boolean
  }

  /** 标签列最多展示 4 个，其余进悬浮预览 */
  const ROW_TAG_VISIBLE = 4

  /**
   * 标签列展示顺序：独占 → 保留 → 销售分层（等级 + 附加分层）→ 商品标签。
   * 超过 4 个的部分进悬浮预览，避免独占/保留与分层被商品标签挤出可视区。
   */
  const rowTagView = (row: ProductListVO): { shown: RowTagItem[]; hidden: RowTagItem[] } => {
    const items: RowTagItem[] = []
    if (row.clearancePlanName) {
      items.push({
        key: 'clearance',
        label: `${t('page.productList.clearanceTag')}${row.clearancePlanName}`,
        black: true,
        tip: t('page.productList.clearanceTagTip', { name: row.clearancePlanName })
      })
    }
    if (row.exclusive) {
      items.push({
        key: 'exclusive',
        label: lockLabel(row.exclusive),
        type: 'danger',
        effect: 'dark',
        tip: t('page.productList.lockOwner', { name: row.exclusive.creator })
      })
    }
    ;(row.reserved || []).forEach((item, index) => {
      items.push({
        key: `reserved-${item.creator}-${index}`,
        label: lockLabel(item),
        type: 'warning',
        effect: 'plain',
        tip: t('page.productList.lockOwner', { name: item.creator })
      })
    })
    if (row.salesTier?.tier) {
      items.push({
        key: 'tier',
        label: tierLabel(row.salesTier.tier),
        type: tierTagType(row.salesTier.tier),
        effect: 'light',
        bw: row.salesTier.tier === 5
      })
    }
    for (const tag of row.salesTier?.tags || []) {
      items.push({
        key: `tier-${tag}`,
        label: tierTagLabel(tag),
        type: tierExtraTagType(tag),
        effect: 'plain',
        bw: tag !== '应季款'
      })
    }
    for (const tag of row.product?.tags || []) {
      items.push({ key: `tag-${tag}`, label: tag, type: 'info', bw: true })
    }
    return {
      shown: items.slice(0, ROW_TAG_VISIBLE),
      hidden: items.slice(ROW_TAG_VISIBLE)
    }
  }

  /** 上次计算分层的时间（工具栏与弹窗展示） */
  const salesTierLastCalcAt = ref<string | null>(null)
  const salesTierLastTotal = ref(0)
  const salesTierLastCalcText = computed(() => {
    if (!salesTierLastCalcAt.value) return ''
    return t('page.productList.salesTierLastCalcShort', {
      time: formatDateTime(salesTierLastCalcAt.value)
    })
  })

  const loadSalesTierStatus = async () => {
    try {
      const status = await fetchProductSalesTierStatus()
      salesTierLastCalcAt.value = status?.lastCalcAt || null
      salesTierLastTotal.value = status?.total || 0
    } catch {
      // 状态获取失败不影响列表使用
    }
  }

  const openSalesTierCalc = () => {
    salesTierVisible.value = true
    loadSalesTierStatus()
  }

  const confirmSalesTierCalc = async () => {
    salesTierCalc.value = true
    try {
      const result = await calcProductSalesTier()
      const counts = result.tierCounts || {}
      ElMessage.success(
        t('page.productList.salesTierDone', {
          total: result.total ?? 0,
          t1: counts[1] ?? 0,
          t2: counts[2] ?? 0,
          t3: counts[3] ?? 0,
          t4: counts[4] ?? 0,
          t5: counts[5] ?? 0,
          t6: counts[6] ?? 0
        })
      )
      salesTierVisible.value = false
      salesTierLastCalcAt.value = result.calcAt || new Date().toISOString()
      salesTierLastTotal.value = result.total ?? 0
      await loadList()
    } catch (e: any) {
      ElMessage.error(e?.message || t('page.productList.salesTierFailed'))
    } finally {
      salesTierCalc.value = false
    }
  }

  // ====================== 独占款 / 保留款 ======================

  const lockVisible = ref(false)
  const lockLoading = ref(false)
  const lockSaving = ref(false)
  const lockRow = ref<ProductListVO | null>(null)
  const lockPlatforms = ref<string[]>([])
  const lockLockedPlatform = ref<string | null>(null)
  /** 是否被管理员授权平台；未授权不能设置独占 / 保留（超管始终为 true） */
  const lockCanSet = ref(true)
  const lockForm = reactive<{
    action: 'set' | 'remove'
    kind: 'exclusive' | 'reserved'
    platform: string
  }>({
    action: 'set',
    kind: 'reserved',
    platform: ''
  })

  /** 批量设置独占 / 保留 */
  const batchLockVisible = ref(false)
  const batchLockSaving = ref(false)
  const batchLockForm = reactive<{
    action: 'set' | 'remove'
    kind: 'exclusive' | 'reserved'
    platform: string
  }>({
    action: 'set',
    kind: 'reserved',
    platform: ''
  })

  const lockLabel = (tag: ProductLockTagVO) =>
    tag.kind === 'exclusive'
      ? t('page.productList.lockExclusiveTag', { platform: tag.platform })
      : t('page.productList.lockReservedTag', { platform: tag.platform })

  /** 只能取消自己的独占 / 保留标签 */
  const isMyLock = (tag: ProductLockTagVO) => tag.creator === userStore.info?.userName

  /** 移除模式下，当前类型是否存在自己可移除的标签 */
  const lockRemovable = computed(() => {
    if (!lockRow.value) return false
    if (lockForm.kind === 'exclusive') {
      return !!lockRow.value.exclusive && isMyLock(lockRow.value.exclusive)
    }
    return (lockRow.value.reserved || []).some((item) => isMyLock(item))
  })

  const loadLockPlatforms = async () => {
    const res = await fetchProductLockPlatforms()
    lockPlatforms.value = res?.platforms?.length ? res.platforms : []
    lockLockedPlatform.value = res?.lockedPlatform || null
    lockCanSet.value = res?.canSet !== false
    if (lockLockedPlatform.value) return lockLockedPlatform.value
    return lockPlatforms.value[0] || ''
  }

  const openLock = async (row: ProductListVO) => {
    lockRow.value = row
    lockForm.action = 'set'
    lockForm.kind = row.exclusive && isMyLock(row.exclusive) ? 'exclusive' : 'reserved'
    lockForm.platform = row.exclusive?.platform || row.reserved?.[0]?.platform || ''
    lockVisible.value = true
    lockLoading.value = true
    try {
      const first = await loadLockPlatforms()
      // 被授权平台时只能用该平台，不能自行输入
      if (lockLockedPlatform.value) lockForm.platform = lockLockedPlatform.value
      else if (!lockForm.platform) lockForm.platform = first
    } catch (e: any) {
      ElMessage.error(e?.message || t('page.productList.lockPlatformFailed'))
    } finally {
      lockLoading.value = false
    }
  }

  const openBatchLock = async () => {
    if (!selectedProducts.value.length) return
    batchLockForm.action = 'set'
    batchLockForm.kind = 'reserved'
    batchLockForm.platform = ''
    batchLockVisible.value = true
    try {
      const first = await loadLockPlatforms()
      if (lockLockedPlatform.value) batchLockForm.platform = lockLockedPlatform.value
      else if (!batchLockForm.platform) batchLockForm.platform = first
    } catch (e: any) {
      ElMessage.error(e?.message || t('page.productList.lockPlatformFailed'))
    }
  }

  const submitBatchLock = async () => {
    const removing = batchLockForm.action === 'remove'
    const platform = batchLockForm.platform || lockLockedPlatform.value || ''
    if (!removing && !platform) {
      ElMessage.warning(t('page.productList.lockPlatformRequired'))
      return
    }
    const osns = selectedProducts.value.map((r) => r.product.osn).filter(Boolean)
    if (!osns.length) return
    batchLockSaving.value = true
    try {
      const res = await batchSetProductLock({
        osns,
        kind: batchLockForm.kind,
        action: batchLockForm.action,
        platform: removing ? undefined : platform
      })
      const success = res?.successCount ?? 0
      const failures = res?.failures || []
      if (failures.length) {
        ElMessage.warning(
          t('page.productList.batchLockPartial', { success, failed: failures.length })
        )
        ElMessageBox.alert(
          failures
            .slice(0, 10)
            .map((f) => `${f.osn}：${f.reason}`)
            .join('\n'),
          t('page.productList.batchLockFailedTitle'),
          { type: 'warning', customStyle: { whiteSpace: 'pre-line' } }
        )
      } else {
        ElMessage.success(
          removing
            ? t('page.productList.batchLockRemoved', { count: success })
            : t('page.productList.batchLockDone', { count: success })
        )
      }
      batchLockVisible.value = false
      await loadList()
    } catch (e: any) {
      ElMessage.error(e?.message || t('page.productList.lockSaveFailed'))
    } finally {
      batchLockSaving.value = false
    }
  }

  const refreshLockRow = async (osn: string) => {
    await loadList()
    const found = rows.value.find((r) => r.product.osn === osn)
    if (found) lockRow.value = found
  }

  const runRemoveLock = async (kind: 'exclusive' | 'reserved') => {
    if (!lockRow.value) return
    const osn = lockRow.value.product.osn
    if (kind === 'exclusive') await cancelProductExclusive(osn)
    else await cancelProductReserved(osn)
    ElMessage.success(t('page.productList.lockCancelDone'))
    await refreshLockRow(osn)
  }

  const saveLock = async () => {
    if (!lockRow.value) return
    if (lockForm.action === 'remove') {
      if (!lockRemovable.value) {
        ElMessage.warning(
          t('page.productList.lockRemoveNothing', {
            kind:
              lockForm.kind === 'exclusive'
                ? t('page.productList.lockExclusive')
                : t('page.productList.lockReserved')
          })
        )
        return
      }
      lockSaving.value = true
      try {
        await runRemoveLock(lockForm.kind)
      } catch (e: any) {
        ElMessage.error(e?.message || t('page.productList.lockCancelFailed'))
      } finally {
        lockSaving.value = false
      }
      return
    }

    const osn = lockRow.value.product.osn
    const platform = lockForm.platform || lockLockedPlatform.value || ''
    if (!platform) {
      ElMessage.warning(t('page.productList.lockPlatformRequired'))
      return
    }
    lockSaving.value = true
    try {
      if (lockForm.kind === 'exclusive') await setProductExclusive({ osn, platform })
      else await setProductReserved({ osn, platform })
      ElMessage.success(t('page.productList.lockSaved'))
      await refreshLockRow(osn)
    } catch (e: any) {
      ElMessage.error(e?.message || t('page.productList.lockSaveFailed'))
    } finally {
      lockSaving.value = false
    }
  }

  const loadAikucunStatus = async () => {
    try {
      const s = await fetchAikucunStatus()
      aikucunEnabled.value = !!s?.enabled
    } catch {
      aikucunEnabled.value = true
    }
  }

  const loadPddStatus = async () => {
    try {
      const s = await fetchPddProductStatus()
      pddEnabled.value = !!(s?.ready || s?.hasData)
    } catch {
      pddEnabled.value = false
    }
    if (!pddEnabled.value && searchForm.value.platform === 'pdd') {
      searchForm.value.platform = null
      searchForm.value.platformStatus = []
    }
  }

  const onSelectionChange = (rows: ProductListVO[]) => {
    selectedProducts.value = rows
  }

  const rowKey = (row: ProductListVO) => `${row.product.osn}__${row.msn || ''}`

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
        ...cleanSearch(),
        ...(sortState.value
          ? { sortField: sortState.value.field, sortOrder: sortState.value.order }
          : {})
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
    if (s.salesTier?.length) out.salesTier = s.salesTier
    if (s.exclusivePlatform?.length) out.exclusivePlatform = s.exclusivePlatform
    if (s.reservedPlatform?.length) out.reservedPlatform = s.reservedPlatform
    if (s.clearance !== undefined && s.clearance !== null && s.clearance !== '') {
      out.clearance = s.clearance
    }
    if (s.seasons?.length) out.seasons = s.seasons
    if (s.platform && s.platformStatus?.length) {
      if (s.platform === 'vip') {
        out.statuses = s.platformStatus.map(Number)
      } else if (s.platform === 'tmall') {
        out.tmallStatuses = s.platformStatus.map(String)
      } else if (s.platform === 'jd') {
        out.jdStatuses = s.platformStatus.map(String)
      } else if (s.platform === 'pdd' && pddEnabled.value) {
        out.pddStatuses = s.platformStatus.map(String)
      } else if (s.platform === 'aikucun') {
        out.aikucunStates = s.platformStatus.map(String)
      }
    }
    if (s.replenishable !== undefined && s.replenishable !== null && s.replenishable !== '') {
      out.replenishable = s.replenishable
    }
    if (typeof s.leadTimeMin === 'number') out.leadTimeMin = s.leadTimeMin
    if (typeof s.leadTimeMax === 'number') out.leadTimeMax = s.leadTimeMax
    if (typeof s.moqMin === 'number') out.moqMin = s.moqMin
    if (typeof s.moqMax === 'number') out.moqMax = s.moqMax
    if (typeof s.stockMin === 'number') out.stockMin = s.stockMin
    if (typeof s.stockMax === 'number') out.stockMax = s.stockMax
    return out
  }

  const buildExportParams = (scope: ExportScope): ProductExportParams => {
    if (scope === 'SELECTED') {
      return { ids: selectedProducts.value.map((r) => r.product.id!).filter(Boolean) }
    }
    return cleanSearch()
  }

  const onSubmitExport = async (
    exportType: ProductExportType,
    scope: ExportScope,
    extra?: Partial<ProductExportParams>
  ) => {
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
      await submitProductExportTask({ exportType, ...buildExportParams(scope), ...extra })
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

  const onOfferingCommand = (command: string | number | object) => {
    offeringScope.value = command as ExportScope
    offeringVisible.value = true
  }

  const onOfferingConfirm = async (fields: string[]) => {
    if (!fields.length) return
    offeringVisible.value = false
    await onSubmitExport('OFFERING', offeringScope.value, { fields })
  }

  const onExcelCommand = (command: string | number | object) => {
    excelScope.value = command as ExportScope
    excelVisible.value = true
  }

  const onExcelConfirm = async (fields: string[]) => {
    if (!fields.length) return
    excelVisible.value = false
    await onSubmitExport('EXCEL', excelScope.value, { fields })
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

  /** 表头排序：仅数字维度走服务端排序，取消排序回到默认 id 倒序 */
  const onSortChange = ({
    prop,
    order
  }: {
    prop: string
    order: 'ascending' | 'descending' | null
  }) => {
    const next =
      !prop || !order
        ? null
        : { field: prop, order: (order === 'ascending' ? 'asc' : 'desc') as 'asc' | 'desc' }
    // default-sort 回填时会再抛一次相同状态，避免重复请求
    if (
      (next?.field ?? null) === (sortState.value?.field ?? null) &&
      (next?.order ?? null) === (sortState.value?.order ?? null)
    ) {
      return
    }
    sortState.value = next
    if (next) localStorage.setItem(SORT_STORAGE_KEY, JSON.stringify(next))
    else localStorage.removeItem(SORT_STORAGE_KEY)
    pageNum.value = 1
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

  const openImport = (mode: 'excel' | 'size' | 'supplier' | 'zip' | 'tmall' | 'jd' | 'pdd') => {
    importMode.value = mode
    importVisible.value = true
  }

  const onImportCommand = (command: string | number | object) => {
    if (command === 'price') {
      priceImportVisible.value = true
      return
    }
    if (
      command === 'excel' ||
      command === 'size' ||
      command === 'supplier' ||
      command === 'zip' ||
      command === 'tmall' ||
      command === 'jd' ||
      command === 'pdd'
    ) {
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
    loadSalesTierStatus()
    taskPanelRef.value?.load()
    loadAikucunStatus()
    loadPddStatus()
  })

  onActivated(() => {
    if (pageStaleStore.consume(PAGE_STALE_KEYS.productList)) loadList()
  })
</script>

<style scoped lang="scss" src="./index.scss"></style>
