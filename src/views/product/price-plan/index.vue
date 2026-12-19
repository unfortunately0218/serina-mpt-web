<!-- 唯品会价格体系管理：按货号维护五档价格，对标价与倍率实时校验 -->
<template>
  <div class="price-plan-page">
    <ElCard shadow="never">
      <ElForm :model="searchForm" inline @submit.prevent>
        <ElFormItem :label="$t('page.productPricePlan.osn')">
          <BatchSearchInput
            v-model="searchForm.osns"
            :placeholder="$t('page.productPricePlan.osnPlaceholder')"
            :title="$t('page.productPricePlan.osn')"
            @search="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.productPricePlan.msn')">
          <BatchSearchInput
            v-model="searchForm.msns"
            :placeholder="$t('page.productPricePlan.msnPlaceholder')"
            :title="$t('page.productPricePlan.msn')"
            @search="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.productPricePlan.vipMid')">
          <BatchSearchInput
            v-model="searchForm.mids"
            :placeholder="$t('page.productPricePlan.vipMidPlaceholder')"
            :title="$t('page.productPricePlan.vipMid')"
            @search="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.productPricePlan.vipSpuId')">
          <BatchSearchInput
            v-model="searchForm.spuIds"
            :placeholder="$t('page.productPricePlan.vipSpuIdPlaceholder')"
            :title="$t('page.productPricePlan.vipSpuId')"
            @search="onSearch"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.productPricePlan.category')">
          <ElSelect
            v-model="searchForm.category"
            :placeholder="$t('page.productPricePlan.categoryPlaceholder')"
            multiple
            collapse-tags
            collapse-tags-tooltip
            clearable
            filterable
            style="width: 260px"
          >
            <ElOption v-for="item in categories" :key="item" :label="item" :value="item" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.productPricePlan.warnType')">
          <ElSelect
            v-model="searchForm.warningCodes"
            multiple
            collapse-tags
            collapse-tags-tooltip
            clearable
            :placeholder="$t('page.productPricePlan.warnTypeAll')"
            style="width: 210px"
          >
            <ElOption
              v-for="opt in warningOptions"
              :key="opt.code"
              :label="$t(`page.productPricePlan.warnShort.${opt.key}`)"
              :value="opt.code"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.productPricePlan.onlineStatus')">
          <ElSelect
            v-model="searchForm.online"
            :placeholder="$t('page.productPricePlan.onlineAll')"
            clearable
            style="width: 140px"
          >
            <ElOption
              :label="$t('page.productPricePlan.onlineOnly')"
              :value="1"
            />
            <ElOption
              :label="$t('page.productPricePlan.offlineOnly')"
              :value="0"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.productPricePlan.remark')">
          <ElAutocomplete
            v-model="searchForm.remark"
            :fetch-suggestions="fetchRemarkSuggestions"
            :placeholder="$t('page.productPricePlan.remarkFilterPlaceholder')"
            clearable
            class="remark-filter"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.productPricePlan.priceLevelFilter')">
          <ElSelect
            v-model="searchForm.priceLevel"
            :placeholder="$t('page.productPricePlan.allLevels')"
            clearable
            style="width: 150px"
          >
            <ElOption
              v-for="lv in levels"
              :key="lv.id"
              :label="$t(`page.productPricePlan.level.${lv.key}`)"
              :value="lv.id"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.productPricePlan.priceRange')">
          <div class="range-input">
            <ElInputNumber
              v-model="searchForm.priceMin"
              :controls="false"
              :min="0"
              :placeholder="$t('page.productPricePlan.minValue')"
              class="range-num"
            />
            <span class="range-sep">~</span>
            <ElInputNumber
              v-model="searchForm.priceMax"
              :controls="false"
              :min="0"
              :placeholder="$t('page.productPricePlan.maxValue')"
              class="range-num"
            />
          </div>
        </ElFormItem>
        <ElFormItem :label="$t('page.productPricePlan.notJoinLevels')">
          <ElSelect
            v-model="searchForm.notJoinLevels"
            multiple
            collapse-tags
            collapse-tags-tooltip
            clearable
            :placeholder="$t('page.productPricePlan.notJoinLevelsPlaceholder')"
            style="width: 190px"
          >
            <ElOption
              v-for="lv in levels"
              :key="lv.id"
              :label="$t(`page.productPricePlan.level.${lv.key}`)"
              :value="lv.id"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.productPricePlan.salesAmountRange')">
          <div class="range-input">
            <ElInputNumber
              v-model="searchForm.salesAmountMin"
              :controls="false"
              :min="0"
              :placeholder="$t('page.productPricePlan.minValue')"
              class="range-num"
            />
            <span class="range-sep">~</span>
            <ElInputNumber
              v-model="searchForm.salesAmountMax"
              :controls="false"
              :min="0"
              :placeholder="$t('page.productPricePlan.maxValue')"
              class="range-num"
            />
          </div>
        </ElFormItem>
        <ElFormItem :label="$t('page.productPricePlan.styleSalesAmountRange')">
          <div class="range-input">
            <ElInputNumber
              v-model="searchForm.styleSalesAmountMin"
              :controls="false"
              :min="0"
              :placeholder="$t('page.productPricePlan.minValue')"
              class="range-num"
            />
            <span class="range-sep">~</span>
            <ElInputNumber
              v-model="searchForm.styleSalesAmountMax"
              :controls="false"
              :min="0"
              :placeholder="$t('page.productPricePlan.maxValue')"
              class="range-num"
            />
          </div>
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" @click="onSearch">{{ $t('page.common.search') }}</ElButton>
          <ElButton @click="onReset">{{ $t('page.common.reset') }}</ElButton>
        </ElFormItem>
      </ElForm>
    </ElCard>

    <ElCard shadow="never" class="table-card">
      <ArtTableHeader layout="refresh,size,fullscreen,settings" :loading="loading" @refresh="loadList">
        <template #left>
          <div class="toolbar-actions">
            <ElButton v-if="canImportPrice" type="primary" @click="openImport('plan')">
              <ArtSvgIcon icon="ri:file-excel-2-line" class="btn-icon" />
              {{ $t('page.productPricePlan.importPlan') }}
            </ElButton>
            <ElButton v-if="canImportPrice" :loading="downloading" @click="onDownloadTemplate">
              <ArtSvgIcon icon="ri:download-2-line" class="btn-icon" />
              {{ $t('page.productPricePlan.downloadTemplate') }}
            </ElButton>
            <ElButton v-if="canImportBenchmark" @click="openImport('benchmark')">
              <ArtSvgIcon icon="ri:price-tag-3-line" class="btn-icon" />
              {{ $t('page.productPricePlan.importBenchmark') }}
            </ElButton>
            <ElButton
              v-if="canEdit"
              type="danger"
              plain
              :loading="deletingWarnings"
              :disabled="!selectedWarningCount"
              @click="batchDeleteWarnings"
            >
              <ArtSvgIcon icon="ri:delete-bin-6-line" class="btn-icon" />
              {{ $t('page.productPricePlan.batchDeleteWarning') }}
              <template v-if="selectedWarningCount">（{{ selectedWarningCount }}）</template>
            </ElButton>
            <ElDropdown
              v-if="canEdit"
              placement="bottom-start"
              trigger="click"
              @command="onRecalcWarnings"
            >
              <ElButton :loading="recalculating">
                <ArtSvgIcon icon="ri:refresh-line" class="btn-icon" />
                {{ $t('page.productPricePlan.recalcWarning') }}
                <ElIcon class="el-icon--right"><ArrowDown /></ElIcon>
              </ElButton>
              <template #dropdown>
                <ElDropdownMenu>
                  <ElDropdownItem command="selected" :disabled="!selectedRows.length">
                    {{ $t('page.productPricePlan.recalcSelected', { count: selectedRows.length }) }}
                  </ElDropdownItem>
                  <ElDropdownItem command="filtered">
                    {{ $t('page.productPricePlan.recalcFiltered') }}
                  </ElDropdownItem>
                </ElDropdownMenu>
              </template>
            </ElDropdown>
            <ElDropdown
              v-if="canExport"
              placement="bottom-start"
              trigger="click"
              @command="openExport"
            >
              <ElButton>
                <ArtSvgIcon icon="ri:file-download-line" class="btn-icon" />
                {{ $t('page.productPricePlan.exportReport') }}
                <ElIcon class="el-icon--right"><ArrowDown /></ElIcon>
              </ElButton>
              <template #dropdown>
                <ElDropdownMenu>
                  <ElDropdownItem command="prefer">
                    {{ $t('page.productPricePlan.reportPrefer') }}
                  </ElDropdownItem>
                  <ElDropdownItem command="enjoy">
                    {{ $t('page.productPricePlan.reportEnjoy') }}
                  </ElDropdownItem>
                  <ElDropdownItem command="rush">
                    {{ $t('page.productPricePlan.reportRush') }}
                  </ElDropdownItem>
                </ElDropdownMenu>
              </template>
            </ElDropdown>
            <ElDropdown
              v-if="canExport"
              placement="bottom-start"
              trigger="click"
              @command="onExportPrices"
            >
              <ElButton :loading="exportingPrices" :disabled="total === 0">
                <ArtSvgIcon icon="ri:table-line" class="btn-icon" />
                {{ $t('page.productPricePlan.exportPrices') }}
                <ElIcon class="el-icon--right"><ArrowDown /></ElIcon>
              </ElButton>
              <template #dropdown>
                <ElDropdownMenu>
                  <ElDropdownItem command="selected" :disabled="selectedRows.length === 0">
                    {{ $t('page.productPricePlan.exportPricesSelected', { count: selectedRows.length }) }}
                  </ElDropdownItem>
                  <ElDropdownItem command="all">
                    {{ $t('page.productPricePlan.exportPricesAll', { count: total }) }}
                  </ElDropdownItem>
                </ElDropdownMenu>
              </template>
            </ElDropdown>
            <ElButton @click="docVisible = true">
              <ArtSvgIcon icon="ri:file-pdf-2-line" class="btn-icon" />
              {{ $t('page.productPricePlan.docButton') }}
            </ElButton>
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
          :default-sort="{ prop: 'styleMaxSales7d', order: 'descending' }"
          @sort-change="onSortChange"
          @selection-change="onSelectionChange"
        >
          <ElTableColumn type="selection" width="42" fixed />
          <ElTableColumn
            prop="osn"
            :label="$t('page.productPricePlan.productInfo')"
            width="248"
            fixed
            sortable="custom"
          >
            <template #default="{ row }">
              <div class="product-cell">
                <CompressedImage
                  v-if="row.imageThumb || row.imageUrl"
                  :src="resolveAssetUrl(row.imageThumb || row.imageUrl)"
                  lazy
                  fit="cover"
                  class="thumb"
                  @click="openPreview(row)"
                />
                <span v-else class="thumb thumb--empty">-</span>
                <div class="product-info">
                  <span class="id-main">
                    <!-- <span>{{ row.msn || '-' }}</span> -->
                    <el-tag type="info" size="small">
                      {{ row.msn || '-' }}
                      <el-divider direction="vertical" />
                      {{ row.osn || '-' }}
                    </el-tag>
                  </span>
                  <!-- <span class="id-sub">{{ row.osn || '-' }}</span> -->
                  <span v-if="row.mid" class="id-sub id-mid">MID {{ row.mid }}</span>
                  <span v-if="row.spuId" class="id-sub id-sub-spu">SPU-ID {{ row.spuId }}</span>
                </div>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.productPricePlan.categoryColor')" width="100">
            <template #default="{ row }">
              <div class="id-cell">
                <span class="id-main">{{ row.category || '-' }}</span>
                <span class="id-sub">{{ row.color || '-' }}</span>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn
            prop="salePrice"
            :label="$t('page.productPricePlan.salePrice')"
            width="105"
            sortable="custom"
          >
            <template #default="{ row }">{{ money(row.salePrice) }}</template>
          </ElTableColumn>

          <ElTableColumn
            v-for="lv in levels"
            :key="lv.id"
            :prop="lv.prop"
            :label="$t(`page.productPricePlan.level.${lv.key}`)"
            width="150"
            sortable="custom"
            :header-cell-style="levelHeaderStyle(lv.id)"
            :cell-style="levelCellStyle(lv.id)"
          >
            <template #default="{ row }">
              <div class="price-cell">
                <div class="price-main" :class="{ 'is-over': row.overLevels.includes(lv.id) }">
                  <template v-if="ratioOf(row, lv.id)?.price != null">
                    {{ plain(ratioOf(row, lv.id)!.price) }}
                  </template>
                  <span v-else class="not-join">{{ $t('page.productPricePlan.notJoin') }}</span>
                </div>
                <div
                  v-if="ratioOf(row, lv.id)?.benchmark != null"
                  class="bench bench--clickable"
                  @click="openBenchmarkDetail(row, lv.id)"
                >
                  {{ $t('page.productPricePlan.benchmarkShort') }}
                  {{ plain(ratioOf(row, lv.id)!.benchmark) }}
                </div>
                <div v-if="canCostView || canFloorView" class="ratios">
                  <span v-if="canCostView" :class="{ 'is-bad': row.costRatioLevels.includes(lv.id) }">
                    {{ $t('page.productPricePlan.costShort') }}
                    {{ times(ratioOf(row, lv.id)?.costRatio) }}
                  </span>
                  <span v-if="canFloorView" :class="{ 'is-bad': row.floorRatioLevels.includes(lv.id) }">
                    {{ $t('page.productPricePlan.floorShort') }}
                    {{ times(ratioOf(row, lv.id)?.floorRatio) }}
                  </span>
                </div>
              </div>
            </template>
          </ElTableColumn>

          <ElTableColumn
            v-if="canCostView"
            prop="costPrice"
            :label="$t('page.productPricePlan.cost')"
            width="110"
            sortable="custom"
          >
            <template #default="{ row }">{{ money(row.costPrice) }}</template>
          </ElTableColumn>

          <ElTableColumn
            v-if="canFloorView"
            prop="floorPrice"
            :label="$t('page.productPricePlan.floor')"
            width="115"
            sortable="custom"
          >
            <template #default="{ row }">{{ money(row.floorPrice) }}</template>
          </ElTableColumn>

          <ElTableColumn
            prop="salesQty7d"
            :label="$t('page.productPricePlan.salesQty7d')"
            width="120"
            sortable="custom"
          >
            <template #default="{ row }">{{ row.salesQty7d ?? 0 }}</template>
          </ElTableColumn>

          <ElTableColumn
            prop="salesAmount7d"
            :label="$t('page.productPricePlan.salesAmount7d')"
            width="130"
            sortable="custom"
          >
            <template #default="{ row }">{{ money(row.salesAmount7d) }}</template>
          </ElTableColumn>

          <ElTableColumn
            prop="styleMaxSales7d"
            :label="$t('page.productPricePlan.styleMaxSales7d')"
            width="165"
            sortable="custom"
          >
            <template #default="{ row }">{{ money(row.styleMaxSales7d) }}</template>
          </ElTableColumn>

          <!-- 警示 + 备注（警示来自编辑/导入时的落库记录，可逐条删除；备注可直接编辑） -->
          <ElTableColumn :label="$t('page.productPricePlan.warningsRemark')" min-width="280">
            <template #default="{ row }">
              <div class="remark-warn-cell">
                <div class="warn-cell">
                  <ElTag
                    v-for="item in visibleWarnings(row)"
                    :key="item.id"
                    :type="warningType(item.code)"
                    size="small"
                    effect="light"
                    class="warn-chip"
                    :closable="canEdit"
                    @close="removeWarning(row, item)"
                  >
                    {{ warningText(item.code, item.levels) }}
                  </ElTag>
                  <span v-if="!visibleWarnings(row).length" class="ok-text">
                    {{ $t('page.productPricePlan.allPass') }}
                  </span>
                </div>
                <div class="remark-line">
                  <template v-if="remarkEditingMsn === row.msn">
                    <ElInput
                      v-model="remarkDraft"
                      size="small"
                      maxlength="255"
                      :placeholder="$t('page.productPricePlan.remarkPlaceholder')"
                      @keyup.enter="saveRemark(row)"
                      @blur="saveRemark(row)"
                    />
                  </template>
                  <template v-else>
                    <span class="remark-text" :class="{ 'is-empty': !row.remark }">
                      {{ row.remark || $t('page.productPricePlan.remarkEmpty') }}
                    </span>
                    <ElButton
                      v-if="canEdit"
                      link
                      type="primary"
                      class="remark-edit"
                      @click="startRemark(row)"
                    >
                      {{ row.remark ? $t('page.productPricePlan.remarkEdit') : $t('page.productPricePlan.remarkAdd') }}
                    </ElButton>
                  </template>
                </div>
              </div>
            </template>
          </ElTableColumn>

          <ElTableColumn :label="$t('page.productPricePlan.action')" width="130" fixed="right">
            <template #default="{ row }">
              <ElButton v-if="canEdit" link type="primary" @click="openEdit(row)">
                {{ $t('page.productPricePlan.editAction') }}
              </ElButton>
              <ElLink
                v-if="row.productUrl"
                type="primary"
                :href="row.productUrl"
                target="_blank"
                rel="noopener"
                class="open-product"
              >
                {{ $t('page.productPricePlan.openProduct') }}
              </ElLink>
              <ElButton
                v-if="canSingleDetail"
                link
                type="primary"
                class="open-product"
                @click="openSingleDetail(row)"
              >
                {{ $t('page.productPricePlan.singleDetail') }}
              </ElButton>
              <span v-if="!canEdit && !row.productUrl" class="no-link">-</span>
            </template>
          </ElTableColumn>

          <template #empty>
            <ElEmpty :description="$t('page.productPricePlan.empty')" :image-size="72" />
          </template>
        </ElTable>
      </div>

      <div class="pager">
        <ElPagination
          v-model:current-page="pageNum"
          v-model:page-size="pageSize"
          :total="total"
          :page-sizes="[20, 50, 100, 200]"
          layout="total, sizes, prev, pager, next, jumper"
          background
          @size-change="loadList"
          @current-change="loadList"
        />
      </div>
    </ElCard>

    <!-- 导出报名表 -->
    <ElDialog
      v-model="exportVisible"
      :title="$t('page.productPricePlan.exportTitle', { type: reportLabel })"
      width="620px"
      :close-on-click-modal="false"
      destroy-on-close
    >
      <ElForm label-width="150px">
        <ElFormItem :label="$t('page.productPricePlan.exportScope')">
          <ElRadioGroup v-model="exportForm.scope">
            <ElRadio value="all" :disabled="total === 0">
              {{ $t('page.productPricePlan.exportScopeAll', { count: total }) }}
            </ElRadio>
            <ElRadio value="selected" :disabled="selectedRows.length === 0">
              {{ $t('page.productPricePlan.exportScopeSelected', { count: selectedRows.length }) }}
            </ElRadio>
          </ElRadioGroup>
        </ElFormItem>

        <ElFormItem :label="levelLabel">
          <ElSelect v-model="exportForm.level" style="width: 220px">
            <ElOption
              v-for="lv in levels"
              :key="lv.id"
              :label="$t(`page.productPricePlan.level.${lv.key}`)"
              :value="lv.id"
            />
          </ElSelect>
        </ElFormItem>

        <ElFormItem
          v-if="exportForm.type === 'enjoy'"
          :label="$t('page.productPricePlan.subLevelLabel')"
        >
          <ElSelect v-model="exportForm.subLevel" style="width: 220px">
            <ElOption
              v-for="lv in levels.filter((item) => item.id < exportForm.level)"
              :key="lv.id"
              :label="$t(`page.productPricePlan.level.${lv.key}`)"
              :value="lv.id"
            />
          </ElSelect>
        </ElFormItem>
      </ElForm>

      <ElAlert type="info" :closable="false" :title="exportTip" class="export-tip" />

      <template #footer>
        <ElButton @click="exportVisible = false">{{ $t('page.common.cancel') }}</ElButton>
        <ElButton type="primary" :loading="exporting" @click="doExport">
          {{ $t('page.productPricePlan.exportNow') }}
        </ElButton>
      </template>
    </ElDialog>

    <!-- 26年穿戴价格体系方案：与商品资质一致的 pdf.js 解析预览 + 下载 -->
    <PdfPreviewDialog
      v-model="docVisible"
      :url="docUrl"
      :file-name="$t('page.productPricePlan.docFileName')"
      :download-label="$t('page.productPricePlan.docDownload')"
      width="min(94vw, 1600px)"
      @download="downloadDoc"
    />

    <!-- 单品详情抽屉：直接在本页查看，不跳转罗盘单品分析 -->
    <ProductDetailDrawer
      v-model="detailVisible"
      :msn="detailMsn"
      :osn="detailOsn"
      :days="30"
    />

    <!-- 图片预览：原图查看，支持左右切换不同款 -->
    <ElImageViewer
      v-if="previewVisible"
      :url-list="previewUrls"
      :initial-index="previewIndex"
      hide-on-click-modal
      teleported
      @close="previewVisible = false"
      @switch="onPreviewSwitch"
    />
    <div v-if="previewVisible" class="preview-caption">{{ previewCaption }}</div>

    <!-- 编辑五档价格 -->
    <ElDialog
      v-model="editVisible"
      :title="$t('page.productPricePlan.editTitle')"
      width="min(92vw, 1240px)"
      :close-on-click-modal="false"
      destroy-on-close
    >
      <div v-if="editRow" class="edit-layout">
        <div class="edit-image">
          <CompressedImage
            v-if="editRow.imageUrl || editRow.imageThumb"
            :src="resolveAssetUrl(editRow.imageUrl || editRow.imageThumb)"
            :preview-src-list="[resolveAssetUrl(editRow.imageUrl || editRow.imageThumb)]"
            fit="cover"
            class="edit-image__img"
          />
          <span v-else class="edit-image__empty">-</span>
        </div>
        <div class="edit-main">
          <div class="edit-head">
            <span class="head-item">{{ editRow.msn }}</span>
            <span class="head-item">{{ editRow.osn }}</span>
            <span v-if="editRow.color" class="head-item">{{ editRow.color }}</span>
          </div>
          <div class="edit-meta">
            {{ $t('page.productPricePlan.salePrice') }} {{ money(editRow.salePrice) }}
            <template v-if="canCostView">
              · {{ $t('page.productPricePlan.cost') }} {{ money(editRow.costPrice) }}
            </template>
            <template v-if="canFloorView">
              · {{ $t('page.productPricePlan.floor') }} {{ money(editRow.floorPrice) }}
            </template>
          </div>

          <ElTable :data="editRows" border class="edit-table">
        <ElTableColumn :label="$t('page.productPricePlan.levelName')" width="120">
          <template #default="{ row }">{{ $t(`page.productPricePlan.level.${row.key}`) }}</template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.productPricePlan.priceInput')" width="180">
          <template #default="{ row }">
            <ElInputNumber
              v-model="row.value"
              :min="0"
              :precision="2"
              :step="1"
              :controls="false"
              :placeholder="$t('page.productPricePlan.notJoin')"
              style="width: 100%"
              @change="onPriceInput"
            />
          </template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.productPricePlan.platformBenchmark')" width="135">
          <template #default="{ row }">{{ money(row.benchmark) }}</template>
        </ElTableColumn>
        <ElTableColumn
          v-if="canCostView"
          :label="$t('page.productPricePlan.costRatioShort')"
          width="115"
        >
          <template #default="{ row }">
            <span :class="{ 'is-bad': row.costBad }">{{ times(row.costRatio) }}</span>
          </template>
        </ElTableColumn>
        <ElTableColumn
          v-if="canFloorView"
          :label="$t('page.productPricePlan.floorRatioShort')"
          width="115"
        >
          <template #default="{ row }">
            <span :class="{ 'is-bad': row.floorBad }">{{ times(row.floorRatio) }}</span>
          </template>
        </ElTableColumn>
        <ElTableColumn :label="$t('page.productPricePlan.warnings')" min-width="240">
          <template #default="{ row }">
            <div class="name-cell">
              <span v-if="row.issues.length" class="issue-text">{{ row.issues.join('，') }}</span>
              <span v-else class="ok-text">{{ $t('page.productPricePlan.allPass') }}</span>
            </div>
          </template>
        </ElTableColumn>
      </ElTable>

          <div class="edit-tip">{{ $t('page.productPricePlan.editTip') }}</div>

          <div class="edit-others">
            <ElCheckbox v-model="applyToOthers" :disabled="!otherColors.length" @change="onApplyToggle">
              {{ $t('page.productPricePlan.applyToOthers') }}
            </ElCheckbox>
            <ElSelect
              v-if="applyToOthers"
              v-model="selectedOthers"
              multiple
              collapse-tags
              collapse-tags-tooltip
              :placeholder="$t('page.productPricePlan.applyToOthersPlaceholder')"
              class="others-select"
            >
              <ElOption
                v-for="item in otherColors"
                :key="item.msn"
                :label="item.color ? `${item.msn}（${item.color}）` : item.msn"
                :value="item.msn"
              />
            </ElSelect>
            <span v-else-if="!otherColors.length" class="others-empty">
              {{ $t('page.productPricePlan.applyToOthersEmpty') }}
            </span>
            <ElButton
              v-if="applyToOthers"
              link
              type="primary"
              @click="selectedOthers = otherColors.map((item) => item.msn)"
            >
              {{ $t('page.productPricePlan.selectAllColors') }}
            </ElButton>
          </div>
        </div>
      </div>

      <template #footer>
        <ElButton @click="editVisible = false">{{ $t('page.common.cancel') }}</ElButton>
        <ElButton type="primary" :loading="saving" @click="doSave">
          {{ $t('page.common.save') }}
        </ElButton>
      </template>
    </ElDialog>

    <!-- 平台对标价详情：当前价格等级的对标情况 + 对标活动 -->
    <ElDialog
      v-model="benchVisible"
      :title="$t('page.productPricePlan.benchmarkDetail')"
      width="760px"
    >
      <div v-if="benchRow" class="bench-detail">
        <div class="bench-detail__head">
          <span class="id-main">{{ benchRow.msn }}</span>
          <span class="id-sub">{{ benchRow.osn || '-' }}</span>
          <span class="id-sub">{{ benchRow.category || '-' }} / {{ benchRow.color || '-' }}</span>
        </div>
        <ElDescriptions :column="2" size="small" border class="bench-detail__info">
          <ElDescriptionsItem :label="$t('page.productPricePlan.levelName')">
            {{ levelName(benchLevel) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.productPricePlan.salePrice')">
            {{ money(benchCurrent?.price) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.productPricePlan.platformBenchmark')">
            {{ money(benchCurrent?.benchmark) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.productPricePlan.benchmarkCoefficient')">
            {{ times(benchCurrent?.coefficient) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="$t('page.productPricePlan.benchmarkDiff')" :span="2">
            <span :class="{ 'is-over': benchCurrent?.over }">
              {{ diffText(benchCurrent?.diff ?? null) }}
            </span>
          </ElDescriptionsItem>
          <ElDescriptionsItem
            v-if="benchRow.benchmarkInfo"
            :label="$t('page.productPricePlan.activityId')"
          >
            {{ benchRow.benchmarkInfo.activityId || '-' }}
          </ElDescriptionsItem>
          <ElDescriptionsItem
            v-if="benchRow.benchmarkInfo"
            :label="$t('page.productPricePlan.activityName')"
          >
            {{ benchRow.benchmarkInfo.activityName || '-' }}
          </ElDescriptionsItem>
          <ElDescriptionsItem
            v-if="benchRow.benchmarkInfo"
            :label="$t('page.productPricePlan.activityPeriod')"
            :span="2"
          >
            {{ benchRow.benchmarkInfo.activityStartTime || '-' }}
            ~
            {{ benchRow.benchmarkInfo.activityEndTime || '-' }}
          </ElDescriptionsItem>
          <ElDescriptionsItem
            v-if="benchRow.benchmarkInfo"
            :label="$t('page.productPricePlan.activityType')"
          >
            {{ benchRow.benchmarkInfo.activityType || '-' }}
          </ElDescriptionsItem>
          <ElDescriptionsItem
            v-if="benchRow.benchmarkInfo"
            :label="$t('page.productPricePlan.histLowTime')"
          >
            {{ benchRow.benchmarkInfo.histLowTime || '-' }}
          </ElDescriptionsItem>
          <ElDescriptionsItem
            v-if="benchRow.benchmarkInfo"
            :label="$t('page.productPricePlan.activityPrice')"
            :span="2"
          >
            {{ money(benchRow.benchmarkInfo.activityPrice) }}
          </ElDescriptionsItem>
        </ElDescriptions>
        <div class="bench-detail__tip">
          {{ $t('page.productPricePlan.benchmarkDiffTip') }}
        </div>
      </div>
    </ElDialog>

    <ElDialog
      v-model="importVisible"
      :title="
        importMode === 'benchmark'
          ? $t('page.productPricePlan.importBenchmarkTitle')
          : $t('page.productPricePlan.importPlanTitle')
      "
      width="640px"
      :close-on-click-modal="false"
      destroy-on-close
    >
      <ElAlert
        type="info"
        :closable="false"
        :title="
          importMode === 'benchmark'
            ? $t('page.productPricePlan.importTip')
            : $t('page.productPricePlan.importPlanTip')
        "
        class="mb-12"
      />
      <div v-if="importMode === 'benchmark'" class="import-level">
        <span class="level-label">{{ $t('page.productPricePlan.importLevel') }}</span>
        <ElSelect
          v-model="importLevel"
          :placeholder="$t('page.productPricePlan.importLevelPlaceholder')"
          style="width: 220px"
        >
          <ElOption
            v-for="lv in benchmarkLevels"
            :key="lv.id"
            :label="$t(`page.productPricePlan.level.${lv.key}`)"
            :value="lv.id"
          />
        </ElSelect>
      </div>
      <FileDropPicker
        accept=".xlsx,.xls"
        :disabled="importing"
        :file="pickedFile"
        :hint="$t('page.productPricePlan.selectFile')"
        :reselect-text="$t('page.productList.reselectFile')"
        @pick="onPick"
      />
      <div class="import-actions">
        <ElButton
          v-if="importMode === 'plan' ? canImportPrice : canImportBenchmark"
          link
          type="primary"
          :loading="downloading"
          @click="onDownloadTemplate"
        >
          {{ $t('page.productPricePlan.downloadTemplate') }}
        </ElButton>
      </div>
      <div v-if="importing" class="importing">
        <ElIcon class="is-loading"><Loading /></ElIcon>
        {{ $t('page.productPricePlan.importing') }}
      </div>
      <div
        v-if="importResult"
        class="result-panel"
        :class="importResult.success ? 'is-ok' : 'is-err'"
      >
        <div class="result-title">{{ importResult.message }}</div>
        <div v-if="importResult.success" class="result-stats">
          <div class="stat">
            <span class="stat-label">{{ $t('page.productPricePlan.totalRows') }}</span>
            <span class="stat-value">{{ importResult.totalRows }}</span>
          </div>
          <div class="stat">
            <span class="stat-label">{{ $t('page.productPricePlan.inserted') }}</span>
            <span class="stat-value">{{ importResult.inserted }}</span>
          </div>
          <div class="stat">
            <span class="stat-label">{{ $t('page.productPricePlan.updated') }}</span>
            <span class="stat-value">{{ importResult.updated }}</span>
          </div>
          <div v-if="importResult.skipped" class="stat">
            <span class="stat-label">{{ $t('page.productPricePlan.skippedRows') }}</span>
            <span class="stat-value">{{ importResult.skipped }}</span>
          </div>
        </div>
        <div v-if="importResult.errors?.length" class="error-list">
          <div v-for="(err, i) in importResult.errors" :key="i" class="error-item">{{ err }}</div>
        </div>
      </div>
      <template #footer>
        <ElButton @click="importVisible = false">{{ $t('page.common.close') }}</ElButton>
        <ElButton
          type="primary"
          :loading="importing"
          :disabled="!pickedRaw || (importMode === 'benchmark' && !importLevel)"
          @click="doImport"
        >
          {{ $t('page.productPricePlan.startImport') }}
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
    ElButton,
    ElTable,
    ElTableColumn,
    ElEmpty,
    ElDialog,
    ElDescriptions,
    ElDescriptionsItem,
    ElAlert,
    ElTag,
    ElInputNumber,
    ElInput,
    ElDatePicker,
    ElCheckbox,
    ElAutocomplete,
    ElIcon,
    ElSelect,
    ElOption,
    ElSwitch,
    ElDropdown,
    ElDropdownMenu,
    ElDropdownItem,
    ElRadioGroup,
    ElRadio,
    ElImageViewer,
    ElLink,
    ElPagination,
    ElMessage,
    ElMessageBox
  } from 'element-plus'
  import CompressedImage from '@/components/business/compressed-image.vue'
  import { Loading } from '@element-plus/icons-vue'
  import { ArrowDown } from '@element-plus/icons-vue'
  import { useI18n } from 'vue-i18n'
  import { useTableAutoHeight } from '@/hooks/core/useTableAutoHeight'
  import { useUserStore } from '@/store/modules/user'
  import { resolveAssetUrl } from '@/utils/asset'
  import ArtTableHeader from '@/components/core/tables/art-table-header/index.vue'
  import ArtSvgIcon from '@/components/core/base/art-svg-icon/index.vue'
  import BatchSearchInput from '@/components/business/batch-search-input.vue'
  import FileDropPicker from '@/views/product/list/modules/file-drop-picker.vue'
  import PdfPreviewDialog from '@/views/product/qualification/modules/pdf-preview-dialog.vue'
  import ProductDetailDrawer from '@/views/compass/analysis/modules/product-detail-drawer.vue'
  import {
    downloadVipPricePlanTemplate,
    deleteVipWarning,
    deleteVipWarningsBatch,
    exportVipPriceSystem,
    exportVipReport,
    fetchVipPricePlanCategories,
    fetchVipPricePlanList,
    fetchVipRemarkOptions,
    fetchVipStyleMsns,
    importVipPriceBenchmark,
    importVipPricePlan,
    recalcVipWarnings,
    updateVipPrices,
    updateVipRemark,
    type ProductPriceImportResult,
    type VipPriceBatchPayload,
    type VipPriceLevelRatio,
    type VipPricePlanRow,
    type VipPriceWarningItem
  } from '@/api/vip-price-plan'

  defineOptions({ name: 'ProductPricePlan' })

  const { t } = useI18n()
  const userStore = useUserStore()
  const can = (code: string) => userStore.info.permissions?.includes(code) === true
  const canEdit = computed(() => can('product:price-plan:edit'))
  /** 导入价格体系（含模板）与导入平台对标价是两个独立权限，旧的整体导入权限继续兼容 */
  const canImportPrice = computed(
    () => can('product:price-plan:import-price') || can('product:price-plan:import')
  )
  const canImportBenchmark = computed(
    () => can('product:price-plan:import-benchmark') || can('product:price-plan:import')
  )
  const canExport = computed(() => can('product:price-plan:export'))
  /** 含税成本、唯品会底价各自独立：无权限时只隐藏对应的列与倍率，页面其余部分照常 */
  const canCostView = computed(
    () => can('product:list:cost-view') || can('product:list:price-view')
  )
  const canFloorView = computed(
    () => can('product:list:floor-view') || can('product:list:price-view')
  )
  /** 单品详情在页内直接开抽屉，按接口权限控制入口；管理员始终可见 */
  const canSingleDetail = computed(
    () =>
      can('compass:analysis:product:view') ||
      (userStore.info.roles ?? []).includes('ROLE_ADMIN')
  )

  /** 警示类型筛选项（无成本/底价权限时不出现对应项） */
  const warningOptions = computed(() => {
    const list = [
      { code: 'OVER_BENCHMARK', key: 'overBenchmark' },
      { code: 'GAP', key: 'gap' },
      { code: 'STYLE_DIFF', key: 'styleDiff' }
    ]
    if (canCostView.value) list.splice(2, 0, { code: 'COST_RATIO', key: 'costRatio' })
    if (canFloorView.value) list.push({ code: 'FLOOR_RATIO', key: 'floorRatio' })
    return list
  })

  /** 五档定义：id 与后端等级一致 */
  const levels = [
    { id: 1, key: 'daily', payload: 'daily', prop: 'dailyPrice' },
    { id: 2, key: 'gold', payload: 'gold', prop: 'goldPrice' },
    { id: 3, key: 'platinum', payload: 'platinum', prop: 'platinumPrice' },
    { id: 4, key: 'super', payload: 'superPlatinum', prop: 'superPlatinumPrice' },
    { id: 5, key: 'special', payload: 'special', prop: 'specialPrice' }
  ] as const

  /** 平台对标价只有活动等级才有，日常活动没有对标价 */
  const benchmarkLevels = levels.filter((lv) => lv.id !== 1)

  /** 价格等级列背景色：与「唯品会活动计划」的活动等级标签同色系（整列浅底色，不动导入/导出表格） */
  const LEVEL_TAG_COLORS: Record<number, string> = {
    1: '#909399',
    2: '#e6a23c',
    3: '#409eff',
    4: '#e60012',
    5: '#67c23a'
  }

  const hexToRgba = (hex: string, alpha: number) => {
    const value = hex.replace('#', '')
    const r = parseInt(value.slice(0, 2), 16)
    const g = parseInt(value.slice(2, 4), 16)
    const b = parseInt(value.slice(4, 6), 16)
    return `rgba(${r}, ${g}, ${b}, ${alpha})`
  }

  const levelHeaderStyle = (level: number) => () => ({
    backgroundColor: hexToRgba(LEVEL_TAG_COLORS[level] || '#909399', 0.24)
  })

  const levelCellStyle = (level: number) => () => ({
    backgroundColor: hexToRgba(LEVEL_TAG_COLORS[level] || '#909399', 0.1)
  })

  /** 相邻档差比例（黄金相对日常 10%，其余 5%） */
  const STEP_FACTORS: Record<number, number> = { 2: 0.9, 3: 0.95, 4: 0.95, 5: 0.95 }
  const MIN_COST_RATIO = 1.8
  const MIN_FLOOR_RATIO = 0.95

  const loading = ref(false)
  const saving = ref(false)
  const downloading = ref(false)
  const rows = ref<VipPricePlanRow[]>([])
  const total = ref(0)
  const pageNum = ref(1)
  const pageSize = ref(50)
  const categories = ref<string[]>([])
  /** 服务端排序：默认按近7天款最高色销售额倒序，同款各色相邻 */
  const sortBy = ref('styleMaxSales7d')
  const sortOrder = ref('descending')
  const searchForm = ref<{
    osns: string[]
    msns: string[]
    /** 唯品会 MID / SPU-ID 批量筛选 */
    mids: string[]
    spuIds: string[]
    /** 三级分类：可多选，命中任意一个即保留 */
    category: string[]
    remark: string
    online?: 0 | 1
    salesAmountMin: number | null
    salesAmountMax: number | null
    styleSalesAmountMin: number | null
    styleSalesAmountMax: number | null
    /** 活动价格筛选：价格等级 + 区间（都可空） */
    priceLevel?: number
    priceMin: number | null
    priceMax: number | null
    /** 不参与活动等级：选中任一等级未参与即命中 */
    notJoinLevels: number[]
    /** 警示类型筛选：命中任意一个即保留 */
    warningCodes: string[]
  }>({
    osns: [],
    msns: [],
    mids: [],
    spuIds: [],
    category: [],
    remark: '',
    online: undefined,
    salesAmountMin: null,
    salesAmountMax: null,
    styleSalesAmountMin: null,
    styleSalesAmountMax: null,
    priceLevel: undefined,
    priceMin: null,
    priceMax: null,
    notJoinLevels: [],
    warningCodes: []
  })

  const tableWrapRef = ref<HTMLElement>()
  const { maxHeight } = useTableAutoHeight(tableWrapRef)

  /** 价格只显示有效小数位：整元不带 .00，85.50 显示为 85.5 */
  const money = (v?: number | null) =>
    v === null || v === undefined ? '-' : `¥${Number(v)}`
  /** 五档价格格内不重复带 ¥，避免整列符号过多 */
  const plain = (v?: number | null) =>
    v === null || v === undefined ? '-' : String(Number(v))
  const times = (v?: number | null) =>
    v === null || v === undefined ? '-' : `${Number(v).toFixed(2)}x`
  /** 自动计算（档差下调）的结果取整到元，向下取整，保证仍满足档差比例 */
  const floorYuan = (v: number) => Math.floor(v + 1e-9)

  const ratioOf = (row: VipPricePlanRow, level: number): VipPriceLevelRatio | undefined =>
    row.levelRatios?.find((r) => r.level === level)

  const levelName = (level?: number | null) => {
    const hit = levels.find((l) => l.id === level)
    return hit ? t(`page.productPricePlan.level.${hit.key}`) : '-'
  }

  /** 无成本 / 底价权限时，对应警示也不展示 */
  const visibleWarnings = (row: VipPricePlanRow) =>
    (row.warningItems || []).filter((item) => {
      if (item.code === 'COST_RATIO') return canCostView.value
      if (item.code === 'FLOOR_RATIO') return canFloorView.value
      return true
    })

  const warningType = (code: string) => {
    if (code === 'OVER_BENCHMARK' || code === 'GAP') return 'danger'
    if (code === 'COST_RATIO' || code === 'FLOOR_RATIO') return 'warning'
    return 'info'
  }

  const warningText = (code: string, levelIds: number[] = []) => {
    const names = (ids: number[]) => ids.map((id) => levelName(id)).join('、')
    /** 没有等级明细时不要留空括号，例如老数据里的「高于对标价（）」 */
    const text = (key: string, onlyKey: string) =>
      levelIds.length
        ? t(`page.productPricePlan.warn.${key}`, { levels: names(levelIds) })
        : t(`page.productPricePlan.warn.${onlyKey}`)
    if (code === 'OVER_BENCHMARK') return text('overBenchmark', 'overBenchmarkOnly')
    if (code === 'GAP') return text('gap', 'gapOnly')
    if (code === 'COST_RATIO') return text('costRatio', 'costRatioOnly')
    if (code === 'FLOOR_RATIO') return text('floorRatio', 'floorRatioOnly')
    if (code === 'STYLE_DIFF') return text('styleDiff', 'styleDiffOnly')
    return t('page.productPricePlan.warn.noBase')
  }

  /** 删除单条警示（仅本货号该条记录） */
  const removeWarning = async (row: VipPricePlanRow, item: VipPriceWarningItem) => {
    try {
      await deleteVipWarning(item.id)
      row.warningItems = (row.warningItems || []).filter((it) => it.id !== item.id)
      ElMessage.success(t('page.productPricePlan.warningDeleted'))
    } catch {
      ElMessage.error(t('page.productPricePlan.warningDeleteFailed'))
    }
  }

  /** 备注行内编辑 */
  const remarkEditingMsn = ref('')
  const remarkDraft = ref('')

  const startRemark = (row: VipPricePlanRow) => {
    remarkEditingMsn.value = row.msn
    remarkDraft.value = row.remark || ''
  }

  const saveRemark = async (row: VipPricePlanRow) => {
    if (remarkEditingMsn.value !== row.msn) return
    const next = remarkDraft.value.trim()
    if (next === (row.remark || '')) {
      remarkEditingMsn.value = ''
      return
    }
    remarkEditingMsn.value = ''
    try {
      await updateVipRemark(row.msn, next)
      row.remark = next
      ElMessage.success(t('page.productPricePlan.remarkSaved'))
    } catch {
      ElMessage.error(t('page.productPricePlan.remarkSaveFailed'))
    }
  }

  /** 备注筛选：自动完成候选（实时按当前输入取库内已有备注） */
  const fetchRemarkSuggestions = (keyword: string, cb: (arr: { value: string }[]) => void) => {
    const done = (arr: { value: string }[]) => cb(arr)
    if (!can('product:price-plan:view')) {
      done([])
      return
    }
    fetchVipRemarkOptions(keyword || '')
      .then((list) => done((list || []).map((value) => ({ value }))))
      .catch(() => done([]))
  }

  const loadCategories = async () => {
    try {
      categories.value = (await fetchVipPricePlanCategories()) || []
    } catch {
      categories.value = []
    }
  }

  const loadList = async () => {
    loading.value = true
    try {
      const res = await fetchVipPricePlanList({
        pageNum: pageNum.value,
        pageSize: pageSize.value,
        osns: searchForm.value.osns,
        msns: searchForm.value.msns,
        mids: searchForm.value.mids.length ? searchForm.value.mids : undefined,
        spuIds: searchForm.value.spuIds.length ? searchForm.value.spuIds : undefined,
        category: searchForm.value.category.length ? searchForm.value.category : undefined,
        remark: searchForm.value.remark || undefined,
        online: searchForm.value.online,
        salesAmountMin: searchForm.value.salesAmountMin ?? undefined,
        salesAmountMax: searchForm.value.salesAmountMax ?? undefined,
        styleSalesAmountMin: searchForm.value.styleSalesAmountMin ?? undefined,
        styleSalesAmountMax: searchForm.value.styleSalesAmountMax ?? undefined,
        priceLevel: searchForm.value.priceLevel,
        priceMin: searchForm.value.priceMin ?? undefined,
        priceMax: searchForm.value.priceMax ?? undefined,
        notJoinLevels: searchForm.value.notJoinLevels.length
          ? searchForm.value.notJoinLevels
          : undefined,
        warningCodes: searchForm.value.warningCodes.length
          ? searchForm.value.warningCodes
          : undefined,
        sortBy: sortBy.value,
        sortOrder: sortOrder.value
      })
      rows.value = res.records || []
      total.value = res.total || 0
    } finally {
      loading.value = false
    }
  }

  const onSearch = () => {
    pageNum.value = 1
    loadList()
  }

  const onReset = () => {
    searchForm.value = {
      osns: [],
      msns: [],
      mids: [],
      spuIds: [],
      category: [],
      remark: '',
      online: undefined,
      salesAmountMin: null,
      salesAmountMax: null,
      styleSalesAmountMin: null,
      styleSalesAmountMax: null,
      priceLevel: undefined,
      priceMin: null,
      priceMax: null,
      notJoinLevels: [],
      warningCodes: []
    }
    sortBy.value = 'styleMaxSales7d'
    sortOrder.value = 'descending'
    onSearch()
  }

  /** 表头排序：列排序交给服务端（数据量大，前端只排当前页会误导） */
  const onSortChange = ({ prop, order }: { prop: string; order: string | null }) => {
    sortBy.value = prop || 'styleMaxSales7d'
    sortOrder.value = order || 'descending'
    pageNum.value = 1
    loadList()
  }

  // ---------- 弹窗编辑 ----------
  type EditRow = {
    id: number
    key: string
    payload: string
    value: number | null
    benchmark: number | null
    costRatio: number | null
    floorRatio: number | null
    costBad: boolean
    floorBad: boolean
    issues: string[]
  }

  const editVisible = ref(false)
  const editRow = ref<VipPricePlanRow | null>(null)
  const editRows = ref<EditRow[]>([])
  /** 同款其他颜色：勾选后把本次价格一并写到选中货号 */
  const otherColors = ref<{ msn: string; color: string }[]>([])
  const applyToOthers = ref(false)
  const selectedOthers = ref<string[]>([])

  /** 勾选「保存到同款其他颜色」时默认全选，可再取消个别颜色 */
  const onApplyToggle = (checked: boolean | string | number) => {
    if (checked) selectedOthers.value = otherColors.value.map((item) => item.msn)
  }

  const loadOtherColors = async (osn?: string) => {    otherColors.value = []
    applyToOthers.value = false
    selectedOthers.value = []
    if (!osn) return
    try {
      const list = (await fetchVipStyleMsns(osn)) || []
      otherColors.value = list.filter((item) => item.msn !== editRow.value?.msn)
    } catch {
      otherColors.value = []
    }
  }

  const openEdit = (row: VipPricePlanRow) => {
    editRow.value = row
    editRows.value = levels.map((lv) => ({
      id: lv.id,
      key: lv.key,
      payload: lv.payload,
      value: ratioOf(row, lv.id)?.price ?? null,
      benchmark: ratioOf(row, lv.id)?.benchmark ?? null,
      costRatio: null,
      floorRatio: null,
      costBad: false,
      floorBad: false,
      issues: []
    }))
    editVisible.value = true
    recalc()
    loadOtherColors(row.osn)
  }

  /** 输入后：已填写的更高等级按档差自动下调（向下取整），再刷新倍率与提示 */
  const onPriceInput = () => {
    const prices = new Map<number, number | null>()
    editRows.value.forEach((r) => prices.set(r.id, r.value))

    let level = 2
    while (level <= 5) {
      const upper = prices.get(level - 1)
      const lower = prices.get(level)
      if (upper === null || upper === undefined || lower === null || lower === undefined) break
      const allowed = floorYuan(upper * STEP_FACTORS[level])
      if (lower > allowed) {
        prices.set(level, allowed)
        const target = editRows.value.find((r) => r.id === level)
        if (target) target.value = allowed
      }
      level++
    }
    recalc()
  }

  /** 刷新成本/底价倍率与本档提示（对标价取平台导入值） */
  const recalc = () => {
    const row = editRow.value
    if (!row) return
    const priceOf = (level: number) => editRows.value.find((r) => r.id === level)?.value ?? null

    editRows.value.forEach((r) => {
      const price = r.value
      r.costRatio =
        price !== null && price !== undefined && row.costPrice
          ? Number((price / row.costPrice).toFixed(2))
          : null
      r.floorRatio =
        price !== null && price !== undefined && row.floorPrice
          ? Number((price / row.floorPrice).toFixed(2))
          : null
      r.costBad = r.costRatio !== null && r.costRatio < MIN_COST_RATIO
      r.floorBad = r.floorRatio !== null && r.floorRatio < MIN_FLOOR_RATIO

      const issues: string[] = []
      if (price !== null && price !== undefined) {
        if (row.salePrice !== null && row.salePrice !== undefined && price > row.salePrice) {
          issues.push(t('page.productPricePlan.issue.overSale'))
        }
        if (r.benchmark !== null && r.benchmark !== undefined && price > r.benchmark) {
          issues.push(t('page.productPricePlan.issue.overBenchmark'))
        }
        const upper = priceOf(r.id - 1)
        if (r.id > 1 && upper !== null && upper !== undefined) {
          const allowed = floorYuan(upper * STEP_FACTORS[r.id])
          if (price > allowed) issues.push(t('page.productPricePlan.issue.gap'))
        }
        if (r.costBad && canCostView.value) issues.push(t('page.productPricePlan.issue.costRatio'))
        if (r.floorBad && canFloorView.value) issues.push(t('page.productPricePlan.issue.floorRatio'))
      }
      r.issues = issues
    })
  }

  const doSave = async () => {
    if (!editRow.value || saving.value) return
    const sale = editRow.value.salePrice
    if (sale !== null && sale !== undefined) {
      const over = editRows.value.filter(
        (r) => r.value !== null && r.value !== undefined && Number(r.value) > sale
      )
      if (over.length) {
        ElMessage.error(
          t('page.productPricePlan.overSaleSave', {
            sale: plain(sale),
            levels: over.map((r) => t(`page.productPricePlan.level.${r.key}`)).join('、')
          })
        )
        return
      }
    }
    const payload: VipPriceBatchPayload = {
      daily: null,
      gold: null,
      platinum: null,
      superPlatinum: null,
      special: null
    }
    type PriceField = 'daily' | 'gold' | 'platinum' | 'superPlatinum' | 'special'
    editRows.value.forEach((r) => {
      payload[r.payload as PriceField] =
        r.value === undefined || r.value === null ? null : Number(r.value)
    })
    if (applyToOthers.value && selectedOthers.value.length) {
      payload.targetMsns = [...selectedOthers.value]
    }
    saving.value = true
    try {
      await updateVipPrices(editRow.value.msn, payload)
      editVisible.value = false
      await loadList()
      ElMessage.success(t('page.productPricePlan.saved'))
    } catch (e: any) {
      ElMessage.error(e?.message || t('page.productPricePlan.saveFailed'))
    } finally {
      saving.value = false
    }
  }

  // ---------- 导出报名表 ----------
  type ReportType = 'prefer' | 'enjoy' | 'rush'

  const REPORT_LABEL_KEY: Record<ReportType, string> = {
    prefer: 'reportPrefer',
    enjoy: 'reportEnjoy',
    rush: 'reportRush'
  }
  const REPORT_FILE_KEY: Record<ReportType, string> = {
    prefer: 'filePrefer',
    enjoy: 'fileEnjoy',
    rush: 'fileRush'
  }

  const selectedRows = ref<VipPricePlanRow[]>([])
  const onSelectionChange = (rows: VipPricePlanRow[]) => {
    selectedRows.value = rows
  }

  /** 勾选行里的警示条数（批量删除用） */
  const selectedWarningCount = computed(() =>
    selectedRows.value.reduce((sum, row) => sum + visibleWarnings(row).length, 0)
  )

  const deletingWarnings = ref(false)
  const batchDeleteWarnings = async () => {
    const ids = selectedRows.value.flatMap((row) => visibleWarnings(row).map((it) => it.id))
    if (!ids.length) {
      ElMessage.warning(t('page.productPricePlan.noWarningSelected'))
      return
    }
    try {
      await ElMessageBox.confirm(
        t('page.productPricePlan.batchDeleteWarningConfirm', { count: ids.length }),
        t('page.productPricePlan.batchDeleteWarning'),
        { type: 'warning' }
      )
    } catch {
      return
    }
    deletingWarnings.value = true
    try {
      await deleteVipWarningsBatch(ids)
      ElMessage.success(t('page.productPricePlan.batchDeleteWarningDone', { count: ids.length }))
      await loadList()
    } catch (e: any) {
      ElMessage.error(e?.message || t('page.productPricePlan.warningDeleteFailed'))
    } finally {
      deletingWarnings.value = false
    }
  }

  /** 一键重建警示：勾选行或当前筛选结果，按现有口径重算一次 */
  const recalculating = ref(false)
  const onRecalcWarnings = async (scope: 'selected' | 'filtered') => {
    const msns = scope === 'selected' ? selectedRows.value.map((row) => row.msn) : []
    if (scope === 'selected' && !msns.length) {
      ElMessage.warning(t('page.productPricePlan.recalcNoSelected'))
      return
    }
    try {
      await ElMessageBox.confirm(
        scope === 'selected'
          ? t('page.productPricePlan.recalcSelectedConfirm', { count: msns.length })
          : t('page.productPricePlan.recalcFilteredConfirm', { count: total.value }),
        t('page.productPricePlan.recalcWarning'),
        { type: 'warning' }
      )
    } catch {
      return
    }
    recalculating.value = true
    try {
      const payload =
        scope === 'selected'
          ? { scope: 'selected' as const, msns }
          : {
              scope: 'filtered' as const,
              osns: searchForm.value.osns.length ? searchForm.value.osns : undefined,
              msns: searchForm.value.msns.length ? searchForm.value.msns : undefined,
              category: searchForm.value.category.length
                ? searchForm.value.category
                : undefined,
              online: searchForm.value.online,
              salesAmountMin: searchForm.value.salesAmountMin ?? undefined,
              salesAmountMax: searchForm.value.salesAmountMax ?? undefined,
              styleSalesAmountMin: searchForm.value.styleSalesAmountMin ?? undefined,
              styleSalesAmountMax: searchForm.value.styleSalesAmountMax ?? undefined,
              remark: searchForm.value.remark || undefined,
              priceLevel: searchForm.value.priceLevel,
              priceMin: searchForm.value.priceMin ?? undefined,
              priceMax: searchForm.value.priceMax ?? undefined,
              warningCodes: searchForm.value.warningCodes.length
                ? searchForm.value.warningCodes
                : undefined
            }
      const count = await recalcVipWarnings(payload)
      ElMessage.success(t('page.productPricePlan.recalcDone', { count }))
      await loadList()
    } catch (e: any) {
      ElMessage.error(e?.message || t('page.productPricePlan.recalcFailed'))
    } finally {
      recalculating.value = false
    }
  }

  const detailVisible = ref(false)
  const detailMsn = ref('')
  const detailOsn = ref('')

  /** 单品详情：页内直接打开抽屉，不再跳转罗盘单品分析页 */
  const openSingleDetail = (row: VipPricePlanRow) => {
    detailMsn.value = row.msn || ''
    detailOsn.value = row.osn || ''
    detailVisible.value = true
  }

  /** 预览：列表里所有有图的款，左右切换查看原图 */
  const previewVisible = ref(false)
  const previewIndex = ref(0)
  const previewRows = computed(() => rows.value.filter((row) => !!row.imageUrl))
  const previewUrls = computed(() =>
    previewRows.value.map((row) => resolveAssetUrl(row.imageUrl as string))
  )
  const previewCaption = computed(() => {
    const row = previewRows.value[previewIndex.value]
    if (!row) return ''
    const code = row.osn ? `${row.msn} / ${row.osn}` : row.msn
    return `${code}（${previewIndex.value + 1}/${previewRows.value.length}）`
  })

  const openPreview = (row: VipPricePlanRow) => {
    const index = previewRows.value.findIndex((item) => item.msn === row.msn)
    previewIndex.value = index >= 0 ? index : 0
    previewVisible.value = true
  }

  const onPreviewSwitch = (index: number) => {
    previewIndex.value = index
  }

  /** 平台对标价详情：只看点击的那个价格等级，对标活动并入同一描述列表 */
  const benchVisible = ref(false)
  const benchRow = ref<VipPricePlanRow | null>(null)
  const benchLevel = ref<number | null>(null)
  const openBenchmarkDetail = (row: VipPricePlanRow, level: number) => {
    benchRow.value = row
    benchLevel.value = level
    benchVisible.value = true
  }
  const benchCurrent = computed(() => {
    const row = benchRow.value
    const level = benchLevel.value
    if (!row || level === null) return null
    const ratio = ratioOf(row, level)
    const benchmark = ratio?.benchmark ?? null
    const price = ratio?.price ?? null
    const diff = price === null || benchmark === null ? null : price - benchmark
    return {
      level,
      price,
      benchmark,
      coefficient: ratio?.coefficient ?? null,
      diff,
      over: diff !== null && diff > 1e-9
    }
  })
  const diffText = (value: number | null) =>
    value === null ? '-' : `${value > 0 ? '+' : ''}${money(value)}`

  const exportVisible = ref(false)
  const exporting = ref(false)
  const exportForm = ref<{
    type: ReportType
    scope: 'all' | 'selected'
    level: number
    subLevel: number
  }>({ type: 'prefer', scope: 'all', level: 3, subLevel: 3 })

  const reportLabel = computed(() =>
    t(`page.productPricePlan.${REPORT_LABEL_KEY[exportForm.value.type]}`)
  )
  const levelLabel = computed(() =>
    exportForm.value.type === 'enjoy'
      ? t('page.productPricePlan.enjoyLevelLabel')
      : t('page.productPricePlan.priceLevelLabel')
  )
  const exportTip = computed(() => {
    if (exportForm.value.type === 'enjoy') {
      return t('page.productPricePlan.exportTipEnjoy')
    }
    if (exportForm.value.type === 'rush') {
      return t('page.productPricePlan.exportTipRush')
    }
    return t('page.productPricePlan.exportTipPrefer')
  })

  const openExport = (command: string | number | object) => {
    const type = command as ReportType
    exportForm.value = {
      type,
      scope: selectedRows.value.length ? 'selected' : 'all',
      level: type === 'prefer' ? 3 : 4,
      subLevel: 3
    }
    exportVisible.value = true
  }

  const doExport = async () => {
    if (exporting.value) return
    const form = exportForm.value
    if (form.scope === 'selected' && !selectedRows.value.length) {
      ElMessage.warning(t('page.productPricePlan.exportNoSelected'))
      return
    }
    if (form.scope === 'all' && total.value === 0) {
      ElMessage.warning(t('page.productPricePlan.exportEmpty'))
      return
    }
    if (form.type === 'enjoy' && form.subLevel >= form.level) {
      ElMessage.warning(t('page.productPricePlan.subLevelInvalid'))
      return
    }
    exporting.value = true
    try {
      const blob = await exportVipReport({
        type: form.type,
        level: form.level,
        subLevel: form.type === 'enjoy' ? form.subLevel : undefined,
        scope: form.scope,
        msns: form.scope === 'selected' ? selectedRows.value.map((row) => row.msn) : searchForm.value.msns,
        osns: form.scope === 'all' ? searchForm.value.osns : undefined,
        mids: form.scope === 'all' ? searchForm.value.mids : undefined,
        spuIds: form.scope === 'all' ? searchForm.value.spuIds : undefined,
        category:
          form.scope === 'all' && searchForm.value.category.length
            ? searchForm.value.category
            : undefined,
        remark: form.scope === 'all' ? searchForm.value.remark || undefined : undefined,
        online: form.scope === 'all' ? searchForm.value.online : undefined,
        salesAmountMin:
          form.scope === 'all' ? searchForm.value.salesAmountMin ?? undefined : undefined,
        salesAmountMax:
          form.scope === 'all' ? searchForm.value.salesAmountMax ?? undefined : undefined,
        styleSalesAmountMin:
          form.scope === 'all' ? searchForm.value.styleSalesAmountMin ?? undefined : undefined,
        styleSalesAmountMax:
          form.scope === 'all' ? searchForm.value.styleSalesAmountMax ?? undefined : undefined,
        priceLevel: form.scope === 'all' ? searchForm.value.priceLevel : undefined,
        priceMin: form.scope === 'all' ? searchForm.value.priceMin ?? undefined : undefined,
        priceMax: form.scope === 'all' ? searchForm.value.priceMax ?? undefined : undefined,
        notJoinLevels:
          form.scope === 'all' && searchForm.value.notJoinLevels.length
            ? searchForm.value.notJoinLevels
            : undefined,
        warningCodes:
          form.scope === 'all' && searchForm.value.warningCodes.length
            ? searchForm.value.warningCodes
            : undefined
      })
      const stamp = formatStamp(new Date())
      const fileName = `${t(`page.productPricePlan.${REPORT_FILE_KEY[form.type]}`)}-${stamp}.xlsx`
      const fileSaver = await import('file-saver')
      const saveAs = fileSaver.default || fileSaver.saveAs
      saveAs(blob, fileName)
      exportVisible.value = false
      ElMessage.success(t('page.productPricePlan.exportDone', { name: fileName }))
    } catch (e: any) {
      ElMessage.error(e?.message || t('page.productPricePlan.exportFailed'))
    } finally {
      exporting.value = false
    }
  }

  const formatStamp = (date: Date) => {
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}${pad(date.getHours())}${pad(date.getMinutes())}`
  }

  // ---------- 导出款式价格体系（勾选 / 全部） ----------
  const exportingPrices = ref(false)

  const onExportPrices = async (command: string | number | object) => {
    if (exportingPrices.value) return
    const scope = command === 'selected' ? 'selected' : 'all'
    if (scope === 'selected' && !selectedRows.value.length) {
      ElMessage.warning(t('page.productPricePlan.exportNoSelected'))
      return
    }
    exportingPrices.value = true
    try {
      const blob = await exportVipPriceSystem({
        scope,
        msns: scope === 'selected' ? selectedRows.value.map((row) => row.msn) : searchForm.value.msns,
        osns: scope === 'all' ? searchForm.value.osns : undefined,
        mids: scope === 'all' ? searchForm.value.mids : undefined,
        spuIds: scope === 'all' ? searchForm.value.spuIds : undefined,
        category:
          scope === 'all' && searchForm.value.category.length
            ? searchForm.value.category
            : undefined,
        remark: scope === 'all' ? searchForm.value.remark || undefined : undefined,
        online: scope === 'all' ? searchForm.value.online : undefined,
        salesAmountMin: scope === 'all' ? searchForm.value.salesAmountMin ?? undefined : undefined,
        salesAmountMax: scope === 'all' ? searchForm.value.salesAmountMax ?? undefined : undefined,
        styleSalesAmountMin:
          scope === 'all' ? searchForm.value.styleSalesAmountMin ?? undefined : undefined,
        styleSalesAmountMax:
          scope === 'all' ? searchForm.value.styleSalesAmountMax ?? undefined : undefined,
        priceLevel: scope === 'all' ? searchForm.value.priceLevel : undefined,
        priceMin: scope === 'all' ? searchForm.value.priceMin ?? undefined : undefined,
        priceMax: scope === 'all' ? searchForm.value.priceMax ?? undefined : undefined,
        notJoinLevels:
          scope === 'all' && searchForm.value.notJoinLevels.length
            ? searchForm.value.notJoinLevels
            : undefined,
        warningCodes:
          scope === 'all' && searchForm.value.warningCodes.length
            ? searchForm.value.warningCodes
            : undefined,
        sortBy: sortBy.value,
        sortOrder: sortOrder.value
      })
      const fileName = `${t('page.productPricePlan.filePrices')}-${formatStamp(new Date())}.xlsx`
      const fileSaver = await import('file-saver')
      const saveAs = fileSaver.default || fileSaver.saveAs
      saveAs(blob, fileName)
      ElMessage.success(t('page.productPricePlan.exportDone', { name: fileName }))
    } catch (e: any) {
      ElMessage.error(e?.message || t('page.productPricePlan.exportFailed'))
    } finally {
      exportingPrices.value = false
    }
  }

  // ---------- 价格体系方案文档 ----------
  const docVisible = ref(false)
  const docUrl = `${import.meta.env.BASE_URL}docs/price-system-2026.pdf`

  /** 下载：走 a[download]，保留中文文件名 */
  const downloadDoc = () => {
    const link = document.createElement('a')
    link.href = docUrl
    link.download = t('page.productPricePlan.docFileName')
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  // ---------- 导入 ----------
  const importVisible = ref(false)
  const importMode = ref<'plan' | 'benchmark'>('plan')
  const importing = ref(false)
  const importLevel = ref<number | null>(null)
  const pickedRaw = ref<File | null>(null)
  const pickedFile = ref<{ name: string; size: number } | null>(null)
  const importResult = ref<ProductPriceImportResult | null>(null)

  const openImport = (mode: 'plan' | 'benchmark') => {
    importMode.value = mode
    pickedRaw.value = null
    pickedFile.value = null
    importLevel.value = null
    importResult.value = null
    importing.value = false
    importVisible.value = true
  }

  const onPick = (file: File) => {
    pickedRaw.value = file
    pickedFile.value = { name: file.name, size: file.size }
    importResult.value = null
  }

  const onDownloadTemplate = async () => {
    if (downloading.value) return
    downloading.value = true
    try {
      const blob = await downloadVipPricePlanTemplate()
      const fileSaver = await import('file-saver')
      const saveAs = fileSaver.default || fileSaver.saveAs
      saveAs(blob, t('page.productPricePlan.templateFileName'))
      ElMessage.success(t('page.productPricePlan.templateDownloaded'))
    } catch (e: any) {
      ElMessage.error(e?.message || t('page.productPricePlan.templateFailed'))
    } finally {
      downloading.value = false
    }
  }

  const doImport = async () => {
    if (!pickedRaw.value || importing.value) return
    if (importMode.value === 'benchmark' && !importLevel.value) return
    importing.value = true
    try {
      const res =
        importMode.value === 'benchmark'
          ? await importVipPriceBenchmark(pickedRaw.value, importLevel.value as 2 | 3 | 4 | 5)
          : await importVipPricePlan(pickedRaw.value)
      importResult.value = res
      if (res.success) {
        ElMessage.success(res.message)
        importVisible.value = false
        onSearch()
      } else {
        ElMessage.warning(res.message)
      }
    } catch (e: any) {
      importResult.value = {
        success: false,
        message: e?.message || t('page.productPricePlan.importFailed')
      }
      ElMessage.error(importResult.value.message)
    } finally {
      importing.value = false
    }
  }

  onMounted(() => {
    loadCategories()
    loadList()
  })
</script>

<style lang="scss" scoped>
  .price-plan-page {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .name-cell {
    line-height: 1.5;
    word-break: break-all;
    white-space: normal;
  }

  .id-cell {
    display: flex;
    flex-direction: column;
    gap: 1px;
    line-height: 1.4;
  }

  .id-main {
    font-size: 14px;
    color: var(--el-text-color-primary);
  }

  .id-sub {
    font-size: 11px;
    color: var(--el-text-color-secondary);
    word-break: break-all;
  }

  .toolbar-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    align-items: center;

    :deep(.el-button + .el-button) {
      margin-left: 0;
    }
  }

  .product-cell {
    display: flex;
    gap: 10px;
    align-items: flex-start;
  }

  .product-info {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;

    .id-main,
    .id-sub {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  .open-product {
    margin-left: 10px;
    font-size: 13px;
  }

  .no-link {
    color: var(--el-text-color-placeholder);
  }

  .thumb--empty {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 12px;
    color: var(--el-text-color-placeholder);
    background: var(--el-fill-color-light);
  }

  .range-input {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .range-num {
    width: 96px;
  }

  .range-sep {
    color: var(--el-text-color-placeholder);
  }

  .warn-chip {
    height: auto;
    margin: 0;
    padding: 2px 6px;
    line-height: 1.4;
    white-space: normal;
    word-break: break-word;

    :deep(.el-tag__content) {
      white-space: normal;
      word-break: break-word;
    }
  }

  .warn-cell {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 6px;
    align-items: flex-start;
  }

  .remark-warn-cell {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .remark-line {
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 22px;

    :deep(.el-input) {
      width: 100%;
    }
  }

  .remark-text {
    font-size: 12px;
    color: var(--el-text-color-regular);
    word-break: break-word;

    &.is-empty {
      color: var(--el-text-color-placeholder);
    }
  }

  .remark-edit {
    padding: 0;
    height: auto;
    font-size: 12px;
  }

  .remark-filter {
    width: 176px;
  }

  .thumb {
    width: 52px;
    height: 66px;
    cursor: zoom-in;
    border-radius: var(--art-radius-sm);
  }

  .preview-caption {
    position: fixed;
    bottom: 28px;
    left: 50%;
    z-index: 3000;
    padding: 6px 14px;
    font-size: 13px;
    color: #fff;
    pointer-events: none;
    background: rgb(0 0 0 / 55%);
    border-radius: 14px;
    transform: translateX(-50%);
  }

  .no-img {
    font-size: 12px;
    color: var(--el-text-color-placeholder);
  }

  .price-cell {
    display: flex;
    flex-direction: column;
    gap: 1px;
    line-height: 1.35;
  }

  .price-main {
    font-size: 14px;
    font-weight: 600;
    color: var(--el-text-color-primary);

    &.is-over {
      color: var(--el-color-danger);
    }
  }

  .not-join {
    font-size: 12px;
    font-weight: 400;
    color: var(--el-text-color-placeholder);
  }

  .bench {
    font-size: 11px;
    color: var(--el-text-color-secondary);

    &--clickable {
      cursor: pointer;
      text-decoration: underline dotted;

      &:hover {
        color: var(--el-color-primary);
      }
    }
  }

  .bench-detail__head {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 10px;
  }

  .bench-detail__info {
    margin-bottom: 12px;

    :deep(.el-descriptions__label) {
      width: 150px;
      white-space: nowrap;
    }
  }

  .bench-detail__tip {
    margin-top: 10px;
    font-size: 12px;
    color: var(--el-text-color-placeholder);
  }

  .is-over {
    color: var(--el-color-danger);
    font-weight: 600;
  }

  .ratios {
    display: flex;
    gap: 8px;
    font-size: 11px;
    color: var(--el-text-color-secondary);

    .is-bad {
      color: var(--el-color-danger);
    }
  }

  .ok-text {
    font-size: 12px;
    color: var(--el-color-success);
  }

  .issue-text {
    font-size: 12px;
    color: var(--el-color-danger);
  }

  .is-bad {
    color: var(--el-color-danger);
  }

  .pager {
    display: flex;
    justify-content: flex-end;
    margin-top: 12px;
  }

  .mb-12 {
    margin-bottom: 12px;
  }

  .edit-head {
    display: flex;
    gap: 12px;
    align-items: center;
    font-size: 14px;
    font-weight: 600;
  }

  .head-name {
    font-weight: 400;
    color: var(--el-text-color-regular);
  }

  .edit-meta {
    margin: 6px 0 12px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .edit-table :deep(.el-input-number) {
    width: 100%;
  }

  .edit-tip {
    margin-top: 10px;
    font-size: 12px;
    line-height: 1.6;
    color: var(--el-text-color-secondary);
  }

  .edit-layout {
    display: flex;
    gap: 16px;
  }

  .edit-image {
    flex: 0 0 140px;
    display: flex;
    align-items: flex-start;
    justify-content: center;

    &__img {
      width: 140px;
      height: 186px;
      border-radius: var(--art-radius-sm);
      background: var(--el-fill-color-light);
    }

    &__empty {
      font-size: 12px;
      color: var(--el-text-color-placeholder);
    }
  }

  .edit-main {
    flex: 1;
    min-width: 0;
  }

  .edit-others {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
    margin-top: 12px;
    padding: 10px 12px;
    border-radius: var(--art-radius-sm);
    background: var(--el-fill-color-lighter);
  }

  .others-select {
    width: 320px;
  }

  .others-empty {
    font-size: 12px;
    color: var(--el-text-color-placeholder);
  }

  .import-level {
    display: flex;
    gap: 10px;
    align-items: center;
    margin-bottom: 12px;
  }

  .level-label {
    font-size: 13px;
    color: var(--el-text-color-regular);
  }

  .import-actions {
    display: flex;
    justify-content: flex-end;
    margin-top: 4px;
  }

  .importing {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 12px;
    font-size: 13px;
    color: var(--el-color-primary);
  }

  .result-panel {
    margin-top: 16px;
    padding: 12px 16px;
    border-radius: var(--art-radius-sm);

    &.is-ok {
      background: var(--el-color-success-light-9);
    }

    &.is-err {
      background: var(--el-color-danger-light-9);
    }
  }

  .result-title {
    margin-bottom: 8px;
    font-weight: 600;
  }

  .result-stats {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
    gap: 12px;
  }

  .stat {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .stat-label {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .stat-value {
    font-size: 20px;
    font-weight: 600;
  }

  .error-list {
    margin-top: 10px;
    max-height: 200px;
    overflow-y: auto;
  }

  .error-item {
    font-size: 12px;
    line-height: 1.6;
    color: var(--el-color-danger);
  }

</style>


