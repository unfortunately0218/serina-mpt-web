<template>
  <div class="qualification-page">
    <!-- 搜索 -->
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
        <ElFormItem :label="$t('page.productQualification.fabricRequired')">
          <ElSelect
            v-model="searchForm.fabricRequired"
            :placeholder="$t('page.common.all')"
            clearable
            style="width: 110px"
            @change="onFabricRequiredChange"
          >
            <ElOption :label="$t('page.productQualification.required')" :value="true" />
            <ElOption :label="$t('page.productQualification.notRequired')" :value="false" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem
          v-if="searchForm.fabricRequired === true"
          :label="$t('page.productQualification.fabricUploaded')"
        >
          <ElSelect
            v-model="searchForm.fabricUploaded"
            :placeholder="$t('page.common.all')"
            clearable
            style="width: 110px"
          >
            <ElOption :label="$t('page.productQualification.uploaded')" :value="true" />
            <ElOption :label="$t('page.productQualification.notUploaded')" :value="false" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" @click="onSearch">{{ $t('page.common.search') }}</ElButton>
          <ElButton @click="onReset">{{ $t('page.common.reset') }}</ElButton>
        </ElFormItem>
      </ElForm>
    </ElCard>

    <!-- 列表 -->
    <ElCard shadow="never">
            <ArtTableHeader
        :loading="loading"
        layout="refresh,size,fullscreen,columns,settings"
        @refresh="onSearch">
        <template #left>
<div class="toolbar">
        <ElSpace>
          <ElTag v-if="selectedRows.length" type="primary" effect="plain">
            {{ $t('page.productList.selectedCount', { count: selectedRows.length }) }}
          </ElTag>
          <ElButton
            v-if="canEdit"
            type="primary"
            @click="pickerVisible = true"
          >
            {{ $t('page.productQualification.addStyles') }}
          </ElButton>
          <ElDropdown
            v-if="canEdit"
            placement="bottom-start"
            trigger="click"
            :disabled="!selectedRows.length"
            @command="onBatchFabricCommand"
          >
            <ElButton :disabled="!selectedRows.length" :loading="batchSetting">
              {{ $t('page.productQualification.batchFabric') }}
              <ElIcon><ArrowDown /></ElIcon>
            </ElButton>
            <template #dropdown>
              <ElDropdownMenu>
                <ElDropdownItem command="on">
                  {{ $t('page.productQualification.setRequiredOn') }}
                </ElDropdownItem>
                <ElDropdownItem command="off">
                  {{ $t('page.productQualification.setRequiredOff') }}
                </ElDropdownItem>
                <ElDropdownItem command="files" divided>
                  {{ $t('page.productQualification.batchFabricFiles') }}
                </ElDropdownItem>
              </ElDropdownMenu>
            </template>
          </ElDropdown>
          <ElButton
            v-if="canExport"
            :disabled="!selectedRows.length"
            @click="openWordDialog"
          >
            {{ $t('page.productQualification.exportWord') }}
          </ElButton>
          <ElButton
            v-if="canExport"
            type="primary"
            plain
            :disabled="!selectedRows.length"
            :loading="exportingZip"
            @click="onExportZip"
          >
            {{ $t('page.productQualification.exportZip') }}
          </ElButton>
          <ElButton
            v-if="canDelete"
            type="danger"
            plain
            :disabled="!selectedRows.length"
            :loading="deletingQualification"
            @click="onBatchDeleteQualification"
          >
            {{ $t('page.productQualification.deleteQualification') }}
          </ElButton>
        </ElSpace>
      </div>
        </template>
</ArtTableHeader>

      <div ref="tableWrapRef">
        <ElTable
          v-loading="loading"
          :data="displayRows"
          border
          :max-height="maxHeight"
          :span-method="spanMethod"
        >
          <ElTableColumn width="45" align="center">
            <template #header>
              <ElCheckbox
                :model-value="allSelected"
                :indeterminate="someSelected"
                @change="(val) => onToggleAll(!!val)"
              />
            </template>
            <template #default="{ row }">
              <ElCheckbox
                v-if="row.rowspan > 0"
                :model-value="isSelected(row.item.product.osn)"
                @change="(val) => onToggleRow(row, !!val)"
              />
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.productList.productName')" min-width="320">
            <template #default="{ row }">
              <div class="product-cell">
                <ElImage
                  lazy
                  v-if="row.item.productThumb || row.item.productImage"
                  :src="row.item.productThumb || row.item.productImage"
                  :preview-src-list="[row.item.productImage || row.item.productThumb]"
                  preview-teleported
                  hide-on-click-modal
                  fit="cover"
                  class="cell-thumb cell-thumb--product"
                />
                <span v-else class="cell-thumb cell-thumb--product">
                  <span class="thumb-empty">-</span>
                </span>
                <div class="product-main">
                  <div class="product-name">{{ row.item.product.name }}</div>
                </div>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.productList.osn')" width="130">
            <template #default="{ row }">{{ row.item.product.osn }}</template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.productList.category')" width="110">
            <template #default="{ row }">{{ row.item.product.category }}</template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.productList.brand')" width="160">
            <template #default="{ row }">
              {{ row.item.product.brandName }}
              <ElTag class="brand-tag">{{ row.item.product.brandSn }}</ElTag>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.productQualification.reports')" min-width="280">
            <template #default="{ row }">
              <div v-if="row.report" class="report-line">
                <template v-if="row.report.storageKey">
                  <div
                    v-if="isPdfFile(row.report.url, row.report.fileName)"
                    class="cell-thumb"
                    @click="preview(row.report.url, row.report.fileName)"
                  >
                    <PdfThumb :url="row.report.url" :width="84" :height="84" />
                  </div>
                  <ElImage
                  lazy
                    v-else-if="isImageFile(row.report.url, row.report.fileName)"
                    :src="row.report.thumbUrl || row.report.url"
                    :preview-src-list="[row.report.url]"
                    preview-teleported
                    hide-on-click-modal
                    fit="cover"
                    class="cell-thumb"
                  />
                  <div
                    v-else
                    class="cell-thumb"
                    @click="preview(row.report.url, row.report.fileName)"
                  >
                    <span class="thumb-empty">
                      {{ fileExtLabel(row.report.fileName, row.report.url) }}
                    </span>
                  </div>
                </template>
                <div class="report-main">
                  <div class="report-line-top">
                    <ElTag size="small" type="primary" effect="plain" class="report-scope-tag">
                      {{ scopeText(row.report.colors, row.report.parts) }}
                    </ElTag>
                    <span
                      v-if="row.report.storageKey"
                      class="report-name"
                      :title="row.report.fileName"
                    >
                      {{ row.report.fileName }}
                    </span>
                    <ElButton
                      v-if="row.report.storageKey"
                      type="primary"
                      link
                      :loading="downloadingReportId === row.report.id"
                      @click.stop="onDownloadReport(row.report)"
                    >
                      {{ $t('page.common.download') }}
                    </ElButton>
                    <ElTag v-if="!row.report.storageKey" type="warning" effect="light">
                      {{ $t('page.productQualification.reportFileMissing') }}
                    </ElTag>
                  </div>
                  <div v-if="row.report.storageKey" class="report-meta">
                    {{ reportMeta(row.report) }}
                  </div>
                </div>
              </div>
              <ElTag v-else type="danger" effect="light">
                {{ $t('page.productQualification.reportMissing') }}
              </ElTag>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.productQualification.labels')" width="170" align="center">
            <template #default="{ row }">
              <div v-if="row.item.labels.length" class="thumb-stack">
                <template
                  v-for="item in row.item.labels.slice(0, 2)"
                  :key="item.id ?? item.storageKey"
                >
                  <div
                    v-if="isPdfFile(item.url, item.fileName)"
                    class="cell-thumb cell-thumb--sm"
                    @click="previewFile(item)"
                  >
                    <PdfThumb :url="item.url" :width="72" :height="72" />
                  </div>
                  <ElImage
                  lazy
                    v-else-if="isImageFile(item.url, item.fileName)"
                    :src="item.thumbUrl || item.url"
                    preview-teleported
                    hide-on-click-modal
                    fit="cover"
                    class="cell-thumb cell-thumb--sm"
                    @click="openFilePreview(row.item.labels, item)"
                  />
                  <div v-else class="cell-thumb cell-thumb--sm" @click="previewFile(item)">
                    <span class="thumb-empty">{{ fileExtLabel(item.fileName, item.url) }}</span>
                  </div>
                </template>
                <ElTag size="small" type="success" effect="plain">
                  {{
                    $t('page.productQualification.statsCount', { count: row.item.labels.length })
                  }}
                </ElTag>
                <ElTag v-if="row.item.labelAuto" size="small" type="info" effect="plain">
                  {{ $t('page.productQualification.autoLabel') }}
                </ElTag>
              </div>
              <span v-else class="muted">-</span>
            </template>
          </ElTableColumn>
          <ElTableColumn
            :label="$t('page.productQualification.fabricProof')"
            width="120"
            align="center"
          >
            <template #default="{ row }">
              <ElSwitch
                :model-value="row.item.fabricProofRequired"
                :loading="!!fabricLoading[row.item.product.osn]"
                @change="(val) => onRowToggleFabric(row.item, !!val)"
              />
            </template>
          </ElTableColumn>
          <ElTableColumn
            :label="$t('page.productQualification.fabricFiles')"
            width="170"
            align="center"
          >
            <template #default="{ row }">
              <div v-if="row.item.fabricFiles.length" class="thumb-stack">
                <div
                  v-if="isPdfFile(row.item.fabricFiles[0].url, row.item.fabricFiles[0].fileName)"
                  class="cell-thumb cell-thumb--sm"
                  @click="previewFile(row.item.fabricFiles[0])"
                >
                  <PdfThumb :url="row.item.fabricFiles[0].url" :width="72" :height="72" />
                </div>
                <ElImage
                  lazy
                  v-else-if="
                    isImageFile(row.item.fabricFiles[0].url, row.item.fabricFiles[0].fileName)
                  "
                  :src="row.item.fabricFiles[0].thumbUrl || row.item.fabricFiles[0].url"
                  preview-teleported
                  hide-on-click-modal
                  fit="contain"
                  class="cell-thumb cell-thumb--sm"
                  @click="openFilePreview(row.item.fabricFiles, row.item.fabricFiles[0])"
                />
                <div
                  v-else
                  class="cell-thumb cell-thumb--sm"
                  @click="previewFile(row.item.fabricFiles[0])"
                >
                  <span class="thumb-empty">
                    {{ fileExtLabel(row.item.fabricFiles[0].fileName) }}
                  </span>
                </div>
                <ElTag size="small" type="success" effect="plain">
                  {{
                    $t('page.productQualification.statsCount', {
                      count: row.item.fabricFiles.length
                    })
                  }}
                </ElTag>
              </div>
              <ElTag v-else-if="row.item.fabricProofRequired" type="danger" effect="light">
                {{ $t('page.productQualification.notUploaded') }}
              </ElTag>
              <span v-else class="muted">-</span>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="$t('page.common.action')" width="120" align="center">
            <template #default="{ row }">
              <ElButton type="primary" link @click="openDetail(row.item)">
                {{ $t('page.productQualification.manage') }}
              </ElButton>
              <ElButton
                v-if="canDelete"
                type="danger"
                link
                @click="removeQualification(row.item.product.osn)"
              >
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

    <!-- 资质编辑弹窗 -->
    <ElDialog
      v-model="drawerVisible"
      :title="drawerTitle"
      width="960px"
      append-to-body
      destroy-on-close
      class="qualification-edit-dialog"
    >
      <div v-loading="detailLoading" class="detail detail--dialog">
        <template v-if="detail">
          <div v-if="uploadingKind" class="upload-progress">
            <span>{{ uploadPhaseText }}</span>
            <ElProgress :percentage="uploadPercent" style="flex: 1" />
          </div>

          <!-- 面料成分证明 -->
          <ElCard shadow="never" class="section">
            <div class="section-head">
              <div>
                <div class="section-title">{{ $t('page.productQualification.fabricProof') }}</div>
                <div class="section-hint">{{ $t('page.productQualification.fabricHint') }}</div>
              </div>
              <ElSwitch
                :model-value="detail.fabricProofRequired"
                @change="(val) => onDetailToggleFabric(!!val)"
              />
            </div>
            <div class="section-body">
              <div class="add-row">
                <ElButton
                  v-if="canEdit"
                  type="primary"
                  plain
                  :loading="uploadingKind === 'fabric'"
                  :disabled="!!uploadingKind && uploadingKind !== 'fabric'"
                  @click="pickFiles('fabric')"
                >
                  {{ $t('page.productQualification.addFabric') }}
                </ElButton>
              </div>
              <div v-if="detail.fabricFiles.length" class="file-list">
                <div
                  v-for="item in detail.fabricFiles"
                  :key="item.id ?? item.storageKey"
                  class="file-row"
                >
                  <ElImage
                  lazy
                    v-if="isImageFile(item.url, item.fileName)"
                    :src="item.thumbUrl || item.url"
                    preview-teleported
                    hide-on-click-modal
                    fit="contain"
                    class="file-thumb"
                    @click="openFilePreview(detail.fabricFiles, item)"
                  />
                  <div v-else class="file-thumb" @click="previewFile(item)">
                    <PdfThumb
                      v-if="isPdfFile(item.url, item.fileName)"
                      :url="item.url"
                      :width="72"
                      :height="72"
                    />
                    <span v-else class="thumb-empty">
                      {{ fileExtLabel(item.fileName, item.url) }}
                    </span>
                  </div>
                  <div class="file-main">
                    <div class="file-name">{{ item.fileName }}</div>
                    <div class="file-meta">
                      {{ formatSize(item.fileSize) }} ·
                      {{ formatDateTime(item.createTime) }}
                    </div>
                  </div>
                  <ElButton type="primary" link @click="openFilePreview(detail.fabricFiles, item)">
                    {{ $t('page.common.preview') }}
                  </ElButton>
                  <ElButton v-if="canDelete" type="danger" link @click="removeFabric(item)">
                    {{ $t('page.common.delete') }}
                  </ElButton>
                </div>
              </div>
              <ElEmpty
                v-else
                :description="$t('page.productQualification.noFabricFiles')"
                :image-size="70"
              />
            </div>
          </ElCard>

          <!-- 质检报告 -->
          <ElCard shadow="never" class="section">
            <div class="section-head">
              <div>
                <div class="section-title">{{ $t('page.productQualification.reports') }}</div>
                <div class="section-hint">{{ $t('page.productQualification.reportsHint') }}</div>
              </div>
              <div class="section-actions">
                <ElButton v-if="canEdit" type="primary" plain @click="openReportUpload">
                  {{ $t('page.productQualification.addReport') }}
                </ElButton>
              </div>
            </div>
            <div class="section-body">
              <div v-if="reportGroups.length" class="report-groups">
                <div v-for="group in reportGroups" :key="group.key" class="report-group">
                  <div class="report-group__head">
                    <ElTag type="primary" effect="plain">
                      {{ group.material ? `${group.label} · ${group.material}` : group.label }}
                    </ElTag>
                    <span class="muted">
                      {{
                        $t('page.productQualification.statsCount', { count: group.items.length })
                      }}
                    </span>
                  </div>
                  <div v-for="item in group.items" :key="item.id" class="file-row">
                    <template v-if="item.storageKey">
                      <ElImage
                  lazy
                        v-if="isImageFile(item.url, item.fileName)"
                        :src="item.thumbUrl || item.url"
                        :preview-src-list="[item.url]"
                        preview-teleported
                        hide-on-click-modal
                        fit="cover"
                        class="file-thumb"
                      />
                      <div v-else class="file-thumb" @click="previewFile(item)">
                        <PdfThumb
                          v-if="isPdfFile(item.url, item.fileName)"
                          :url="item.url"
                          :width="72"
                          :height="72"
                        />
                        <span v-else class="thumb-empty">
                          {{ fileExtLabel(item.fileName, item.url) }}
                        </span>
                      </div>
                    </template>
                    <div v-else class="file-thumb">
                      <span class="thumb-empty">-</span>
                    </div>
                    <div class="file-main">
                      <div v-if="item.storageKey" class="file-name">{{ item.fileName }}</div>
                      <ElTag v-else type="warning" effect="light">{{
                        $t('page.productQualification.reportFileMissing')
                      }}</ElTag>
                      <div v-if="item.material || item.reportNo" class="file-meta">
                        {{ reportMeta(item) }}
                      </div>
                      <div v-if="item.storageKey" class="file-meta">
                        {{ formatSize(item.fileSize) }} ·
                        {{ formatDateTime(item.createTime) }}
                      </div>
                    </div>
                    <ElButton
                      v-if="item.storageKey"
                      type="primary"
                      link
                      @click="preview(item.url, item.fileName)"
                    >
                      {{ $t('page.common.preview') }}
                    </ElButton>
                    <ElButton
                      v-if="item.storageKey"
                      type="primary"
                      link
                      :loading="downloadingReportId === item.id"
                      @click="onDownloadReport(item)"
                    >
                      {{ $t('page.common.download') }}
                    </ElButton>
                    <ElButton v-if="canEdit" type="primary" link @click="openMetaEdit(item)">
                      {{ $t('page.productQualification.editReport') }}
                    </ElButton>
                    <ElButton v-if="canDelete" type="danger" link @click="removeReport(item)">
                      {{ $t('page.common.delete') }}
                    </ElButton>
                  </div>
                </div>
              </div>
              <ElEmpty
                v-else
                :description="$t('page.productQualification.noReports')"
                :image-size="70"
              />
            </div>
          </ElCard>

          <!-- 标签图 -->
          <ElCard shadow="never" class="section">
            <div class="section-head">
              <div>
                <div class="section-title">{{ $t('page.productQualification.labels') }}</div>
                <div class="section-hint">{{ $t('page.productQualification.labelsHint') }}</div>
              </div>
              <ElButton
                v-if="canEdit"
                type="primary"
                plain
                :loading="uploadingKind === 'label'"
                :disabled="!!uploadingKind && uploadingKind !== 'label'"
                @click="pickFiles('label')"
              >
                {{ $t('page.productQualification.addLabel') }}
              </ElButton>
            </div>
            <div class="section-body">
              <div v-if="labelsAuto" class="auto-label-hint">
                {{ $t('page.productQualification.autoLabelsHint') }}
              </div>
              <div v-if="detail.labels.length" class="label-grid">
                <div
                  v-for="item in detail.labels"
                  :key="item.id ?? item.storageKey"
                  class="label-card"
                >
                  <ElImage
                  lazy
                    :src="item.thumbUrl || item.url"
                    preview-teleported
                    hide-on-click-modal
                    fit="contain"
                    class="label-img"
                    @click="openFilePreview(detail.labels, item)"
                  />
                  <div class="label-name">{{ item.fileName }}</div>
                  <ElTag v-if="item.auto" size="small" type="info" effect="plain">
                    {{ $t('page.productQualification.autoLabel') }}
                  </ElTag>
                  <ElButton v-else-if="canDelete" type="danger" link @click="removeLabel(item)">
                    {{ $t('page.common.delete') }}
                  </ElButton>
                </div>
              </div>
              <ElEmpty
                v-else
                :description="$t('page.productQualification.noLabels')"
                :image-size="70"
              />
            </div>
          </ElCard>
        </template>
      </div>
    </ElDialog>

    <!-- 盖章模板导出 -->
    <ElDialog
      v-model="wordVisible"
      :title="$t('page.productQualification.wordDialogTitle')"
      width="560px"
    >
      <ElForm label-width="96px">
        <ElFormItem :label="$t('page.productQualification.companyName')">
          <ElInput
            v-model="wordCompany"
            :placeholder="$t('page.productQualification.companyNamePlaceholder')"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.productQualification.brandName')">
          <ElInput
            v-model="wordBrand"
            :placeholder="$t('page.productQualification.brandNamePlaceholder')"
          />
        </ElFormItem>
        <ElFormItem>
          <div class="word-hint">{{ $t('page.productQualification.wordHint') }}</div>
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="wordVisible = false">{{ $t('page.common.cancel') }}</ElButton>
        <ElButton type="primary" :loading="exportingWord" @click="onExportWord">
          {{ $t('page.common.export') }}
        </ElButton>
      </template>
    </ElDialog>

    <!-- 批量修改证明文件 -->
    <ElDialog
      v-model="fabricBatchVisible"
      :title="$t('page.productQualification.batchFabricFiles')"
      width="560px"
      append-to-body
      destroy-on-close
    >
      <div class="batch-fabric">
        <div class="batch-fabric__scope">
          {{ $t('page.productQualification.batchFabricScope', { count: selectedRows.length }) }}
        </div>
        <div class="batch-fabric__files">
          <ElButton plain @click="pickBatchFabricFiles">
            {{ $t('page.productQualification.chooseFiles') }}
          </ElButton>
          <span class="batch-fabric__count">
            {{ $t('page.productQualification.filesChosen', { count: batchFabricFiles.length }) }}
          </span>
        </div>
        <div v-if="batchFabricFiles.length" class="batch-fabric__list">
          <div v-for="(file, index) in batchFabricFiles" :key="index" class="batch-fabric__item">
            <span class="batch-fabric__name" :title="file.name">
              {{ file.name }} · {{ formatSize(file.size) }}
            </span>
            <ElButton type="danger" link @click="batchFabricFiles.splice(index, 1)">
              {{ $t('page.common.delete') }}
            </ElButton>
          </div>
        </div>
        <div class="batch-fabric__overwrite">
          <ElSwitch v-model="batchFabricOverwrite" />
          <div>
            <div>{{ $t('page.productQualification.overwriteFabricFiles') }}</div>
            <div class="batch-fabric__hint">
              {{ $t('page.productQualification.overwriteFabricFilesHint') }}
            </div>
          </div>
        </div>
        <ElProgress v-if="batchFabricUploading" :percentage="uploadPercent" />
        <div v-if="batchFabricUploading" class="upload-phase">{{ uploadPhaseText }}</div>
      </div>
      <template #footer>
        <ElButton @click="fabricBatchVisible = false">{{ $t('page.common.cancel') }}</ElButton>
        <ElButton type="primary" :loading="batchFabricUploading" @click="onBatchFabricUpload">
          {{ $t('page.productQualification.bindConfirm') }}
        </ElButton>
      </template>
    </ElDialog>

    <ElDialog
      v-model="reportUploadVisible"
      :title="$t('page.productQualification.addReportTitle')"
      width="560px"
      append-to-body
      destroy-on-close
    >
      <ElForm label-width="112px">
        <ElFormItem :label="$t('page.productQualification.reportColor')">
          <ElSelect
            v-model="reportColors"
            multiple
            filterable
            clearable
            collapse-tags
            collapse-tags-tooltip
            :placeholder="$t('page.productQualification.allColors')"
            style="width: 100%"
          >
            <ElOption
              v-for="color in detail?.colors || []"
              :key="color"
              :label="color"
              :value="color"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.productQualification.reportPart')">
          <ElSelect
            v-model="reportParts"
            multiple
            filterable
            allow-create
            default-first-option
            clearable
            collapse-tags
            collapse-tags-tooltip
            :placeholder="$t('page.productQualification.partPlaceholder')"
            style="width: 100%"
          >
            <ElOption
              v-for="part in detail?.partOptions || []"
              :key="part"
              :label="part"
              :value="part"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.productQualification.material')">
          <ElAutocomplete
            v-model="reportMaterial"
            :fetch-suggestions="searchMaterials"
            :placeholder="$t('page.productQualification.materialPlaceholder')"
            clearable
            style="width: 100%"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.productQualification.reportFile')">
          <div class="upload-pick">
            <ElButton
              plain
              :disabled="uploadingKind === 'report' || preparingReportFiles"
              @click="pickReportFiles"
            >
              {{ $t('page.productQualification.chooseFiles') }}
            </ElButton>
            <ElButton
              plain
              :disabled="uploadingKind === 'report' || preparingReportFiles"
              @click="openBindReport"
            >
              {{ $t('page.productQualification.chooseFromLibrary') }}
            </ElButton>
            <span v-if="pendingReportFiles.length + pendingLibraryReports.length" class="muted">
              {{
                $t('page.productQualification.filesChosen', {
                  count: pendingReportFiles.length + pendingLibraryReports.length
                })
              }}
            </span>
          </div>
          <div
            v-if="pendingReportFiles.length || pendingLibraryReports.length"
            class="pending-files"
          >
            <div v-for="(item, index) in pendingReportFiles" :key="item.uid" class="pending-file">
              <ElIcon class="pending-file__icon"><Document /></ElIcon>
              <span class="pending-file__name">{{ item.file.name }}</span>
              <span v-if="item.uploading" class="pending-file__status">
                <ElIcon class="is-loading"><Loading /></ElIcon>
                {{ $t('page.productQualification.reportUploading') }}
              </span>
              <span v-else-if="item.uploadFailed" class="pending-file__status is-error">
                {{ $t('page.productQualification.reportUploadFailed') }}
              </span>
              <span v-else-if="item.detectFailed" class="pending-file__status is-warning">
                {{ $t('page.productQualification.reportNoDetectFailed') }}
              </span>
              <ElButton
                type="danger"
                link
                :disabled="uploadingKind === 'report'"
                @click="pendingReportFiles.splice(index, 1)"
              >
                {{ $t('page.common.delete') }}
              </ElButton>
            </div>
            <div
              v-for="(report, index) in pendingLibraryReports"
              :key="report.storageKey"
              class="pending-file"
            >
              <ElIcon class="pending-file__icon"><Document /></ElIcon>
              <span class="pending-file__name">{{ report.fileName }}</span>
              <ElTag size="small" type="info" effect="plain">
                {{ $t('page.productQualification.fromLibrary') }}
              </ElTag>
              <ElButton
                type="danger"
                link
                :disabled="uploadingKind === 'report'"
                @click="pendingLibraryReports.splice(index, 1)"
              >
                {{ $t('page.common.delete') }}
              </ElButton>
            </div>
          </div>
          <div class="field-hint">
            {{ $t('page.productQualification.reportFileOptionalHint') }}
          </div>
        </ElFormItem>
        <ElFormItem :label="$t('page.productQualification.reportNo')">
          <ElInput
            v-model="reportNo"
            :placeholder="
              detectingReportNo
                ? $t('page.productQualification.reportNoReading')
                : $t('page.productQualification.reportNoPlaceholder')
            "
            clearable
          >
            <template v-if="detectingReportNo" #suffix>
              <ElIcon class="is-loading"><Loading /></ElIcon>
            </template>
          </ElInput>
        </ElFormItem>
      </ElForm>

      <template #footer>
        <ElButton :disabled="uploadingKind === 'report'" @click="reportUploadVisible = false">
          {{ $t('page.common.cancel') }}
        </ElButton>
        <ElButton
          type="primary"
          :loading="uploadingKind === 'report'"
          :disabled="preparingReportFiles"
          @click="submitReportUpload"
        >
          {{ $t('page.productQualification.addReport') }}
        </ElButton>
      </template>
    </ElDialog>

    <BindReportDialog
      v-model:visible="bindVisible"
      :colors="detail?.colors || []"
      :part-options="detail?.partOptions || []"
      :initial-colors="reportColors"
      :initial-parts="reportParts"
      :replace-mode="bindReplaceMode"
      :pick-mode="bindPickMode"
      @confirm="onBindConfirm"
    />

    <ProductPickerDialog v-model:visible="pickerVisible" @joined="onStylesJoined" />

    <ElDialog
      v-model="metaEditVisible"
      :title="$t('page.productQualification.editReportTitle')"
      width="520px"
      append-to-body
      destroy-on-close
    >
      <ElForm label-width="112px">
        <ElFormItem :label="$t('page.productQualification.reportColor')">
          <ElSelect
            v-model="metaForm.colors"
            multiple
            filterable
            clearable
            collapse-tags
            collapse-tags-tooltip
            :placeholder="$t('page.productQualification.allColors')"
            style="width: 100%"
          >
            <ElOption
              v-for="color in detail?.colors || []"
              :key="color"
              :label="color"
              :value="color"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.productQualification.reportPart')">
          <ElSelect
            v-model="metaForm.parts"
            multiple
            filterable
            allow-create
            default-first-option
            clearable
            collapse-tags
            collapse-tags-tooltip
            :placeholder="$t('page.productQualification.allParts')"
            style="width: 100%"
          >
            <ElOption
              v-for="part in detail?.partOptions || []"
              :key="part"
              :label="part"
              :value="part"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="$t('page.productQualification.material')">
          <ElAutocomplete
            v-model="metaForm.material"
            :fetch-suggestions="searchMaterials"
            clearable
            :placeholder="$t('page.productQualification.materialPlaceholder')"
          />
        </ElFormItem>
        <ElFormItem :label="$t('page.productQualification.reportNo')">
          <ElInput
            v-model="metaForm.reportNo"
            clearable
            :placeholder="
              metaDetecting
                ? $t('page.productQualification.reportNoReading')
                : $t('page.productQualification.reportNoPlaceholder')
            "
          >
            <template v-if="metaDetecting" #suffix>
              <ElIcon class="is-loading"><Loading /></ElIcon>
            </template>
          </ElInput>
        </ElFormItem>
        <ElFormItem :label="$t('page.productQualification.reportFile')">
          <div class="meta-file-row">
            <span v-if="metaFile?.fileName || metaFileName" class="meta-file">
              {{ metaFile?.fileName || metaFileName }}
            </span>
            <ElTag v-else type="warning" effect="light">
              {{ $t('page.productQualification.reportFileMissing') }}
            </ElTag>
            <ElButton link type="primary" :disabled="metaUploading" @click="reuploadMetaFile">
              {{ $t('page.productQualification.reuploadFile') }}
            </ElButton>
            <ElButton link type="primary" :disabled="metaUploading" @click="openLibraryReplace">
              {{ $t('page.productQualification.replaceFromLibrary') }}
            </ElButton>
          </div>
          <ElProgress
            v-if="metaUploading"
            :percentage="metaUploadPercent"
            style="width: 100%; margin-top: 4px"
          />
          <div v-if="metaUploading" class="upload-phase">{{ metaPhaseText }}</div>
        </ElFormItem>
        <div class="meta-hint">{{ $t('page.productQualification.editMetaHint') }}</div>
      </ElForm>

      <template #footer>
        <ElButton @click="metaEditVisible = false">{{ $t('page.common.cancel') }}</ElButton>
        <ElButton type="primary" :loading="metaEditSaving" @click="saveMetaEdit">
          {{ $t('page.common.confirm') }}
        </ElButton>
      </template>
    </ElDialog>

    <!-- 文件预览：图片走 Element 图片预览（多图可左右切换），PDF 用 pdf.js，Office 文档站内渲染 -->
    <ElDialog
      v-if="previewKind === 'other'"
      v-model="previewVisible"
      :title="previewName || $t('page.common.preview')"
      width="420px"
      append-to-body
      destroy-on-close
    >
      <div class="preview-other">
        <ElButton type="primary" plain @click="openInNewTab(previewUrl)">
          {{ $t('page.productQualification.openInNewTab') }}
        </ElButton>
      </div>
    </ElDialog>

    <OfficePreviewDialog
      v-if="previewKind === 'office'"
      v-model="previewVisible"
      :url="previewUrl"
      :file-name="previewName"
    />

    <PdfPreviewDialog
      v-if="previewKind === 'pdf'"
      v-model="previewVisible"
      :url="previewUrl"
      :file-name="previewName"
    />

    <ElImageViewer
      v-if="viewerVisible"
      :url-list="viewerList"
      :initial-index="viewerIndex"
      hide-on-click-modal
      teleported
      @close="viewerVisible = false"
    />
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
    ElCheckbox,
    ElSpace,
    ElTable,
    ElTableColumn,
    ElTag,
    ElSwitch,
    ElPagination,
    ElDialog,
    ElProgress,
    ElImage,
    ElImageViewer,
    ElAutocomplete,
    ElEmpty,
    ElMessage,
    ElMessageBox,
    ElDropdown,
    ElDropdownMenu,
    ElDropdownItem,
    ElIcon
  } from 'element-plus'
  import { ArrowDown, Document, Loading } from '@element-plus/icons-vue'
  import { useI18n } from 'vue-i18n'
  import {
    fetchQualificationList,
    fetchQualificationDetail,
    addQualificationReports,
    addQualificationLabels,
    addQualificationFabricFiles,
    batchQualificationFabricFiles,
    deleteQualifications,
    deleteQualificationReport,
    downloadQualificationReport,
    updateQualificationReportMeta,
    deleteQualificationLabel,
    deleteQualificationFabricFile,
    detectQualificationReportNo,
    setQualificationFabricRequired,
    exportQualificationWord,
    exportQualificationReportPackage,
    type QualificationListItemVO,
    type QualificationDetailVO,
    type QualificationFileDTO,
    type QualificationFileVO,
    type QualificationListParams,
    type QualificationReportVO
  } from '@/api/productQualification'
  import { fetchProductBrands, fetchProductCategories, type ProductBrand } from '@/api/product'
  import { resolveAssetUrl } from '@/utils/asset'
  import { uploadByChunks } from '@/utils/chunkUpload'
  import type { ChunkUploadPhase } from '@/utils/chunkUpload'
  import { useTableAutoHeight } from '@/hooks/core/useTableAutoHeight'
  import { usePermission } from '@/hooks/core/usePermission'
  import BatchSearchInput from '@/components/business/batch-search-input.vue'
  import BindReportDialog from './modules/bind-report-dialog.vue'
  import ProductPickerDialog from './modules/product-picker-dialog.vue'
  import PdfThumb from './modules/pdf-thumb.vue'
  import PdfPreviewDialog from './modules/pdf-preview-dialog.vue'
  import OfficePreviewDialog from './modules/office-preview-dialog.vue'

  import ArtTableHeader from '@/components/core/tables/art-table-header/index.vue'
  defineOptions({ name: 'ProductQualification' })

  const { t } = useI18n()
  const { hasPermission } = usePermission()
  const canEdit = computed(() => hasPermission('product:qualification:edit'))
  const canDelete = computed(() => hasPermission('product:qualification:delete'))
  const canExport = computed(() => hasPermission('product:qualification:export'))

  const WORD_COMPANY_KEY = 'qualification:word-company'
  const WORD_BRAND_KEY = 'qualification:word-brand'

  // ====================== 列表 ======================

  const loading = ref(false)
  const rows = ref<QualificationListItemVO[]>([])
  const total = ref(0)
  const pageNum = ref(1)
  const pageSize = ref(10)
  const selectedRows = ref<QualificationListItemVO[]>([])
  const pickerVisible = ref(false)
  const tableWrapRef = ref<HTMLElement>()
  const { maxHeight, recompute: recomputeTable } = useTableAutoHeight(tableWrapRef)

  /** 列表展示行：一款多份报告时按报告拆行，其余列由 span-method 跨行合并 */
  interface QualificationDisplayRow {
    key: string
    item: QualificationListItemVO
    report?: QualificationReportVO
    rowspan: number
  }

  const REPORT_COLUMN_INDEX = 5

  const displayRows = computed<QualificationDisplayRow[]>(() => {
    const list: QualificationDisplayRow[] = []
    rows.value.forEach((item) => {
      const reports = item.reports || []
      if (!reports.length) {
        list.push({ key: item.product.osn, item, rowspan: 1 })
        return
      }
      reports.forEach((report, index) => {
        list.push({
          key: `${item.product.osn}-${report.id ?? index}`,
          item,
          report,
          rowspan: index === 0 ? reports.length : 0
        })
      })
    })
    return list
  })

  const spanMethod = ({
    row,
    columnIndex
  }: {
    row: QualificationDisplayRow
    columnIndex: number
  }): number[] => {
    if (columnIndex === REPORT_COLUMN_INDEX) return [1, 1]
    return row.rowspan > 0 ? [row.rowspan, 1] : [0, 0]
  }

  interface SearchForm {
    name?: string
    osn: string[]
    category: string[]
    brandSn: string[]
    fabricRequired?: boolean | null
    fabricUploaded?: boolean | null
  }

  const createEmptySearch = (): SearchForm => ({
    osn: [],
    category: [],
    brandSn: [],
    fabricRequired: null,
    fabricUploaded: null
  })

  const searchForm = ref<SearchForm>(createEmptySearch())
  const brandOptions = ref<ProductBrand[]>([])
  const categoryOptions = ref<string[]>([])

  const loadFilterOptions = async () => {
    const [brands, categories] = await Promise.allSettled([
      fetchProductBrands(),
      fetchProductCategories()
    ])
    if (brands.status === 'fulfilled') brandOptions.value = brands.value || []
    if (categories.status === 'fulfilled') categoryOptions.value = categories.value || []
  }

  const cleanSearch = (): QualificationListParams => {
    const s = searchForm.value
    const out: QualificationListParams = {}
    if (s.name?.trim()) out.name = s.name.trim()
    if (s.osn?.length) out.osn = s.osn
    if (s.category?.length) out.category = s.category
    if (s.brandSn?.length) out.brandSn = s.brandSn
    if (s.fabricRequired === true || s.fabricRequired === false) {
      out.fabricRequired = s.fabricRequired
    }
    if (s.fabricRequired === true && (s.fabricUploaded === true || s.fabricUploaded === false)) {
      out.fabricUploaded = s.fabricUploaded
    }
    return out
  }

  /** 后端存储返回相对 /uploads 地址，统一按 API 源解析，避免按页面域名请求 */
  const resolveFileAsset = <T extends { url?: string; thumbUrl?: string }>(file: T): T => {
    if (file.url) file.url = resolveAssetUrl(file.url)
    if (file.thumbUrl) file.thumbUrl = resolveAssetUrl(file.thumbUrl)
    return file
  }

  const resolveListItemAssets = (item: QualificationListItemVO): QualificationListItemVO => {
    item.productThumb = resolveAssetUrl(item.productThumb)
    item.productImage = resolveAssetUrl(item.productImage)
    item.reports?.forEach(resolveFileAsset)
    item.labels?.forEach(resolveFileAsset)
    item.fabricFiles?.forEach(resolveFileAsset)
    return item
  }

  const loadList = async () => {
    loading.value = true
    try {
      const res = await fetchQualificationList({
        pageNum: pageNum.value,
        pageSize: pageSize.value,
        ...cleanSearch()
      })
      rows.value = (res.records || []).map(resolveListItemAssets)
      total.value = res.total || 0
      selectedRows.value = []
    } finally {
      loading.value = false
    }
  }

  const onFabricRequiredChange = () => {
    if (searchForm.value.fabricRequired !== true) searchForm.value.fabricUploaded = null
  }

  const onSearch = () => {
    pageNum.value = 1
    loadList()
  }

  /** 新增款号后直接按款号过滤，让刚加入的款立即可见 */
  const onStylesJoined = (osns: string[]) => {
    searchForm.value.osn = osns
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

  const isSelected = (osn: string) => selectedRows.value.some((row) => row.product.osn === osn)
  const allSelected = computed(
    () => rows.value.length > 0 && rows.value.every((row) => isSelected(row.product.osn))
  )
  const someSelected = computed(() => selectedRows.value.length > 0 && !allSelected.value)

  const onToggleRow = (row: QualificationDisplayRow, checked: boolean) => {
    const osn = row.item.product.osn
    selectedRows.value = checked
      ? [...selectedRows.value.filter((item) => item.product.osn !== osn), row.item]
      : selectedRows.value.filter((item) => item.product.osn !== osn)
  }

  const onToggleAll = (checked: boolean) => {
    selectedRows.value = checked ? [...rows.value] : []
  }

  // ====================== 面料证明需求 ======================

  const fabricLoading = ref<Record<string, boolean>>({})
  const batchSetting = ref(false)

  const onRowToggleFabric = async (row: QualificationListItemVO, required: boolean) => {
    const osn = row.product.osn
    fabricLoading.value[osn] = true
    try {
      await setQualificationFabricRequired([osn], required)
      row.fabricProofRequired = required
      ElMessage.success(t('page.productQualification.fabricRequiredUpdated'))
    } finally {
      delete fabricLoading.value[osn]
    }
  }

  const onBatchSetFabric = async (required: boolean) => {
    const osns = selectedRows.value.map((row) => row.product.osn).filter(Boolean)
    if (!osns.length) {
      ElMessage.warning(t('page.productQualification.selectStylesFirst'))
      return
    }
    const label = required
      ? t('page.productQualification.required')
      : t('page.productQualification.notRequired')
    try {
      await ElMessageBox.confirm(
        t('page.productQualification.batchSetConfirm', { count: osns.length, label }),
        t('page.productQualification.batchSetTitle'),
        {
          type: 'warning',
          confirmButtonText: t('page.common.confirm'),
          cancelButtonText: t('page.common.cancel')
        }
      )
    } catch {
      return
    }
    batchSetting.value = true
    try {
      const count = await setQualificationFabricRequired(osns, required)
      ElMessage.success(t('page.productQualification.batchSetSuccess', { count }))
      await loadList()
      if (drawerVisible.value && detail.value && osns.includes(detail.value.osn)) {
        detail.value.fabricProofRequired = required
      }
    } finally {
      batchSetting.value = false
    }
  }

  const onBatchFabricCommand = (command: string | number | object) => {
    if (command === 'files') {
      openBatchFabricDialog()
      return
    }
    void onBatchSetFabric(command === 'on')
  }

  // ====================== 批量修改证明文件 ======================

  const fabricBatchVisible = ref(false)
  const batchFabricFiles = ref<File[]>([])
  const batchFabricOverwrite = ref(false)
  const batchFabricUploading = ref(false)

  const openBatchFabricDialog = () => {
    if (!selectedRows.value.length) {
      ElMessage.warning(t('page.productQualification.selectStylesFirst'))
      return
    }
    batchFabricFiles.value = []
    batchFabricOverwrite.value = false
    fabricBatchVisible.value = true
  }

  const pickBatchFabricFiles = () => {
    if (batchFabricUploading.value) return
    const input = document.createElement('input')
    input.type = 'file'
    input.multiple = true
    input.accept = '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,image/*'
    input.onchange = () => {
      const files = Array.from(input.files || [])
      if (files.length) batchFabricFiles.value.push(...files)
    }
    input.click()
  }

  const onBatchFabricUpload = async () => {
    const osns = selectedRows.value.map((row) => row.product.osn).filter(Boolean)
    if (!osns.length) {
      ElMessage.warning(t('page.productQualification.selectStylesFirst'))
      return
    }
    if (!batchFabricFiles.value.length) {
      ElMessage.warning(t('page.productQualification.selectFilesFirst'))
      return
    }
    batchFabricUploading.value = true
    uploadPercent.value = 0
    try {
      const files = [...batchFabricFiles.value]
      const uploaded: QualificationFileDTO[] = []
      for (let index = 0; index < files.length; index += 1) {
        const file = files[index]
        const res = await uploadByChunks(file, {
          bizType: 'product-qualification',
          onPhase: onUploadPhase,
          onProgress: (percent) => {
            uploadPercent.value = Math.min(
              99,
              Math.round(((index + percent / 100) / files.length) * 100)
            )
          }
        })
        uploaded.push({
          storageKey: res.key,
          fileName: res.fileName || file.name,
          fileSize: res.fileSize || file.size,
          contentType: res.contentType || file.type || undefined
        })
      }
      const count = await batchQualificationFabricFiles({
        osns,
        overwrite: batchFabricOverwrite.value,
        files: uploaded
      })
      ElMessage.success(t('page.productQualification.batchFabricFilesDone', { count }))
      fabricBatchVisible.value = false
      await loadList()
    } finally {
      batchFabricUploading.value = false
      uploadPercent.value = 0
    }
  }

  // ====================== 删除资质 ======================

  const deletingQualification = ref(false)

  const removeQualification = async (osn: string) => {
    const ok = await confirmDelete(
      t('page.productQualification.deleteQualificationTitle'),
      t('page.productQualification.deleteQualificationConfirm', { osn })
    )
    if (!ok) return
    await deleteQualifications([osn])
    ElMessage.success(t('page.productQualification.deleteQualificationDone', { count: 1 }))
    if (detail.value?.osn === osn) drawerVisible.value = false
    await loadList()
  }

  const onBatchDeleteQualification = async () => {
    const osns = selectedRows.value.map((row) => row.product.osn).filter(Boolean)
    if (!osns.length) {
      ElMessage.warning(t('page.productQualification.selectStylesFirst'))
      return
    }
    const ok = await confirmDelete(
      t('page.productQualification.deleteQualificationTitle'),
      t('page.productQualification.batchDeleteQualificationConfirm', { count: osns.length })
    )
    if (!ok) return
    deletingQualification.value = true
    try {
      const count = await deleteQualifications(osns)
      ElMessage.success(t('page.productQualification.deleteQualificationDone', { count }))
      if (detail.value?.osn && osns.includes(detail.value.osn)) drawerVisible.value = false
      await loadList()
    } finally {
      deletingQualification.value = false
    }
  }

  // ====================== 导出 ======================

  const wordVisible = ref(false)
  const wordCompany = ref('')
  const wordBrand = ref('')
  const exportingWord = ref(false)
  const exportingZip = ref(false)

  const saveBlob = (blob: Blob, fileName: string) => {
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = fileName
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  const fileStamp = () => {
    const d = new Date()
    const p = (n: number) => String(n).padStart(2, '0')
    return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`
  }

  const selectedOsns = () => selectedRows.value.map((row) => row.product.osn).filter((osn) => !!osn)

  const openWordDialog = () => {
    if (!selectedOsns().length) {
      ElMessage.warning(t('page.productQualification.selectStylesFirst'))
      return
    }
    wordCompany.value = localStorage.getItem(WORD_COMPANY_KEY) || ''
    wordBrand.value = localStorage.getItem(WORD_BRAND_KEY) || ''
    wordVisible.value = true
  }

  const onExportWord = async () => {
    exportingWord.value = true
    try {
      const blob = await exportQualificationWord({
        osns: selectedOsns(),
        companyName: wordCompany.value.trim(),
        brandName: wordBrand.value.trim()
      })
      localStorage.setItem(WORD_COMPANY_KEY, wordCompany.value.trim())
      localStorage.setItem(WORD_BRAND_KEY, wordBrand.value.trim())
      saveBlob(blob, `面料成分证明盖章模板_${fileStamp()}.docx`)
      wordVisible.value = false
      ElMessage.success(t('page.productQualification.exportSuccess'))
    } finally {
      exportingWord.value = false
    }
  }

  const onExportZip = async () => {
    const osns = selectedOsns()
    if (!osns.length) {
      ElMessage.warning(t('page.productQualification.selectStylesFirst'))
      return
    }
    try {
      await ElMessageBox.confirm(
        t('page.productQualification.zipConfirm', { count: osns.length }),
        t('page.productQualification.zipConfirmTitle'),
        {
          type: 'warning',
          confirmButtonText: t('page.common.export'),
          cancelButtonText: t('page.common.cancel')
        }
      )
    } catch {
      return
    }
    exportingZip.value = true
    try {
      const blob = await exportQualificationReportPackage(osns)
      saveBlob(blob, `商品资质质检报告包_${fileStamp()}.zip`)
      ElMessage.success(t('page.productQualification.exportSuccess'))
    } finally {
      exportingZip.value = false
    }
  }

  // ====================== 资质详情 ======================

  const drawerVisible = ref(false)
  const detailLoading = ref(false)
  const detail = ref<QualificationDetailVO>()
  const reportColors = ref<string[]>([])
  const reportParts = ref<string[]>([])
  const reportMaterial = ref('')
  const reportNo = ref('')
  const bindVisible = ref(false)
  const reportUploadVisible = ref(false)

  /** 表单内待提交的报告文件：选择后立即上传并识别编号 */
  interface PendingReportFile {
    uid: number
    file: File
    storageKey: string
    uploading: boolean
    detecting: boolean
    uploadFailed: boolean
    detectFailed: boolean
  }

  let pendingReportFileUid = 0
  const pendingReportFiles = ref<PendingReportFile[]>([])
  const preparingReportFiles = ref(false)
  /** 从报告库选择后读取编号时的加载态（与本地文件上传检测共用输入框 loading） */
  const reportNoDetecting = ref(false)
  const detectingReportNo = computed(
    () => reportNoDetecting.value || pendingReportFiles.value.some((item) => item.detecting)
  )
  /** 从报告库选中、随本次表单一起提交的已有报告 */
  const pendingLibraryReports = ref<QualificationFileDTO[]>([])

  const drawerTitle = computed(() => {
    if (!detail.value) return t('page.productQualification.drawerTitle')
    return `${detail.value.product.name}（${detail.value.osn}）`
  })

  const loadDetail = async (osn: string) => {
    detailLoading.value = true
    try {
      const data = await fetchQualificationDetail(osn)
      data.reports?.forEach(resolveFileAsset)
      data.labels?.forEach(resolveFileAsset)
      data.fabricFiles?.forEach(resolveFileAsset)
      detail.value = data
    } finally {
      detailLoading.value = false
    }
  }

  const openDetail = async (row: QualificationListItemVO) => {
    drawerVisible.value = true
    detail.value = undefined
    reportColors.value = []
    reportParts.value = []
    reportMaterial.value = ''
    reportNo.value = ''
    await loadDetail(row.product.osn)
  }

  const reloadDetail = async () => {
    if (!detail.value) return
    await loadDetail(detail.value.osn)
    await loadList()
  }

  const onDetailToggleFabric = async (required: boolean) => {
    if (!detail.value) return
    const osn = detail.value.osn
    try {
      await setQualificationFabricRequired([osn], required)
      detail.value.fabricProofRequired = required
      ElMessage.success(t('page.productQualification.fabricRequiredUpdated'))
      await loadList()
    } catch {
      detail.value.fabricProofRequired = !required
    }
  }

  const scopeText = (colors?: string[], parts?: string[]) =>
    `${
      colors?.length ? colors.join('、') : t('page.productQualification.allColors')
    } · ${parts?.length ? parts.join('、') : t('page.productQualification.allParts')}`

  const openBindReport = () => {
    bindReplaceMode.value = false
    bindPickMode.value = true
    bindVisible.value = true
  }

  watch(bindVisible, (open) => {
    if (!open) {
      bindReplaceMode.value = false
      bindPickMode.value = false
    }
  })

  const reportGroups = computed(() => {
    const groups = new Map<string, QualificationReportVO[]>()
    detail.value?.reports.forEach((report) => {
      const key = `${report.colors.join('\u0001')}\u0000${report.parts.join('\u0001')}`
      const list = groups.get(key) || []
      list.push(report)
      groups.set(key, list)
    })
    return Array.from(groups.entries()).map(([key, items]) => ({
      key,
      label: scopeText(items[0].colors, items[0].parts),
      material: Array.from(
        new Set(items.map((item) => item.material?.trim()).filter(Boolean))
      ).join(' / '),
      items
    }))
  })

  // ====================== 上传 ======================

  type UploadKind = 'report' | 'label' | 'fabric'

  const uploadingKind = ref<UploadKind>()
  const uploadPercent = ref(0)
  // 上传阶段：先算整文件 MD5，再传分片，最后服务端合并校验
  const uploadPhase = ref<ChunkUploadPhase>('hashing')
  const uploadHashPercent = ref(0)

  const onUploadPhase = (phase: ChunkUploadPhase, hashPercent?: number) => {
    uploadPhase.value = phase
    uploadHashPercent.value = hashPercent ?? 0
  }

  const uploadPhaseText = computed(() => {
    if (uploadPhase.value === 'hashing') {
      return t('page.common.uploadHashing', { percent: uploadHashPercent.value })
    }
    if (uploadPhase.value === 'merging') return t('page.common.uploadMerging')
    return t('page.common.uploadingPercent', { percent: uploadPercent.value })
  })

  const pickFiles = (kind: 'label' | 'fabric') => {
    if (!detail.value || uploadingKind.value) return
    const input = document.createElement('input')
    input.type = 'file'
    input.multiple = true
    input.accept = kind === 'label' ? 'image/*' : '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,image/*'
    input.onchange = async () => {
      const files = Array.from(input.files || [])
      if (!files.length) return
      await uploadFiles(kind, files)
    }
    input.click()
  }

  const openReportUpload = () => {
    if (!detail.value) return
    reportColors.value = []
    reportParts.value = []
    reportMaterial.value = ''
    reportNo.value = ''
    reportNoDetecting.value = false
    pendingReportFiles.value = []
    pendingLibraryReports.value = []
    reportUploadVisible.value = true
  }

  const pickReportFiles = () => {
    if (uploadingKind.value || preparingReportFiles.value) return
    const input = document.createElement('input')
    input.type = 'file'
    input.multiple = true
    input.accept = '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,image/*'
    input.onchange = async () => {
      const files = Array.from(input.files || [])
      if (!files.length) return
      await preparePendingReportFiles(files)
    }
    input.click()
  }

  const patchPendingReportFile = (uid: number, patch: Partial<PendingReportFile>) => {
    const item = pendingReportFiles.value.find((entry) => entry.uid === uid)
    if (item) Object.assign(item, patch)
  }

  /** 选择文件后立即上传并识别报告编号，提交时直接复用已上传文件 */
  const preparePendingReportFiles = async (files: File[]) => {
    // 报告表单只保留一份报告，上传本地文件会顶掉从报告库选中的报告
    pendingLibraryReports.value = []
    const items: PendingReportFile[] = files.map((file) => ({
      uid: ++pendingReportFileUid,
      file,
      storageKey: '',
      uploading: true,
      detecting: false,
      uploadFailed: false,
      detectFailed: false
    }))
    pendingReportFiles.value = items
    preparingReportFiles.value = true
    // 报告编号为空时，从选择文件起就进入读取状态（含上传等待），避免加载态一闪而过
    const needDetect = !reportNo.value.trim()
    if (needDetect) reportNoDetecting.value = true
    let detectedOnce = false
    try {
      for (let index = 0; index < items.length; index += 1) {
        const item = items[index]
        try {
          const res = await uploadByChunks(item.file, {
            bizType: 'product-qualification',
            onPhase: onUploadPhase
          })
          patchPendingReportFile(item.uid, { storageKey: res.key, uploading: false })
          if (!detectedOnce && !reportNo.value.trim()) {
            detectedOnce = true
            await readReportNoForFile(item.uid, res.key, item.file.name)
          }
        } catch {
          patchPendingReportFile(item.uid, { uploading: false, uploadFailed: true })
        }
      }
    } finally {
      preparingReportFiles.value = false
      if (needDetect) reportNoDetecting.value = false
    }
  }

  const readReportNoForFile = async (uid: number, storageKey: string, fileName: string) => {
    patchPendingReportFile(uid, { detecting: true })
    const detected = await detectReportNo(storageKey, fileName)
    patchPendingReportFile(uid, { detecting: false, detectFailed: !detected })
    if (!detected) {
      ElMessage.warning(t('page.productQualification.reportNoDetectFailed'))
      return
    }
    if (reportNo.value.trim()) return
    reportNo.value = detected
    ElMessage.success(t('page.productQualification.autoDetectedReportNo', { value: detected }))
  }

  watch(reportNo, (value) => {
    if (!value.trim()) return
    pendingReportFiles.value.forEach((item) => {
      item.detectFailed = false
    })
  })

  /** 报告文件非必传：未选文件时按颜色/部位提交「报告缺失」占位 */
  const submitReportUpload = async () => {
    if (!detail.value || uploadingKind.value || preparingReportFiles.value) return
    if (pendingReportFiles.value.some((item) => !item.storageKey)) {
      ElMessage.warning(t('page.productQualification.reportFilesNotReady'))
      return
    }
    uploadingKind.value = 'report'
    try {
      const files: QualificationFileDTO[] = [
        ...pendingReportFiles.value.map((item) => ({
          storageKey: item.storageKey,
          fileName: item.file.name,
          fileSize: item.file.size,
          contentType: item.file.type || undefined
        })),
        ...pendingLibraryReports.value
      ]
      if (!reportNo.value.trim() && files[0]?.storageKey) {
        reportNoDetecting.value = true
        try {
          const detected = await detectReportNo(files[0].storageKey, files[0].fileName)
          if (detected) {
            reportNo.value = detected
            ElMessage.success(
              t('page.productQualification.autoDetectedReportNo', { value: detected })
            )
          } else {
            ElMessage.warning(t('page.productQualification.reportNoDetectFailed'))
          }
        } finally {
          reportNoDetecting.value = false
        }
      }
      const count = await addQualificationReports({
        osn: detail.value.osn,
        colors: [...reportColors.value],
        parts: [...reportParts.value],
        material: reportMaterial.value.trim(),
        reportNo: reportNo.value.trim(),
        files
      })
      ElMessage.success(t('page.productQualification.reportSaved', { count }))
      pendingReportFiles.value = []
      pendingLibraryReports.value = []
      reportUploadVisible.value = false
      await reloadDetail()
    } finally {
      uploadingKind.value = undefined
    }
  }

  /** 报告编号自动检测：识别不到或请求失败时返回空串；至少保留 0.5s 加载态，避免一闪而过 */
  const detectReportNo = async (storageKey?: string, fileName?: string) => {
    if (!storageKey) return ''
    try {
      const [detected] = await Promise.all([
        detectQualificationReportNo({ storageKey, fileName }).catch(() => ''),
        new Promise((resolve) => setTimeout(resolve, 500))
      ])
      return detected || ''
    } catch {
      return ''
    }
  }

  /** 分片上传本地文件，进度共用 uploadPercent */
  const uploadLocalFiles = async (files: File[]): Promise<QualificationFileDTO[]> => {
    const uploaded: QualificationFileDTO[] = []
    for (let index = 0; index < files.length; index += 1) {
      const file = files[index]
      const res = await uploadByChunks(file, {
        bizType: 'product-qualification',
        onPhase: onUploadPhase,
        onProgress: (percent) => {
          uploadPercent.value = Math.min(
            99,
            Math.round(((index + percent / 100) / Math.max(files.length, 1)) * 100)
          )
        }
      })
      uploaded.push({
        storageKey: res.key,
        fileName: res.fileName || file.name,
        fileSize: res.fileSize || file.size,
        contentType: res.contentType || file.type || undefined
      })
    }
    return uploaded
  }

  const uploadFiles = async (kind: 'label' | 'fabric', files: File[]) => {
    if (!detail.value) return
    const osn = detail.value.osn
    uploadingKind.value = kind
    uploadPercent.value = 0
    try {
      const uploaded = await uploadLocalFiles(files)
      if (kind === 'label') {
        await addQualificationLabels({ osn, files: uploaded })
      } else {
        await addQualificationFabricFiles({ osn, files: uploaded })
      }
      ElMessage.success(t('page.productQualification.uploadedSuccess', { count: uploaded.length }))
      await reloadDetail()
    } finally {
      uploadingKind.value = undefined
      uploadPercent.value = 0
    }
  }

  const onBindConfirm = async (payload: {
    storageKeys: string[]
    colors: string[]
    parts: string[]
    files: Array<{
      storageKey: string
      fileName: string
      fileSize: number
      contentType?: string
      material?: string
      reportNo?: string
    }>
  }) => {
    if (bindReplaceMode.value) {
      const picked = payload.files[0]
      if (picked) {
        metaFile.value = {
          storageKey: picked.storageKey,
          fileName: picked.fileName,
          fileSize: picked.fileSize,
          contentType: picked.contentType
        }
        metaFileName.value = picked.fileName || ''
        if (picked.reportNo) {
          metaForm.value.reportNo = picked.reportNo
        } else {
          metaDetecting.value = true
          try {
            const detected = await detectReportNo(picked.storageKey, picked.fileName)
            if (detected) {
              metaForm.value.reportNo = detected
              ElMessage.success(
                t('page.productQualification.autoDetectedReportNo', { value: detected })
              )
            } else {
              ElMessage.warning(t('page.productQualification.reportNoDetectFailed'))
            }
          } finally {
            metaDetecting.value = false
          }
        }
      }
      bindReplaceMode.value = false
      return
    }

    // 新增报告：选中的已有报告作为表单附件，随颜色/部位/材质/编号一起提交
    const picked = payload.files.filter((file) => !!file.storageKey).slice(0, 1)
    if (!picked.length) return
    const first = picked[0]
    // 报告表单只保留一份报告，从报告库选择会顶掉已上传的本地文件
    pendingReportFiles.value = []
    pendingLibraryReports.value = [
      {
        storageKey: first.storageKey,
        fileName: first.fileName,
        fileSize: first.fileSize,
        contentType: first.contentType
      }
    ]
    if (!reportMaterial.value.trim() && first.material) reportMaterial.value = first.material
    if (first.reportNo) {
      reportNo.value = first.reportNo
    } else {
      reportNoDetecting.value = true
      try {
        const detected = await detectReportNo(first.storageKey, first.fileName)
        if (detected) {
          reportNo.value = detected
          ElMessage.success(
            t('page.productQualification.autoDetectedReportNo', { value: detected })
          )
        } else {
          ElMessage.warning(t('page.productQualification.reportNoDetectFailed'))
        }
      } finally {
        reportNoDetecting.value = false
      }
    }
  }

  // ====================== 删除 ======================

  const confirmDelete = async (title: string, message: string) => {
    try {
      await ElMessageBox.confirm(message, title, {
        type: 'warning',
        confirmButtonText: t('page.common.delete'),
        cancelButtonText: t('page.common.cancel')
      })
      return true
    } catch {
      return false
    }
  }

  const removeReport = async (item: QualificationReportVO) => {
    const ok = await confirmDelete(
      t('page.productQualification.deleteReportTitle'),
      t('page.productQualification.deleteReportConfirm', { name: item.fileName })
    )
    if (!ok) return
    await deleteQualificationReport(item.id)
    ElMessage.success(t('page.common.operationSuccess'))
    await reloadDetail()
  }

  const downloadingReportId = ref<number>()
  /** 下载文件名与服务端一致：款号-报告编号 + 原扩展名 */
  const reportDownloadName = (item: QualificationReportVO) => {
    const ext = [item.fileName, item.storageKey]
      .map((name) => (name.includes('.') ? name.split('.').pop() || '' : ''))
      .find((value) => !!value)
    const base =
      [item.osn, item.reportNo]
        .map((value) => (value || '').trim())
        .filter(Boolean)
        .join('-') || item.fileName.replace(/\.[^.]+$/, '')
    return base && ext ? `${base}.${ext}` : base || item.fileName
  }

  const onDownloadReport = async (item: QualificationReportVO) => {
    if (!item.storageKey || downloadingReportId.value != null) return
    downloadingReportId.value = item.id
    try {
      const blob = await downloadQualificationReport(item.id)
      saveBlob(blob, reportDownloadName(item))
    } finally {
      downloadingReportId.value = undefined
    }
  }

  const removeLabel = async (item: QualificationFileVO) => {
    if (item.id == null) return
    const ok = await confirmDelete(
      t('page.productQualification.deleteLabelTitle'),
      t('page.productQualification.deleteLabelConfirm')
    )
    if (!ok) return
    await deleteQualificationLabel(item.id)
    ElMessage.success(t('page.common.operationSuccess'))
    await reloadDetail()
  }

  const removeFabric = async (item: QualificationFileVO) => {
    if (item.id == null) return
    const ok = await confirmDelete(
      t('page.productQualification.deleteFabricTitle'),
      t('page.productQualification.deleteFabricConfirm')
    )
    if (!ok) return
    await deleteQualificationFabricFile(item.id)
    ElMessage.success(t('page.common.operationSuccess'))
    await reloadDetail()
  }

  // ====================== 工具 ======================

  const previewVisible = ref(false)
  const previewUrl = ref('')
  const previewName = ref('')

  const isPdfFile = (url?: string, name?: string) =>
    /\.pdf(\?|$)/i.test(url || '') || /\.pdf$/i.test(name || '')

  const isImageFile = (url?: string, name?: string) => {
    const target = url || ''
    if (/\/uploads\/thumb(\?|$)/.test(target)) return true
    if (/\.(png|jpe?g|gif|webp|bmp)(\?|$)/i.test(target)) return true
    return /\.(png|jpe?g|gif|webp|bmp)$/i.test(name || '')
  }

  const isOfficeFile = (url?: string, name?: string) =>
    /\.(docx?|xlsx?|pptx?)(\?|$)/i.test(url || '') || /\.(docx?|xlsx?|pptx?)$/i.test(name || '')

  const previewKind = computed(() => {
    if (isPdfFile(previewUrl.value, previewName.value)) return 'pdf'
    if (isOfficeFile(previewUrl.value, previewName.value)) return 'office'
    return 'other'
  })

  /** 报告副信息：材质 · 报告编号，缺省回退文件大小 */
  const reportMeta = (report: QualificationReportVO) => {
    const values = [report.material, report.reportNo].filter((value) => !!value)
    return values.length ? values.join(' · ') : formatSize(report.fileSize)
  }

  const metaEditVisible = ref(false)
  const metaEditSaving = ref(false)
  const metaEditId = ref<number | null>(null)
  const metaFileName = ref('')
  const metaForm = ref({
    colors: [] as string[],
    parts: [] as string[],
    material: '',
    reportNo: ''
  })
  const metaFile = ref<QualificationFileDTO | null>(null)
  const metaUploading = ref(false)
  /** 编辑弹窗内读取报告编号时的输入框加载态 */
  const metaDetecting = ref(false)
  const metaUploadPercent = ref(0)
  const metaPhase = ref<ChunkUploadPhase>('hashing')
  const metaHashPercent = ref(0)
  const metaPhaseText = computed(() => {
    if (metaPhase.value === 'hashing') {
      return t('page.common.uploadHashing', { percent: metaHashPercent.value })
    }
    if (metaPhase.value === 'merging') return t('page.common.uploadMerging')
    return t('page.common.uploadingPercent', { percent: metaUploadPercent.value })
  })
  const onMetaPhase = (phase: ChunkUploadPhase, hashPercent?: number) => {
    metaPhase.value = phase
    metaHashPercent.value = hashPercent ?? 0
  }
  const bindReplaceMode = ref(false)
  const bindPickMode = ref(false)

  const openMetaEdit = async (item: QualificationReportVO) => {
    if (item.id == null) return
    metaEditId.value = item.id
    metaFileName.value = item.fileName || ''
    metaForm.value = {
      colors: item.colors?.length ? [...item.colors] : [],
      parts: item.parts?.length ? [...item.parts] : [],
      material: item.material || '',
      reportNo: item.reportNo || ''
    }
    metaFile.value = null
    metaUploadPercent.value = 0
    metaDetecting.value = false
    metaEditVisible.value = true
    if (!metaForm.value.reportNo && item.storageKey) {
      metaDetecting.value = true
      try {
        const detected = await detectReportNo(item.storageKey, item.fileName)
        if (metaEditId.value !== item.id) return
        if (!detected) {
          ElMessage.warning(t('page.productQualification.reportNoDetectFailed'))
          return
        }
        if (metaForm.value.reportNo) return
        metaForm.value.reportNo = detected
        ElMessage.success(t('page.productQualification.autoDetectedReportNo', { value: detected }))
      } finally {
        if (metaEditId.value === item.id) metaDetecting.value = false
      }
    }
  }

  const reuploadMetaFile = () => {
    if (metaUploading.value) return
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,image/*'
    input.onchange = async () => {
      const file = input.files?.[0]
      if (!file) return
      metaUploading.value = true
      metaUploadPercent.value = 0
      try {
        const res = await uploadByChunks(file, {
          bizType: 'product-qualification',
          onPhase: onMetaPhase,
          onProgress: (percent) => {
            metaUploadPercent.value = Math.min(99, Math.round(percent))
          }
        })
        metaFile.value = {
          storageKey: res.key,
          fileName: res.fileName || file.name,
          fileSize: res.fileSize || file.size,
          contentType: res.contentType || file.type || undefined
        }
        // 重新上传后必须按新文件重新识别，不能沿用旧报告编号
        metaForm.value.reportNo = ''
        metaDetecting.value = true
        try {
          const detected = await detectReportNo(
            metaFile.value.storageKey,
            metaFile.value.fileName
          )
          if (!detected) {
            ElMessage.warning(t('page.productQualification.reportNoDetectFailed'))
          } else {
            metaForm.value.reportNo = detected
            ElMessage.success(
              t('page.productQualification.autoDetectedReportNo', { value: detected })
            )
          }
        } finally {
          metaDetecting.value = false
        }
      } finally {
        metaUploading.value = false
        metaUploadPercent.value = 0
      }
    }
    input.click()
  }

  const openLibraryReplace = () => {
    bindReplaceMode.value = true
    bindPickMode.value = false
    bindVisible.value = true
  }

  const saveMetaEdit = async () => {
    if (metaEditId.value == null) return
    metaEditSaving.value = true
    try {
      await updateQualificationReportMeta(metaEditId.value, {
        colors: metaForm.value.colors,
        parts: metaForm.value.parts,
        material: metaForm.value.material.trim(),
        reportNo: metaForm.value.reportNo.trim(),
        file: metaFile.value || undefined
      })
      ElMessage.success(t('page.common.operationSuccess'))
      metaEditVisible.value = false
      await reloadDetail()
    } finally {
      metaEditSaving.value = false
    }
  }

  const preview = (url: string, name?: string) => {
    if (!url) return
    previewUrl.value = resolveAssetUrl(url)
    previewName.value = name || ''
    previewVisible.value = true
  }

  const previewFile = (file: { url: string; fileName?: string }) => {
    preview(file.url, file.fileName)
  }

  const searchMaterials = (keyword: string, cb: (items: Array<{ value: string }>) => void) => {
    const source = detail.value?.materialOptions || []
    const key = keyword.trim().toLowerCase()
    cb(
      (key ? source.filter((item) => item.toLowerCase().includes(key)) : source).map((item) => ({
        value: item
      }))
    )
  }

  const viewerVisible = ref(false)
  const viewerList = ref<string[]>([])
  const viewerIndex = ref(0)

  /** 图片走 Element 图片预览，同一组文件可左右切换；非图片回退到单文件预览 */
  const openFilePreview = (files: QualificationFileVO[], current: QualificationFileVO) => {
    if (!current.url) return
    if (!isImageFile(current.url, current.fileName)) {
      previewFile(current)
      return
    }
    const images = files.filter((item) => !!item.url && isImageFile(item.url, item.fileName))
    const index = images.findIndex((item) =>
      current.storageKey && item.storageKey
        ? item.storageKey === current.storageKey
        : item.url === current.url
    )
    viewerList.value = images.map((item) => resolveAssetUrl(item.url))
    viewerIndex.value = index >= 0 ? index : 0
    viewerVisible.value = true
  }

  const fileExtLabel = (name?: string, url?: string) => {
    const ext = (name || url || '').split('?')[0].split('.').pop() || ''
    return ext && ext.length <= 5 ? ext.toUpperCase() : 'FILE'
  }

  const labelsAuto = computed(
    () =>
      !!detail.value &&
      detail.value.labels.length > 0 &&
      detail.value.labels.every((item) => item.auto)
  )

  const openInNewTab = (url: string) => {
    if (url) window.open(resolveAssetUrl(url), '_blank', 'noopener')
  }

  const formatSize = (bytes: number) => {
    if (!bytes) return '-'
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  }

  const formatDateTime = (v?: string | null) => (v ? v.replace('T', ' ').slice(0, 16) : '-')

  onMounted(() => {
    loadList()
    loadFilterOptions()
  })

  onActivated(() => {
    nextTick(recomputeTable)
  })
</script>

<style lang="scss" scoped>
  .qualification-page {
    .search-card {
      margin-bottom: 12px;
    }

    .toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 12px;
    }

    .product-cell {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }

    .product-main {
      flex: 1;
      min-width: 0;
    }

    .product-name {
      line-height: 1.4;
      word-break: break-word;
    }

    .cell-thumb {
      display: flex;
      flex: none;
      align-items: center;
      justify-content: center;
      width: 84px;
      height: 84px;
      overflow: hidden;
      cursor: zoom-in;
      background: var(--el-fill-color-light);
      border: 1px solid var(--el-border-color-lighter);
      border-radius: var(--art-radius-xs);

      :deep(img) {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
      }

      &--sm {
        width: 72px;
        height: 72px;
      }

      &--product {
        width: 84px;
        height: 108px;
      }
    }

    .thumb-stack {
      display: flex;
      align-items: center;
      justify-content: center;
      flex-wrap: wrap;
      gap: 4px;
    }

    .thumb-empty {
      font-size: 11px;
      color: var(--el-text-color-secondary);
    }

    .brand-tag {
      margin-left: 4px;
    }

    .report-line {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }

    .report-main {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }

    .report-line-top {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px 6px;
      min-width: 0;
    }

    /* 颜色×部位可能很长，允许在标签内换行而不是横向撑开 */
    .report-scope-tag {
      flex: 0 1 auto;
      height: auto;
      min-width: 0;
      max-width: 100%;
      padding: 1px 8px;
      line-height: 1.5;
      text-align: left;
      white-space: normal;
      word-break: break-word;
    }

    .report-name {
      min-width: 0;
      font-size: 13px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .report-meta {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    .pager {
      margin-top: 16px;
      justify-content: flex-end;
    }
  }

  /* 抽屉/预览弹窗 append-to-body 后会移出页面根节点，以下样式不能嵌套在 .qualification-page 内 */
  :global(.qualification-edit-dialog .el-dialog__body) {
    max-height: calc(100vh - 168px);
    padding-top: 8px !important;
    overflow: auto;
  }

  :global(.qualification-edit-dialog .detail--dialog) {
    padding-right: 4px;
  }

  .muted {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .detail {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-height: 200px;
  }

  .upload-progress {
    display: flex;
    align-items: center;
    gap: 12px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .upload-phase {
    margin-top: 6px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .section-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
  }

  .upload-pick {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .pending-files {
    display: flex;
    flex-direction: column;
    gap: 4px;
    width: 100%;
    margin-top: 6px;
  }

  .pending-file {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 4px 8px;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: var(--art-radius-xs);

    &__icon {
      flex-shrink: 0;
      color: var(--el-text-color-secondary);
    }

    &__name {
      flex: 1;
      font-size: 13px;
      word-break: break-all;
    }

    &__status {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      flex-shrink: 0;
      font-size: 12px;
      color: var(--el-text-color-secondary);

      &.is-error {
        color: var(--el-color-danger);
      }

      &.is-warning {
        color: var(--el-color-warning);
      }
    }
  }

  .field-hint {
    width: 100%;
    margin-top: 6px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .section {
    border: 1px solid var(--el-border-color-lighter);

    .section-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 12px;
    }

    .section-title {
      font-size: 15px;
      font-weight: 600;
    }

    .section-hint {
      margin-top: 4px;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    .section-body {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
  }

  .add-row {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }

  .add-row__line {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
  }

  .file-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .file-row {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 10px;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: var(--art-radius-xs);

    .file-thumb {
      display: flex;
      flex: none;
      align-items: center;
      justify-content: center;
      width: 72px;
      height: 72px;
      overflow: hidden;
      cursor: zoom-in;
      background: var(--el-fill-color-light);
      border: 1px solid var(--el-border-color-lighter);
      border-radius: var(--art-radius-xs);

      :deep(img) {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: contain;
      }
    }

    .file-main {
      flex: 1;
      min-width: 0;
    }

    .file-name {
      font-size: 13px;
      word-break: break-all;
    }

    .file-meta {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }
  }

  .report-groups {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .meta-file {
    font-size: 13px;
    word-break: break-all;
  }

  .meta-hint {
    padding-left: 92px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .report-group {
    display: flex;
    flex-direction: column;
    gap: 8px;

    &__head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }
  }

  .label-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
    gap: 12px;
  }

  .label-card {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 8px;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: var(--art-radius-xs);
  }

  .label-img {
    width: 100%;
    height: 120px;
    background: var(--el-fill-color-light);
  }

  .label-name {
    font-size: 12px;
    color: var(--el-text-color-secondary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .auto-label-hint {
    padding: 8px 10px;
    font-size: 12px;
    line-height: 1.6;
    color: var(--el-text-color-secondary);
    background: var(--el-fill-color-light);
    border-radius: var(--art-radius-xs);
  }

  .word-hint {
    font-size: 12px;
    line-height: 1.7;
    color: var(--el-text-color-secondary);
  }

  .preview-other {
    padding: 16px 0 8px;
    text-align: center;
  }

  .batch-fabric {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .batch-fabric__scope {
    font-size: 13px;
    color: var(--el-text-color-secondary);
  }

  .batch-fabric__files {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .batch-fabric__count {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .batch-fabric__list {
    max-height: 180px;
    overflow-y: auto;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: var(--art-radius-xs);
  }

  .batch-fabric__item {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 10px;
    font-size: 13px;

    & + & {
      border-top: 1px solid var(--el-border-color-lighter);
    }
  }

  .batch-fabric__name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .batch-fabric__overwrite {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    font-size: 13px;
  }

  .batch-fabric__hint {
    margin-top: 2px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
</style>
