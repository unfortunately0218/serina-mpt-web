<template>
  <div class="product-edit">
    <!-- 页头 -->
    <header ref="editHeaderRef" class="edit-header" :style="{ top: headerTop + 'px' }">
      <div class="edit-header__inner">
        <div class="product-id">
          <CompressedImage
            v-if="coverImage"
            :src="coverImage"
            :width="48"
            :height="64"
            :lazy="false"
            preview
            class="product-id__thumb"
          />
          <div v-else class="product-id__placeholder">
            <ArtSvgIcon icon="ri:image-line" class="text-xl" />
          </div>
          <div class="product-id__text">
            <div class="product-id__name">
              <span class="product-id__title">{{ headerTitle }}</span>
              <span v-if="isDirty" class="dirty-badge">{{
                $t('page.productEditNew.unsaved')
              }}</span>
            </div>
            <div class="product-id__sub">{{ headerSubtitle }}</div>
          </div>
        </div>

        <div class="flex-1"></div>

        <ElTooltip content="Ctrl / Cmd + S" placement="bottom">
          <div class="status-switch">
            <span class="status-switch__label" :class="{ off: form.status !== 1 }">{{
              $t('page.productEditNew.onShelf')
            }}</span>
            <ElSwitch :model-value="form.status === 1" @change="toggleStatus" />
          </div>
        </ElTooltip>
      </div>
    </header>

    <!-- 主体：左侧位置导航 + 右侧卡片表单 -->
    <div v-loading="loading" class="edit-shell">
      <aside class="edit-aside" :style="{ top: stickyTop + 'px' }">
        <div class="side-card">
          <h3 class="side-card__title">{{ $t('page.productEditNew.pagePosition') }}</h3>
          <ElAnchor :container="ANCHOR_CONTAINER" :offset="anchorOffset" class="edit-anchor">
            <ElAnchorLink href="#baseInfo">{{ $t('page.productEditNew.basicInfo') }}</ElAnchorLink>
            <ElAnchorLink href="#imageInfo">
              {{ $t('page.productEditNew.imageInfo') }}
              <template #sub-link>
                <ElAnchorLink href="#kuan-images" @click="switchImageTab('kuan')">
                  {{ $t('page.productEditNew.styleImages') }}
                </ElAnchorLink>
                <ElAnchorLink href="#huo-images" @click="switchImageTab('huo')">
                  {{ $t('page.productEditNew.osnImages') }}
                </ElAnchorLink>
              </template>
            </ElAnchorLink>
            <ElAnchorLink href="#salesAttr">
              {{ $t('page.productEditNew.salesAttributes') }}
              <template #sub-link>
                <ElAnchorLink href="#colorAttr">{{ $t('page.productEditNew.color') }}</ElAnchorLink>
                <ElAnchorLink href="#sizeAttr">{{ $t('page.productEditNew.size') }}</ElAnchorLink>
                <ElAnchorLink href="#skuInfo">{{ $t('page.productEditNew.skuSpec') }}</ElAnchorLink>
              </template>
            </ElAnchorLink>
          </ElAnchor>
        </div>

        <div v-if="validationErrors.length" class="side-card error-panel">
          <h3 class="side-card__title">
            {{ $t('page.productEditNew.validationInfo') }}
            <span class="error-panel__count">{{ validationErrors.length }}</span>
          </h3>
          <div class="error-panel__list">
            <button
              v-for="err in validationErrors"
              :key="err.field"
              type="button"
              class="error-item"
              @click="scrollToField(err.field)"
            >
              {{ err.message }}
            </button>
          </div>
          <ElButton type="primary" plain class="w-full" @click="revalidate">
            {{ $t('page.productEditNew.revalidate') }}
          </ElButton>
        </div>

        <div class="side-card side-card--summary">
          <h3 class="side-card__title">{{ $t('page.productEditNew.productOverview') }}</h3>
          <div class="overview">
            <div class="overview__item">
              <strong>{{ images.length }}</strong>
              <span>{{ $t('page.productEditNew.images') }}</span>
            </div>
            <div class="overview__item">
              <strong>{{ allMsnGroups.length }}</strong>
              <span>{{ $t('page.productEditNew.colorCode') }}</span>
            </div>
            <div class="overview__item">
              <strong>{{ skus.length }}</strong>
              <span>SKU</span>
            </div>
          </div>
          <p class="overview__hint">
            {{ $t('page.productEditNew.overviewTotalStock', { count: totalStock }) }}
          </p>
        </div>
      </aside>

      <div class="edit-main">
        <ElForm
          ref="formRef"
          :model="form"
          :rules="rules"
          label-position="left"
          label-width="124px"
          class="edit-form"
          @submit.prevent
        >
          <!-- 基础信息 -->
          <section id="baseInfo" class="art-card-sm edit-card">
            <div class="edit-card__head">
              <div class="edit-card__title">
                <ArtSvgIcon icon="ri:information-line" />
                <span>{{ $t('page.productEditNew.basicInfo') }}</span>
              </div>
              <span class="edit-card__desc">{{ $t('page.productEditNew.basicInfoDesc') }}</span>
            </div>

            <div class="form-grid">
              <ElFormItem :label="$t('page.productEditNew.productName')" prop="name" class="span-2">
                <ElInput
                  v-model="form.name"
                  :placeholder="$t('page.productEditNew.productNamePlaceholder')"
                  :maxlength="100"
                  show-word-limit
                  clearable
                />
              </ElFormItem>
              <ElFormItem :label="$t('page.productEditNew.osnLabel')" prop="osn">
                <ElInput
                  v-model="form.osn"
                  :placeholder="$t('page.productEditNew.osnPlaceholder')"
                  :disabled="!isCreate"
                />
              </ElFormItem>
              <ElFormItem :label="$t('page.productEditNew.spuId')" prop="spuId">
                <ElInput
                  v-model="form.spuId"
                  maxlength="64"
                  :placeholder="$t('page.productEditNew.spuIdPlaceholder')"
                  clearable
                />
              </ElFormItem>
              <ElFormItem :label="$t('page.productEditNew.category')">
                <ElInput
                  v-model="form.category"
                  :placeholder="$t('page.productEditNew.categoryPlaceholder')"
                  clearable
                />
              </ElFormItem>
              <ElFormItem :label="$t('page.productEditNew.brand')" prop="brandSn">
                <ElSelect
                  v-model="form.brandSn"
                  filterable
                  clearable
                  :placeholder="$t('page.productEditNew.selectBrand')"
                  @visible-change="onBrandDropdown"
                >
                  <ElOption
                    v-for="brand in brandOptions"
                    :key="brand.brandSn"
                    :label="`${brand.brandSn} · ${brand.brandName}`"
                    :value="brand.brandSn"
                  />
                </ElSelect>
              </ElFormItem>
              <ElFormItem :label="$t('page.productEditNew.supplier')">
                <ElInput
                  v-model="form.supplier"
                  maxlength="128"
                  clearable
                  :disabled="!canEditSupplier"
                  :placeholder="$t('page.productEditNew.supplierPlaceholder')"
                />
              </ElFormItem>
              <ElFormItem :label="$t('page.productEditNew.supplierCode')">
                <ElInput
                  v-model="form.supplierCode"
                  maxlength="64"
                  clearable
                  :disabled="!canEditSupplier"
                  :placeholder="$t('page.productEditNew.supplierCodePlaceholder')"
                />
              </ElFormItem>
              <ElFormItem :label="$t('page.productEditNew.tags')">
                <ElSelect
                  v-model="form.tags"
                  multiple
                  collapse-tags
                  collapse-tags-tooltip
                  filterable
                  allow-create
                  default-first-option
                  :reserve-keyword="false"
                  :placeholder="$t('page.productEditNew.tagsPlaceholder')"
                  class="w-full"
                >
                  <ElOption v-for="t in form.tags" :key="t" :label="t" :value="t" />
                </ElSelect>
              </ElFormItem>
              <ElFormItem :label="$t('page.productEditNew.leadTimeDays')">
                <ElInputNumber
                  v-model="form.leadTimeDays"
                  :min="0"
                  :max="365"
                  :precision="0"
                  :disabled="!canEditReplenish"
                  controls-position="right"
                  class="w-full"
                />
              </ElFormItem>
              <ElFormItem :label="$t('page.productEditNew.replenishMoq')">
                <ElInputNumber
                  v-model="form.replenishMoq"
                  :min="0"
                  :max="99999"
                  :precision="0"
                  :disabled="!canEditReplenish"
                  controls-position="right"
                  class="w-full"
                />
              </ElFormItem>
            </div>

            <div v-if="!isCreate && detail?.product" class="meta-line">
              <span>{{
                $t('page.productEditNew.createdAt', {
                  time: formatMetaTime(detail.product.createTime)
                })
              }}</span>
              <span>{{
                $t('page.productEditNew.updatedAt', {
                  time: formatMetaTime(detail.product.updateTime)
                })
              }}</span>
            </div>
          </section>

          <!-- 图片信息 -->
          <section id="imageInfo" class="art-card-sm edit-card">
            <div class="edit-card__head">
              <div class="edit-card__title">
                <ArtSvgIcon icon="ri:image-2-line" />
                <span>{{ $t('page.productEditNew.imageInfo') }}</span>
                <span class="edit-card__count">{{ images.length }}</span>
              </div>
              <span class="edit-card__desc">{{ $t('page.productEditNew.imageInfoDesc') }}</span>
            </div>

            <ElTabs v-model="imgTab" class="img-tabs">
              <ElTabPane name="kuan" lazy>
                <template #label>
                  <span class="img-tab-label">
                    <ArtSvgIcon icon="ri:global-line" />
                    {{ $t('page.productEditNew.styleImages') }}
                    <span class="img-tab__badge">{{ kuanImageCount }}</span>
                  </span>
                </template>

                <div id="kuan-images" class="img-panel">
                  <div class="img-panel__head">
                    <div class="img-panel__intro">
                      <span class="img-panel__title">{{
                        $t('page.productEditNew.styleSharedImages')
                      }}</span>
                      <span class="img-panel__hint">
                        {{ $t('page.productEditNew.styleSharedHint') }}
                      </span>
                    </div>
                    <span class="img-panel__osn">{{
                      form.osn || $t('page.productEditNew.osnNotSet')
                    }}</span>
                  </div>

                  <ElTabs v-model="kuanTypeTab" class="type-tabs">
                    <ElTabPane v-for="t in IMAGE_TYPES" :key="t.value" :name="t.value" lazy>
                      <template #label>
                        <span class="type-tab-label">
                          {{ t.label }}
                          <em v-if="bucketCount(null, t.value)">
                            {{ bucketCount(null, t.value) }}
                          </em>
                        </span>
                      </template>

                      <div class="type-grid">
                        <div class="type-grid__head">
                          <span v-if="isSingleType(t.value)" class="type-grid__limit">{{
                            $t('page.productEditNew.limitOne')
                          }}</span>
                          <span v-else-if="TYPE_MAX_LIMITS[t.value]" class="type-grid__limit">{{
                            $t('page.productEditNew.limitMax', {
                              count: TYPE_MAX_LIMITS[t.value]
                            })
                          }}</span>
                          <span class="type-grid__count">
                            {{
                              $t('page.productEditNew.uploadedCount', {
                                count: bucketCount(null, t.value)
                              })
                            }}
                          </span>
                          <ElButton
                            v-if="!isSingleType(t.value) && bucketCount(null, t.value) > 0"
                            link
                            type="danger"
                            class="type-grid__clear"
                            @click="clearBucket(null, t.value)"
                          >
                            {{ $t('page.productEditNew.clear') }}
                          </ElButton>
                        </div>

                        <VueDraggable
                          v-model="bucketMap[bucketKeyOf(null, t.value)]"
                          group="product-images"
                          class="bucket"
                          :animation="180"
                          ghost-class="bucket__ghost"
                          filter=".drop-box, .img-card--uploading"
                          @end="onBucketDragEnd"
                        >
                          <div
                            v-for="(img, idx) in bucketMap[bucketKeyOf(null, t.value)]"
                            :key="img.uid"
                            class="img-card"
                            @click="openBucketViewer(null, t.value, idx)"
                          >
                            <CompressedImage
                              :src="img.url"
                              :width="160"
                              :height="214"
                              class="img-card__img"
                            />
                            <span class="img-card__pos">{{ idx + 1 }}</span>
                            <div class="img-card__mask">
                              <button
                                type="button"
                                class="mask-btn"
                                :title="$t('page.common.preview')"
                                @click.stop="openBucketViewer(null, t.value, idx)"
                              >
                                <ArtSvgIcon icon="ri:eye-line" />
                              </button>
                              <button
                                type="button"
                                class="mask-btn is-danger"
                                :title="$t('page.common.delete')"
                                @click.stop="removeImage(img)"
                              >
                                <ArtSvgIcon icon="ri:delete-bin-line" />
                              </button>
                            </div>
                          </div>

                          <div
                            v-for="ph in uploadPlaceholders[bucketKeyOf(null, t.value)] ?? []"
                            :key="ph.uid"
                            class="img-card img-card--uploading"
                          >
                            <CompressedImg :src="ph.previewUrl" class="img-card__img" />
                            <div class="img-card__uploading">
                              <ElProgress
                                type="circle"
                                :percentage="ph.percent"
                                :width="40"
                                :stroke-width="4"
                              />
                            </div>
                          </div>

                          <div
                            v-if="showPlaceholder(null, t.value)"
                            class="drop-box"
                            :class="{
                              'is-uploading': uploadingKey === bucketKeyOf(null, t.value)
                            }"
                            @click="triggerPick(null, t.value)"
                            @dragover.prevent
                            @drop.prevent="onFileDrop($event, null, t.value)"
                          >
                            <template v-if="uploadingKey === bucketKeyOf(null, t.value)">
                              <ArtSvgIcon icon="ri:loader-4-line" />
                              <span>{{ $t('page.productEditNew.uploading') }}</span>
                            </template>
                            <template v-else>
                              <ArtSvgIcon icon="ri:image-add-line" />
                              <span>{{ $t('page.productEditNew.uploadOrDrop') }}</span>
                            </template>
                          </div>
                        </VueDraggable>
                      </div>
                    </ElTabPane>
                  </ElTabs>
                </div>
              </ElTabPane>

              <ElTabPane name="huo" lazy>
                <template #label>
                  <span class="img-tab-label">
                    <ArtSvgIcon icon="ri:price-tag-3-line" />
                    {{ $t('page.productEditNew.osnImages') }}
                    <span class="img-tab__badge">{{ huoImageCount }}</span>
                  </span>
                </template>

                <div id="huo-images" class="img-panel">
                  <div class="img-panel__head">
                    <div class="img-panel__intro">
                      <span class="img-panel__title">{{
                        $t('page.productEditNew.osnColorImages')
                      }}</span>
                      <span class="img-panel__hint">
                        {{ $t('page.productEditNew.osnColorHint') }}
                      </span>
                    </div>
                  </div>

                  <div v-if="!allMsnGroups.length" class="img-panel__empty">
                    {{ $t('page.productEditNew.noOsnGroups') }}
                  </div>

                  <ElTabs v-else v-model="huoGroupTab" class="msn-tabs" type="card">
                    <ElTabPane v-for="msn in allMsnGroups" :key="msn" :name="msn" lazy>
                      <template #label>
                        <span class="msn-tab-label">
                          <span v-if="colorCover(msn)" class="msn-tab-label__thumb">
                            <CompressedImage
                              :src="colorCover(msn)"
                              :width="18"
                              :height="24"
                              :lazy="false"
                            />
                          </span>
                          <span class="msn-tab-label__text">{{ msnTabLabel(msn) }}</span>
                          <em v-if="colorImageCount(msn)">{{ colorImageCount(msn) }}</em>
                        </span>
                      </template>

                      <div class="msn-group">
                        <ElTabs v-model="huoTypeTabMap[msn]" class="type-tabs">
                          <ElTabPane v-for="t in IMAGE_TYPES" :key="t.value" :name="t.value" lazy>
                            <template #label>
                              <span class="type-tab-label">
                                {{ t.label }}
                                <em v-if="bucketCount(msn, t.value)">
                                  {{ bucketCount(msn, t.value) }}
                                </em>
                              </span>
                            </template>

                            <div class="type-grid">
                              <div class="type-grid__head">
                                <span v-if="isSingleType(t.value)" class="type-grid__limit">
                                  {{ $t('page.productEditNew.limitOne') }}
                                </span>
                                <span
                                  v-else-if="TYPE_MAX_LIMITS[t.value]"
                                  class="type-grid__limit"
                                >
                                  {{
                                    $t('page.productEditNew.limitMax', {
                                      count: TYPE_MAX_LIMITS[t.value]
                                    })
                                  }}
                                </span>
                                <span class="type-grid__count">
                                  {{
                                    $t('page.productEditNew.uploadedCount', {
                                      count: bucketCount(msn, t.value)
                                    })
                                  }}
                                </span>
                                <ElButton
                                  v-if="!isSingleType(t.value) && bucketCount(msn, t.value) > 0"
                                  link
                                  type="danger"
                                  class="type-grid__clear"
                                  @click="clearBucket(msn, t.value)"
                                >
                                  {{ $t('page.productEditNew.clear') }}
                                </ElButton>
                              </div>

                              <VueDraggable
                                v-model="bucketMap[bucketKeyOf(msn, t.value)]"
                                group="product-images"
                                class="bucket"
                                :animation="180"
                                ghost-class="bucket__ghost"
                                filter=".drop-box, .img-card--uploading"
                                @end="onBucketDragEnd"
                              >
                                <div
                                  v-for="(img, idx) in bucketMap[bucketKeyOf(msn, t.value)]"
                                  :key="img.uid"
                                  class="img-card"
                                  @click="openBucketViewer(msn, t.value, idx)"
                                >
                                  <CompressedImage
                                    :src="img.url"
                                    :width="160"
                                    :height="214"
                                    class="img-card__img"
                                  />
                                  <span class="img-card__pos">{{ idx + 1 }}</span>
                                  <div class="img-card__mask">
                                    <button
                                      type="button"
                                      class="mask-btn"
                                      :title="$t('page.common.preview')"
                                      @click.stop="openBucketViewer(msn, t.value, idx)"
                                    >
                                      <ArtSvgIcon icon="ri:eye-line" />
                                    </button>
                                    <button
                                      type="button"
                                      class="mask-btn is-danger"
                                      :title="$t('page.common.delete')"
                                      @click.stop="removeImage(img)"
                                    >
                                      <ArtSvgIcon icon="ri:delete-bin-line" />
                                    </button>
                                  </div>
                                </div>

                                <div
                                  v-for="ph in uploadPlaceholders[bucketKeyOf(msn, t.value)] ?? []"
                                  :key="ph.uid"
                                  class="img-card img-card--uploading"
                                >
                                  <CompressedImg :src="ph.previewUrl" class="img-card__img" />
                                  <div class="img-card__uploading">
                                    <ElProgress
                                      type="circle"
                                      :percentage="ph.percent"
                                      :width="40"
                                      :stroke-width="4"
                                    />
                                  </div>
                                </div>

                                <div
                                  v-if="showPlaceholder(msn, t.value)"
                                  class="drop-box"
                                  :class="{
                                    'is-uploading': uploadingKey === bucketKeyOf(msn, t.value)
                                  }"
                                  @click="triggerPick(msn, t.value)"
                                  @dragover.prevent
                                  @drop.prevent="onFileDrop($event, msn, t.value)"
                                >
                                  <template v-if="uploadingKey === bucketKeyOf(msn, t.value)">
                                    <ArtSvgIcon icon="ri:loader-4-line" />
                                    <span>{{ $t('page.productEditNew.uploading') }}</span>
                                  </template>
                                  <template v-else>
                                    <ArtSvgIcon icon="ri:image-add-line" />
                                    <span>{{ $t('page.productEditNew.uploadOrDrop') }}</span>
                                  </template>
                                </div>
                              </VueDraggable>
                            </div>
                          </ElTabPane>
                        </ElTabs>
                      </div>
                    </ElTabPane>
                  </ElTabs>
                </div>
              </ElTabPane>
            </ElTabs>

            <input
              ref="fileInputRef"
              type="file"
              accept="image/*"
              multiple
              class="img-hidden-input"
              @change="onFilePicked"
            />
          </section>

          <!-- 销售属性 -->
          <section id="salesAttr" class="art-card-sm edit-card">
            <div class="edit-card__head">
              <div class="edit-card__title">
                <ArtSvgIcon icon="ri:archive-line" />
                <span>{{ $t('page.productEditNew.salesAttributes') }}</span>
              </div>
              <span class="edit-card__desc">{{ $t('page.productEditNew.salesAttrDesc') }}</span>
            </div>

            <div class="sku-stats">
              <div class="sku-stat">
                <ArtSvgIcon icon="ri:price-tag-3-line" class="sku-stat__icon" />
                <div>
                  <div class="sku-stat__value">{{ skus.length }}</div>
                  <div class="sku-stat__label">{{ $t('page.productEditNew.skuCount') }}</div>
                </div>
              </div>
              <div class="sku-stat">
                <ArtSvgIcon icon="ri:stack-line" class="sku-stat__icon" />
                <div>
                  <div class="sku-stat__value">{{ totalStock }}</div>
                  <div class="sku-stat__label">{{ $t('page.productEditNew.totalStock') }}</div>
                </div>
              </div>
              <div class="sku-stat">
                <ArtSvgIcon icon="ri:palette-line" class="sku-stat__icon" />
                <div>
                  <div class="sku-stat__value">{{ colorAxis.length }}</div>
                  <div class="sku-stat__label">{{ $t('page.productEditNew.color') }}</div>
                </div>
              </div>
              <div class="sku-stat">
                <ArtSvgIcon icon="ri:ruler-line" class="sku-stat__icon" />
                <div>
                  <div class="sku-stat__value">{{ sizeAxis.length }}</div>
                  <div class="sku-stat__label">{{ $t('page.productEditNew.size') }}</div>
                </div>
              </div>
            </div>

            <!-- 颜色 -->
            <div id="colorAttr" class="attr-block">
              <div class="attr-block__head">
                <div class="attr-block__intro">
                  <h4>{{ $t('page.productEditNew.color') }}</h4>
                  <p>{{ $t('page.productEditNew.colorHint') }}</p>
                </div>
                <div class="attr-add">
                  <ElInput
                    v-model="newColor"
                    :placeholder="$t('page.productEditNew.colorPlaceholder')"
                    class="attr-add__input"
                    @keyup.enter="addColorAxis"
                  />
                  <ElButton type="primary" plain @click="addColorAxis">
                    {{ $t('page.productEditNew.addColor') }}
                  </ElButton>
                </div>
              </div>

              <div v-if="!colorAxis.length" class="attr-empty">
                {{ $t('page.productEditNew.noColors') }}
              </div>
              <div v-else class="color-grid">
                <div v-for="c in colorAxis" :key="c" class="color-card">
                  <div class="color-card__media" @click="openColorImages(c)">
                    <CompressedImage
                      v-if="colorCover(c)"
                      :src="colorCover(c)"
                      :width="176"
                      :height="235"
                      class="color-card__img"
                    />
                    <div v-else class="color-card__placeholder">
                      <ArtSvgIcon icon="ri:image-line" />
                      <span>{{ $t('page.productEditNew.noColorImages') }}</span>
                    </div>
                    <span class="color-card__count">{{
                      $t('page.productEditNew.colorImageCount', { count: colorImageCount(c) })
                    }}</span>
                  </div>
                  <div class="color-card__foot">
                    <span class="color-card__name" :title="c">{{
                      c || $t('page.productEditNew.default')
                    }}</span>
                    <button
                      type="button"
                      class="icon-btn"
                      :title="$t('page.productEditNew.manageColorImages')"
                      @click="openColorImages(c)"
                    >
                      <ArtSvgIcon icon="ri:image-edit-line" />
                    </button>
                    <button
                      type="button"
                      class="icon-btn"
                      :title="$t('page.productEditNew.renameColor')"
                      @click="renameColor(c)"
                    >
                      <ArtSvgIcon icon="ri:pencil-line" />
                    </button>
                    <button
                      type="button"
                      class="icon-btn is-danger"
                      :title="$t('page.productEditNew.removeColor')"
                      @click="removeColorAxis(c)"
                    >
                      <ArtSvgIcon icon="ri:delete-bin-line" />
                    </button>
                  </div>
                  <div class="color-card__code">
                    <span class="color-card__code-label">{{
                      $t('page.productEditNew.colorCode')
                    }}</span>
                    <ElInput
                      v-model="colorCodeDraft[c]"
                      :placeholder="$t('page.productEditNew.colorCodePlaceholder')"
                      maxlength="12"
                      class="color-card__code-input"
                      @change="applyColorCode(c)"
                    />
                  </div>
                  <div class="color-card__msn" :title="msnOfColorValue(c) ?? undefined">
                    {{ msnOfColorValue(c) || $t('page.productEditNew.msnFormula') }}
                  </div>
                </div>
              </div>
            </div>

            <!-- 尺码 -->
            <div id="sizeAttr" class="attr-block">
              <div class="attr-block__head">
                <div class="attr-block__intro">
                  <h4>{{ $t('page.productEditNew.size') }}</h4>
                  <p>{{ $t('page.productEditNew.sizeHint') }}</p>
                </div>
                <div class="attr-add">
                  <ElInput
                    v-model="newSize"
                    :placeholder="$t('page.productEditNew.sizePlaceholder')"
                    class="attr-add__input"
                    @keyup.enter="addSizeAxis"
                  />
                  <ElButton type="primary" plain @click="addSizeAxis">
                    {{ $t('page.productEditNew.addSize') }}
                  </ElButton>
                </div>
              </div>

              <div class="chip-list">
                <span v-for="s in sizeAxis" :key="s" class="axis-chip">
                  {{ s || $t('page.productEditNew.default') }}
                  <button
                    type="button"
                    class="axis-chip__del"
                    :title="$t('page.productEditNew.removeSize')"
                    @click="removeSizeAxis(s)"
                  >
                    <ArtSvgIcon icon="ri:close-line" />
                  </button>
                </span>
                <span v-if="!sizeAxis.length" class="attr-empty">{{
                  $t('page.productEditNew.noSizes')
                }}</span>
              </div>
            </div>

            <!-- SKU 表格 -->
            <div id="skuInfo" class="attr-block">
              <div class="attr-block__head">
                <div class="attr-block__intro">
                  <h4>{{ $t('page.productEditNew.skuSpec') }}</h4>
                  <p>{{ $t('page.productEditNew.skuHint') }}</p>
                </div>
                <div class="sku-toolbar">
                  <ElButton v-if="emptyCells.length" type="primary" plain @click="onBatchGenerate">
                    <ArtSvgIcon icon="ri:apps-2-add-line" class="mr-1 text-sm" />
                    {{
                      $t('page.productEditNew.fillCombos', {
                        count: emptyCells.length
                      })
                    }}
                  </ElButton>
                  <ElTooltip
                    :content="$t('page.productEditNew.batchFillTooltip')"
                    placement="bottom"
                  >
                    <ElButton :disabled="!skus.length" @click="openFillDialog">
                      <ArtSvgIcon icon="ri:magic-line" class="mr-1 text-sm" />
                      {{ $t('page.productEditNew.batchFill') }}
                    </ElButton>
                  </ElTooltip>
                  <ElButton
                    type="danger"
                    plain
                    :disabled="!selectedSkus.length"
                    @click="onDeleteSelected"
                  >
                    <ArtSvgIcon icon="ri:delete-bin-line" class="mr-1 text-sm" />
                    {{
                      selectedSkus.length
                        ? $t('page.productEditNew.deleteSelectedCount', {
                            count: selectedSkus.length
                          })
                        : $t('page.productEditNew.deleteSelected')
                    }}
                  </ElButton>
                </div>
              </div>

              <ElTable
                v-if="skuRows.length"
                :data="skuRows"
                row-key="uid"
                border
                table-layout="auto"
                max-height="420"
                class="sku-table"
                @selection-change="onSkuSelectionChange"
              >
                <ElTableColumn type="selection" width="44" align="center" />
                <ElTableColumn
                  :label="$t('page.productEditNew.color')"
                  min-width="96"
                  align="center"
                  show-overflow-tooltip
                >
                  <template #default="{ row }">
                    <span class="sku-color">{{
                      row.color || $t('page.productEditNew.default')
                    }}</span>
                  </template>
                </ElTableColumn>
                <ElTableColumn
                  :label="$t('page.productEditNew.size')"
                  min-width="72"
                  align="center"
                  show-overflow-tooltip
                >
                  <template #default="{ row }">{{
                    row.size || $t('page.productEditNew.default')
                  }}</template>
                </ElTableColumn>
                <ElTableColumn :label="$t('page.productList.msn')" min-width="150" align="center">
                  <template #default="{ row }">
                    <ElInput
                      v-model="row.msn"
                      maxlength="64"
                      :placeholder="$t('page.productEditNew.msnPlaceholder')"
                      @input="syncMsnByColor(row)"
                    />
                  </template>
                </ElTableColumn>
                <ElTableColumn
                  :label="$t('page.productEditNew.productCode')"
                  min-width="200"
                  align="center"
                >
                  <template #default="{ row }">
                    <ElInput
                      v-model="row.productCode"
                      maxlength="64"
                      :placeholder="$t('page.productEditNew.productCodePlaceholder')"
                      @input="syncProductCodeByColor(row)"
                    />
                  </template>
                </ElTableColumn>
                <ElTableColumn
                  :label="$t('page.productEditNew.barcode')"
                  min-width="200"
                  align="center"
                >
                  <template #default="{ row }">
                    <ElInput
                      v-model="row.barcode"
                      maxlength="64"
                      :placeholder="$t('page.productEditNew.barcodePlaceholder')"
                    />
                  </template>
                </ElTableColumn>
                <ElTableColumn
                  :label="$t('page.productEditNew.skuId')"
                  min-width="190"
                  align="center"
                >
                  <template #default="{ row }">
                    <ElInput
                      v-model="row.skuId"
                      maxlength="64"
                      :placeholder="$t('page.productEditNew.skuIdPlaceholder')"
                    />
                  </template>
                </ElTableColumn>
                <ElTableColumn
                  :label="$t('page.productEditNew.marketPrice')"
                  min-width="110"
                  align="center"
                >
                  <template #default="{ row }">
                    <ElInputNumber
                      :model-value="row.marketPrice"
                      :min="0"
                      :precision="2"
                      :controls="false"
                      class="sku-inline-number"
                      @update:model-value="
                        (v: number | null | undefined) => setSkuNumber(row, 'marketPrice', v)
                      "
                    >
                      <template #prefix>¥</template>
                    </ElInputNumber>
                  </template>
                </ElTableColumn>
                <ElTableColumn
                  :label="$t('page.productEditNew.salePrice')"
                  min-width="110"
                  align="center"
                >
                  <template #default="{ row }">
                    <ElInputNumber
                      :model-value="row.salePrice"
                      :min="0"
                      :precision="2"
                      :controls="false"
                      class="sku-inline-number"
                      @update:model-value="
                        (v: number | null | undefined) => setSkuNumber(row, 'salePrice', v)
                      "
                    >
                      <template #prefix>¥</template>
                    </ElInputNumber>
                  </template>
                </ElTableColumn>
                <ElTableColumn
                  :label="$t('page.productEditNew.costPrice')"
                  min-width="110"
                  align="center"
                >
                  <template #default="{ row }">
                    <ElInputNumber
                      :model-value="row.costPrice ?? 0"
                      :min="0"
                      :precision="2"
                      :controls="false"
                      :disabled="!canEditPrice"
                      class="sku-inline-number"
                      @update:model-value="
                        (v: number | null | undefined) => setSkuNumber(row, 'costPrice', v)
                      "
                    >
                      <template #prefix>¥</template>
                    </ElInputNumber>
                  </template>
                </ElTableColumn>
                <ElTableColumn
                  :label="$t('page.productEditNew.floorPrice')"
                  min-width="110"
                  align="center"
                >
                  <template #default="{ row }">
                    <ElInputNumber
                      :model-value="row.floorPrice ?? 0"
                      :min="0"
                      :precision="2"
                      :controls="false"
                      :disabled="!canEditPrice"
                      class="sku-inline-number"
                      @update:model-value="
                        (v: number | null | undefined) => setSkuNumber(row, 'floorPrice', v)
                      "
                    >
                      <template #prefix>¥</template>
                    </ElInputNumber>
                  </template>
                </ElTableColumn>
                <ElTableColumn
                  :label="$t('page.productEditNew.stock')"
                  min-width="80"
                  align="center"
                >
                  <template #default="{ row }">
                    <span class="sku-stock-value">{{ row.stock || 0 }}</span>
                  </template>
                </ElTableColumn>
                <ElTableColumn
                  :label="$t('page.productEditNew.replenishable')"
                  min-width="88"
                  align="center"
                >
                  <template #default="{ row }">
                    <ElSwitch
                      :model-value="row.replenishable !== false"
                      :disabled="!canEditReplenish"
                      @change="
                        (v: string | number | boolean) => setSkuReplenishable(row, Boolean(v))
                      "
                    />
                  </template>
                </ElTableColumn>
                <ElTableColumn :label="$t('page.common.status')" min-width="72" align="center">
                  <template #default="{ row }">
                    <ElSwitch
                      :model-value="row.status === 1"
                      @change="(v: string | number | boolean) => setSkuStatus(row, v)"
                    />
                  </template>
                </ElTableColumn>
                <ElTableColumn
                  :label="$t('page.common.action')"
                  width="76"
                  align="center"
                  fixed="right"
                >
                  <template #default="{ row }">
                    <ElButton link type="danger" @click="onDeleteSkuRow(row)">
                      {{ $t('page.common.delete') }}
                    </ElButton>
                  </template>
                </ElTableColumn>
              </ElTable>

              <div v-else class="empty-state">
                <ArtSvgIcon icon="ri:table-line" class="empty-state__icon" />
                <p>
                  {{
                    colorAxis.length && sizeAxis.length
                      ? $t('page.productEditNew.noSkuHint')
                      : $t('page.productEditNew.noSkuAxisHint')
                  }}
                </p>
                <ElButton v-if="emptyCells.length" type="primary" plain @click="onBatchGenerate">
                  {{ $t('page.productEditNew.generateSkus', { count: emptyCells.length }) }}
                </ElButton>
              </div>
            </div>
          </section>

          <!-- 底部提交栏 -->
          <div class="submit-bar">
            <div class="submit-bar__hint">
              <span class="submit-bar__dot" :class="{ 'is-dirty': isDirty }"></span>
              {{
                isCreate
                  ? $t('page.productEditNew.submitCreateHint')
                  : isDirty
                    ? $t('page.productEditNew.dirtyHint')
                    : $t('page.productEditNew.savedHint')
              }}
            </div>
            <ElButton @click="goBack">{{ $t('page.productEditNew.backToList') }}</ElButton>
            <ElButton v-if="canSave" type="primary" :loading="submitting" @click="save">
              <ArtSvgIcon v-if="!submitting" icon="ri:save-line" class="mr-1 text-sm" />
              {{
                isCreate
                  ? $t('page.productEditNew.createProduct')
                  : $t('page.productEditNew.saveChanges')
              }}
            </ElButton>
          </div>
        </ElForm>
      </div>
    </div>

    <!-- 图片预览 -->
    <ElImageViewer
      v-if="viewerVisible"
      :url-list="previewUrls"
      :initial-index="viewerIndex"
      teleported
      @close="viewerVisible = false"
    />

    <!-- SKU 批量填充 -->
    <ElDialog
      v-model="fillDialog.visible"
      :title="$t('page.productEditNew.batchFillTitle')"
      width="460px"
      :close-on-click-modal="false"
      append-to-body
    >
      <div class="sku-fill__scope">
        {{ $t('page.productEditNew.fillScope', { count: fillTargets.length }) }}
        <span class="sku-fill__scope-tip">
          {{
            selectedSkus.length
              ? $t('page.productEditNew.fillScopeSelected')
              : $t('page.productEditNew.fillScopeAll')
          }}
        </span>
      </div>
      <div class="sku-fill__fields">
        <div class="sku-fill__field">
          <ElCheckbox v-model="fillDialog.marketPrice">{{
            $t('page.productEditNew.marketPrice')
          }}</ElCheckbox>
          <ElInputNumber
            v-model="fillDialog.marketPriceValue"
            :min="0"
            :precision="2"
            :controls="false"
            :disabled="!fillDialog.marketPrice"
            class="sku-fill__input"
          >
            <template #prefix>¥</template>
          </ElInputNumber>
        </div>
        <div class="sku-fill__field">
          <ElCheckbox v-model="fillDialog.salePrice">{{
            $t('page.productEditNew.salePrice')
          }}</ElCheckbox>
          <ElInputNumber
            v-model="fillDialog.salePriceValue"
            :min="0"
            :precision="2"
            :controls="false"
            :disabled="!fillDialog.salePrice"
            class="sku-fill__input"
          >
            <template #prefix>¥</template>
          </ElInputNumber>
        </div>
        <div class="sku-fill__field">
          <ElCheckbox v-model="fillDialog.costPrice" :disabled="!canEditPrice">{{
            $t('page.productEditNew.costPrice')
          }}</ElCheckbox>
          <ElInputNumber
            v-model="fillDialog.costPriceValue"
            :min="0"
            :precision="2"
            :controls="false"
            :disabled="!canEditPrice || !fillDialog.costPrice"
            class="sku-fill__input"
          >
            <template #prefix>¥</template>
          </ElInputNumber>
        </div>
        <div class="sku-fill__field">
          <ElCheckbox v-model="fillDialog.floorPrice" :disabled="!canEditPrice">{{
            $t('page.productEditNew.floorPrice')
          }}</ElCheckbox>
          <ElInputNumber
            v-model="fillDialog.floorPriceValue"
            :min="0"
            :precision="2"
            :controls="false"
            :disabled="!canEditPrice || !fillDialog.floorPrice"
            class="sku-fill__input"
          >
            <template #prefix>¥</template>
          </ElInputNumber>
        </div>
        <div class="sku-fill__field">
          <ElCheckbox v-model="fillDialog.status">{{ $t('page.common.status') }}</ElCheckbox>
          <ElSelect
            v-model="fillDialog.statusValue"
            :disabled="!fillDialog.status"
            class="sku-fill__input"
          >
            <ElOption :label="$t('page.common.enabled')" :value="1" />
            <ElOption :label="$t('page.common.disabled')" :value="0" />
          </ElSelect>
        </div>
      </div>
      <template #footer>
        <ElButton @click="fillDialog.visible = false">{{ $t('page.common.cancel') }}</ElButton>
        <ElButton type="primary" @click="onApplyFill">
          {{ $t('page.productEditNew.applyToCount', { count: fillTargets.length }) }}
        </ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import {
    ElAnchor,
    ElAnchorLink,
    ElButton,
    ElCheckbox,
    ElDialog,
    ElForm,
    ElFormItem,
    ElInput,
    ElInputNumber,
    ElSelect,
    ElOption,
    ElSwitch,
    ElTable,
    ElTableColumn,
    ElTabs,
    ElTabPane,
    ElTooltip,
    ElImage,
    ElImageViewer,
    ElProgress,
    ElMessage,
    ElMessageBox,
    type FormInstance,
    type FormRules
  } from 'element-plus'
  import { VueDraggable } from 'vue-draggable-plus'
  import { useI18n } from 'vue-i18n'
  import { usePermission } from '@/hooks/core/usePermission'
  import CompressedImage from '@/components/business/compressed-image.vue'
  import CompressedImg from '@/components/business/compressed-img.vue'
  import { useWorktabStore } from '@/store/modules/worktab'
  import { PAGE_STALE_KEYS, usePageStaleStore } from '@/store/modules/page-stale'
  import { resolveAssetUrl } from '@/utils/asset'
  import { uploadByChunks } from '@/utils/chunkUpload'
  import { sortSizes } from '@/utils/size-order'
  import {
    fetchProductDetail,
    createProduct,
    updateProduct,
    addProductImage,
    updateProductImage,
    deleteProductImage,
    addSku,
    updateSku,
    deleteSku,
    fetchProductBrands,
    type ProductDetailVO,
    type ProductImageEntity,
    type ProductSkuEntity,
    type ProductBrand
  } from '@/api/product'

  defineOptions({ name: 'ProductEditPage' })

  const route = useRoute()
  const router = useRouter()
  const { t } = useI18n()
  // 缓存组件中的 route 是全局响应式的，异步回调时必须使用进入页面时的路径，避免改到其他页签
  const tabPath = route.path
  const worktabStore = useWorktabStore()
  const pageStaleStore = usePageStaleStore()

  // ====================== 基础状态 ======================

  const idParam = String(route.params.id ?? 'new')
  const isCreate = idParam === 'new'
  const productId = isCreate ? 0 : Number(idParam)
  const { hasPermission } = usePermission()
  const canEditPrice = computed(() => hasPermission('product:list:price-import'))
  const canEditSupplier = computed(() => hasPermission('product:list:supplier-edit'))
  const canEditReplenish = computed(() => hasPermission('product:list:replenish-edit'))
  const canSave = computed(() =>
    isCreate ? hasPermission('product:list:create') : hasPermission('product:list:edit')
  )
  /** 新建页首次落库后的商品 id：保存中途失败重试时复用，避免重复创建 */
  let createdProductId = 0

  const loading = ref(false)
  const submitting = ref(false)
  const formRef = ref<FormInstance>()
  const detail = ref<ProductDetailVO | null>(null)

  /** 时间展示：2026-12-01T10:10:10 → 2026-12-01 10:10，空值显示 - */
  const formatMetaTime = (value?: string | null) => {
    if (!value) return '-'
    const text = String(value).replace('T', ' ')
    return text.length > 16 ? text.slice(0, 16) : text
  }


  const form = ref({
    name: '',
    osn: '',
    spuId: '',
    msn: '' as string | '',
    category: '',
    brandSn: '',
    supplier: '',
    supplierCode: '',
    marketPrice: 0,
    salePrice: 0,
    status: 1,
    tags: [] as string[],
    replenishable: true,
    leadTimeDays: 10,
    replenishMoq: 0
  })

  const brands = ref<ProductBrand[]>([])
  /** 品牌下拉：兼容历史商品上未建档的 SN，保留当前值可见 */
  const brandOptions = computed<ProductBrand[]>(() => {
    const current = form.value.brandSn
    if (current && !brands.value.some((b) => b.brandSn === current)) {
      return [
        ...brands.value,
        {
          brandSn: current,
          brandName: t('page.productEditNew.unmaintainedBrand')
        }
      ]
    }
    return brands.value
  })

  const loadBrands = async () => {
    try {
      brands.value = await fetchProductBrands()
    } catch {
      brands.value = []
    }
  }

  const onBrandDropdown = (visible: boolean) => {
    if (visible) loadBrands()
  }

  const rules: FormRules = {
    name: [
      {
        required: true,
        message: t('page.common.inputRequired', { field: t('page.productEditNew.productName') }),
        trigger: 'blur'
      }
    ],
    osn: [
      {
        required: true,
        message: t('page.common.inputRequired', { field: t('page.productList.osn') }),
        trigger: 'blur'
      }
    ],
    brandSn: [
      {
        required: true,
        message: t('page.common.selectRequired', { field: t('page.productEditNew.brand') }),
        trigger: 'change'
      }
    ]
  }

  // ====================== 页头与吸顶偏移 ======================

  const ANCHOR_CONTAINER = '.shell-content__inner'
  const editHeaderRef = ref<HTMLElement>()
  const headerTop = ref(0)
  const stickyTop = ref(0)
  const anchorOffset = computed(() => Math.max(stickyTop.value - 4, 0))

  /** 页面滚动容器已改为 .shell-content__inner，页头吸顶从滚动区顶部开始 */
  const measureHeaderTop = () => {
    headerTop.value = 0
    stickyTop.value = (editHeaderRef.value?.offsetHeight ?? 0) + 16
  }

  const coverImage = computed(() => {
    if (!images.value.length) return ''
    // 优先款级主图(1图) → 任意主图 → 款级列表图(50图) → 任意列表图 → 第一张图
    const kuanMain = images.value.find(
      (i) => effectiveMsn(i) === null && normImgType(i.imageType) === 'main'
    )
    if (kuanMain) return kuanMain.url
    const anyMain = images.value.find((i) => normImgType(i.imageType) === 'main')
    if (anyMain) return anyMain.url
    const kuanList = images.value.find(
      (i) => effectiveMsn(i) === null && normImgType(i.imageType) === 'list'
    )
    if (kuanList) return kuanList.url
    const anyList = images.value.find((i) => normImgType(i.imageType) === 'list')
    if (anyList) return anyList.url
    return images.value[0].url
  })

  const headerTitle = computed(
    () =>
      form.value.name ||
      (isCreate ? t('page.productEditNew.addProduct') : t('page.productEditNew.productEdit'))
  )
  /** 页签标题：商品编辑 · {osn}；新增态 / osn 为空时只显示「商品编辑」 */
  const tabTitle = computed(() =>
    form.value.osn
      ? t('page.productEditNew.productEditWithOsn', { osn: form.value.osn })
      : t('page.productEditNew.productEdit')
  )
  const headerSubtitle = computed(() => {
    const parts: string[] = []
    if (form.value.osn) parts.push(`OSN ${form.value.osn}`)
    return parts.join(' · ') || (isCreate ? t('page.productEditNew.fillBasicInfoHint') : '')
  })

  const goBack = async () => {
    if (isDirty.value) {
      try {
        await ElMessageBox.confirm(
          t('page.productEditNew.leaveConfirm'),
          t('page.productEditNew.unsaved'),
          {
            type: 'warning',
            confirmButtonText: t('page.productEditNew.leave'),
            cancelButtonText: t('page.productEditNew.continueEditing')
          }
        )
      } catch {
        return
      }
    }
    router.push('/product/list')
  }

  const toggleStatus = (val: string | number | boolean) => {
    form.value.status = val ? 1 : 0
  }

  // ====================== 校验与错误定位 ======================

  type ValidationErrorItem = { field: string; message: string }
  const validationErrors = ref<ValidationErrorItem[]>([])

  const validateForm = async (): Promise<boolean> => {
    validationErrors.value = []
    if (!formRef.value) return true
    try {
      await formRef.value.validate()
      return true
    } catch (fields) {
      const map = (fields || {}) as Record<string, Array<{ message?: string }>>
      validationErrors.value = Object.entries(map).map(([field, list]) => ({
        field,
        message: list?.[0]?.message || t('page.productEditNew.fieldInvalid')
      }))
      return false
    }
  }

  const revalidate = async () => {
    if (await validateForm()) ElMessage.success(t('page.productEditNew.validationPassed'))
  }

  const scrollToField = (field: string) => {
    formRef.value?.scrollToField(field)
  }

  // ====================== 脏状态检测 ======================

  let snapshot = ''

  const buildSnapshot = () =>
    JSON.stringify({
      ...form.value,
      tags: [...form.value.tags].sort(),
      colors: [...colorAxis.value],
      colorCodes: { ...colorCodeMap.value },
      sizes: [...sizeAxis.value],
      images: images.value.map((img) => [
        img.uid,
        img.id ?? null,
        effectiveMsn(img),
        normImgType(img.imageType),
        img.url,
        img.position ?? 0
      ]),
      skus: skus.value.map((s) => [s.uid, s.id ?? null, skuFieldsKey(s)])
    })

  const isDirty = computed(() => !loading.value && snapshot !== buildSnapshot())

  // ====================== 图片管理 ======================

  const IMAGE_TYPES = [
    { value: 'main', label: t('page.productEditNew.mainImage') },
    { value: 'list', label: t('page.productEditNew.listImage') },
    { value: 'transparent', label: t('page.productEditNew.transparentImage') },
    { value: 'detail', label: t('page.productEditNew.detailImage') },
    { value: 'hangtag', label: t('page.productEditNew.hangtagImage') },
    { value: 'fabric_lining', label: t('page.productEditNew.fabricLiningImage') }
  ]
  const SINGLE_TYPES = new Set(['list', 'transparent'])
  const isSingleType = (t: string) => SINGLE_TYPES.has(t)
  /** 多图类型的额外张数上限（未列出的多图类型不限制） */
  const TYPE_MAX_LIMITS: Record<string, number> = { fabric_lining: 5 }

  /** 草稿态行：本地新增尚未落库时没有后端 id，用 uid 作稳定标识 */
  type DraftImage = ProductImageEntity & { uid: string }
  type DraftSku = ProductSkuEntity & { uid: string }

  let uidSeq = 0
  const nextUid = (prefix: string) => `${prefix}-${++uidSeq}`

  const images = ref<DraftImage[]>([])

  /** 后端枚举序列化为大写 NAME，统一归一小写再比较 */
  const normImgType = (t?: string) => (t || '').toLowerCase()
  const maxCountOf = (t: string): number | null =>
    isSingleType(t) ? 1 : (TYPE_MAX_LIMITS[normImgType(t)] ?? null)
  const typeLabel = (t: string) => IMAGE_TYPES.find((i) => i.value === normImgType(t))?.label || t

  /**
   * 货号分组键（款/货归属）：
   * ① img.msn 非空 → 权威值（新上传 / 已显式保存）；
   * ② 否则解析 url 路径兼容历史 zip 导入：定位 osn 段，其后 ≥2 段取第 1 段为货号，
   *    仅文件名或 product-image/yyyyMM/<hash>（无 osn）→ 款级 null。
   */
  const effectiveMsn = (img: ProductImageEntity): string | null => {
    if (img.msn && img.msn.trim()) return img.msn.trim()
    const raw = (img.url || '').trim()
    if (!raw) return null
    let path = raw
    const proto = path.match(/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\/[^/\\]*(.*)$/)
    if (proto) path = proto[1]
    const segs = path.split(/[/\\]+/).filter(Boolean)
    const cleaned = segs[0] === 'uploads' ? segs.slice(1) : segs
    const osn = (form.value.osn || '').trim()
    const osnIdx = osn ? cleaned.indexOf(osn) : -1
    if (osnIdx < 0) return null
    const after = cleaned.slice(osnIdx + 1)
    return after.length >= 2 ? after[0] : null
  }

  // ---- 保存时的 diff 基线：图片/SKU 均为本地草稿，点保存才落库 ----
  const imageFieldsKey = (msn: string | null, type: string, position: number) =>
    JSON.stringify([msn, type, position])
  const imageOrigin = new Map<number, string>()
  const removedImageIds = new Set<number>()
  const skuFieldsKey = (s: ProductSkuEntity) =>
    JSON.stringify([
      s.msn,
      s.productCode,
      s.skuId,
      s.barcode,
      s.color,
      s.size,
      s.marketPrice,
      s.salePrice,
      s.costPrice,
      s.floorPrice,
      s.replenishable !== false,
      s.status
    ])
  const skuOrigin = new Map<number, string>()
  const removedSkuIds = new Set<number>()

  // ---- 分桶渲染模型：款级 + 每个货号分组 × 5 类型 ----
  const KUAN_KEY = '__kuan__'
  // 图片归属 Tab：kuan=款号图 / huo=货号图（色号图）
  const imgTab = ref<'kuan' | 'huo'>('kuan')
  // 类型子切换：款级一个；每个货号分组各自记忆当前类型
  const kuanTypeTab = ref('main')
  const huoTypeTabMap = reactive<Record<string, string>>({})
  const bucketMap = reactive<Record<string, DraftImage[]>>({})
  const bucketKeyOf = (msn: string | null, type: string) => `${msn ?? KUAN_KEY}|${type}`

  const kuanImageCount = computed(
    () => images.value.filter((img) => effectiveMsn(img) === null).length
  )
  const huoImageCount = computed(() => images.value.length - kuanImageCount.value)

  /** 前端临时新增的空货号分组（尚未随图片持久化，刷新后可消失） */
  const extraMsnGroups = ref<string[]>([])

  const derivedMsnGroups = computed(() => {
    const set = new Set<string>()
    images.value.forEach((img) => {
      const m = effectiveMsn(img)
      if (m) set.add(m)
    })
    return Array.from(set).sort()
  })

  const allMsnGroups = computed(() => {
    const set = new Set<string>(derivedMsnGroups.value)
    extraMsnGroups.value.forEach((m) => {
      const v = m.trim()
      if (v) set.add(v)
    })
    return Array.from(set).sort()
  })

  /** 货号分组 Tab：默认选中第一个分组，分组增删后自动校正 */
  const huoGroupTab = ref('')
  watch(
    allMsnGroups,
    (list) => {
      if (!list.length) {
        huoGroupTab.value = ''
        return
      }
      if (!list.includes(huoGroupTab.value)) huoGroupTab.value = list[0]
    },
    { immediate: true }
  )

  /** 货号分组 → 颜色名：取同货号 SKU 的颜色（无匹配则为空） */
  const colorNameOfMsn = (msn: string): string =>
    (skus.value.find((s) => (s.msn || '').trim() === msn)?.color || '').trim()

  /** Tab 标题：货号(颜色)，无颜色时仅显示货号 */
  const msnTabLabel = (msn: string): string => {
    const color = colorNameOfMsn(msn)
    return color ? `${msn}(${color})` : msn
  }

  const ensureMsnBuckets = (msn: string) => {
    if (!huoTypeTabMap[msn]) huoTypeTabMap[msn] = 'main'
    IMAGE_TYPES.forEach((t) => {
      const k = bucketKeyOf(msn, t.value)
      if (!bucketMap[k]) bucketMap[k] = []
    })
  }

  /** 依据 images + 分组重建所有桶 */
  const rebuildBuckets = () => {
    Object.keys(bucketMap).forEach((k) => delete bucketMap[k])
    const groups: (string | null)[] = [null, ...allMsnGroups.value]
    const map: Record<string, DraftImage[]> = {}
    groups.forEach((msn) => {
      IMAGE_TYPES.forEach((t) => {
        map[bucketKeyOf(msn, t.value)] = []
      })
    })
    images.value.forEach((img) => {
      const k = bucketKeyOf(effectiveMsn(img), normImgType(img.imageType))
      if (!map[k]) map[k] = []
      map[k].push(img)
    })
    Object.values(map).forEach((arr) => arr.sort((a, b) => (a.position ?? 0) - (b.position ?? 0)))
    Object.assign(bucketMap, map)
    allMsnGroups.value.forEach((m) => {
      if (!huoTypeTabMap[m]) huoTypeTabMap[m] = 'main'
    })
  }

  const bucketCount = (msn: string | null, type: string) =>
    bucketMap[bucketKeyOf(msn, type)]?.length ?? 0

  /** 有张数上限的类型（单图限 1 张、面料&内里图限 5 张）满了不再显示虚线框 */
  const showPlaceholder = (msn: string | null, type: string) => {
    const max = maxCountOf(type)
    if (max === null) return true
    return bucketCount(msn, type) < max
  }

  /**
   * 颜色对应的货号分组改名：图片归属、临时分组与 Tab 记忆一并迁移。
   * oldGroup / newGroup 为分组键（货号，或未设色号时的颜色名）。
   */
  const migrateColorGroup = (oldGroup: string, newGroup: string) => {
    if (!newGroup || oldGroup === newGroup) return
    if (oldGroup) {
      images.value.forEach((img) => {
        if (effectiveMsn(img) === oldGroup) img.msn = newGroup
      })
      extraMsnGroups.value = extraMsnGroups.value.map((m) => (m === oldGroup ? newGroup : m))
      if (huoTypeTabMap[oldGroup]) {
        huoTypeTabMap[newGroup] = huoTypeTabMap[oldGroup]
        delete huoTypeTabMap[oldGroup]
      }
      if (huoGroupTab.value === oldGroup) huoGroupTab.value = newGroup
    }
    if (!allMsnGroups.value.includes(newGroup)) extraMsnGroups.value.push(newGroup)
    extraMsnGroups.value = Array.from(new Set(extraMsnGroups.value))
    ensureMsnBuckets(newGroup)
    rebuildBuckets()
  }

  // ---- 颜色 / 货号联动：货号 = 款号 + 色号 ----
  /** 颜色 → 色号（货号后缀） */
  const colorCodeMap = ref<Record<string, string>>({})
  /** 色号输入草稿：回车/失焦后提交，避免输入过程中色图分组跳动 */
  const colorCodeDraft = reactive<Record<string, string>>({})

  const colorCodeOf = (color: string) => (colorCodeMap.value[color] ?? '').trim()

  /** 历史货号反推色号：仅当货号以当前款号开头时可用 */
  const colorCodeFromMsn = (msn: string): string => {
    const osn = (form.value.osn || '').trim()
    const value = (msn || '').trim()
    if (!osn || !value || !value.startsWith(osn)) return ''
    return value.slice(osn.length)
  }

  /** 颜色对应的货号：款号 + 色号 */
  const msnOfColor = (color: string): string => {
    const osn = (form.value.osn || '').trim()
    const code = colorCodeOf(color)
    return osn && code ? `${osn}${code}` : ''
  }

  /** 颜色卡片实际挂载的图片桶键：优先同色货号分组，其次颜色名本身 */
  const bucketKeyOfColor = (color: string) => msnOfColor(color) || color

  const colorImages = (color: string) => {
    const list: ProductImageEntity[] = []
    IMAGE_TYPES.forEach((t) => {
      const arr = bucketMap[bucketKeyOf(bucketKeyOfColor(color), t.value)]
      if (arr?.length) list.push(...arr)
    })
    return list
  }

  const colorImageCount = (color: string) => colorImages(color).length

  const colorCover = (color: string) => {
    const key = bucketKeyOfColor(color)
    const main = bucketMap[bucketKeyOf(key, 'main')]?.[0]
    if (main) return main.url
    const list = bucketMap[bucketKeyOf(key, 'list')]?.[0]
    if (list) return list.url
    return colorImages(color)[0]?.url || ''
  }

  const scrollToId = (id: string) => {
    const container = document.querySelector<HTMLElement>(ANCHOR_CONTAINER)
    const el = document.getElementById(id)
    if (!container || !el) return
    const target =
      el.getBoundingClientRect().top -
      container.getBoundingClientRect().top +
      container.scrollTop -
      stickyTop.value
    container.scrollTo({ top: Math.max(target, 0), behavior: 'smooth' })
  }

  const switchImageTab = (tab: 'kuan' | 'huo') => {
    imgTab.value = tab
    nextTick(() => {
      setTimeout(() => scrollToId(tab === 'kuan' ? 'kuan-images' : 'huo-images'), 80)
    })
  }

  const openColorImages = (color: string) => {
    const name = color.trim()
    if (!name) {
      ElMessage.warning(t('page.productEditNew.colorNameRequired'))
      return
    }
    // 已有同色货号分组时直接切到该分组，否则以颜色名新建分组
    const derived = msnOfColor(name)
    const group = derived || (allMsnGroups.value.includes(name) ? name : '')
    if (group && !allMsnGroups.value.includes(group)) {
      extraMsnGroups.value.push(group)
      ensureMsnBuckets(group)
    }
    if (group) {
      huoGroupTab.value = group
      const existing = IMAGE_TYPES.find((t) => bucketCount(group, t.value) > 0)
      huoTypeTabMap[group] = existing?.value || huoTypeTabMap[group] || 'main'
    } else {
      extraMsnGroups.value.push(name)
      huoTypeTabMap[name] = 'main'
      ensureMsnBuckets(name)
      huoTypeTabMap[name] = 'main'
      huoGroupTab.value = name
    }
    switchImageTab('huo')
  }

  // ---- 虚线框上传 ----
  const fileInputRef = ref<HTMLInputElement>()
  const uploadTarget = reactive<{ msn: string | null; type: string }>({ msn: null, type: '' })
  const uploadingKey = ref('')
  /** 上传中的占位卡：每张图独立显示本地预览与圆形进度，按选择顺序排列 */
  type UploadPlaceholder = { uid: string; previewUrl: string; percent: number }
  const uploadPlaceholders = reactive<Record<string, UploadPlaceholder[]>>({})

  const triggerPick = (msn: string | null, type: string) => {
    uploadTarget.msn = msn
    uploadTarget.type = type
    fileInputRef.value?.click()
  }

  const onFilePicked = async (e: Event) => {
    const target = e.target as HTMLInputElement
    const files = Array.from(target.files ?? [])
    target.value = ''
    await uploadFilesToBucket(files, uploadTarget.msn, uploadTarget.type)
  }

  const onFileDrop = async (e: DragEvent, msn: string | null, type: string) => {
    await uploadFilesToBucket(Array.from(e.dataTransfer?.files ?? []), msn, type)
  }

  /** 多文件并发上传，全部完成后按选择顺序一次性加入分组 */
  const uploadFilesToBucket = async (files: File[], msn: string | null, type: string) => {
    let list = files
    if (!list.length) return
    if (uploadingKey.value) {
      ElMessage.warning(t('page.productEditNew.uploadingWait'))
      return
    }
    if (isSingleType(type)) {
      if (bucketCount(msn, type) >= 1) {
        ElMessage.warning(t('page.productEditNew.singleTypeLimit', { type: typeLabel(type) }))
        return
      }
      if (list.length > 1) {
        list = list.slice(0, 1)
        ElMessage.warning(t('page.productEditNew.singleTypeLimitFirst', { type: typeLabel(type) }))
      }
    } else {
      const max = maxCountOf(type)
      if (max !== null) {
        const remaining = max - bucketCount(msn, type)
        if (remaining <= 0) {
          ElMessage.warning(
            t('page.productEditNew.maxTypeLimit', { type: typeLabel(type), count: max })
          )
          return
        }
        if (list.length > remaining) {
          list = list.slice(0, remaining)
          ElMessage.warning(
            t('page.productEditNew.maxTypeLimitFirst', {
              type: typeLabel(type),
              count: max,
              remaining
            })
          )
        }
      }
    }

    const key = bucketKeyOf(msn, type)
    uploadingKey.value = key

    const placeholders = reactive<UploadPlaceholder[]>(
      list.map((file) => ({
        uid: nextUid('upload'),
        previewUrl: URL.createObjectURL(file),
        percent: 0
      }))
    )
    uploadPlaceholders[key] = placeholders

    const urls: (string | null)[] = list.map(() => null)

    await Promise.all(
      list.map(async (file, index) => {
        try {
          // 文件先传存储拿到 URL，图片记录本身只进本地草稿，点保存才写库
          const res = await uploadByChunks(file, {
            bizType: 'product-image',
            onProgress: (p) => (placeholders[index].percent = Math.min(99, Math.round(p)))
          })
          urls[index] = res.url
          placeholders[index].percent = 100
        } catch {
          urls[index] = null
        }
      })
    )

    placeholders.forEach((ph) => URL.revokeObjectURL(ph.previewUrl))
    delete uploadPlaceholders[key]
    uploadingKey.value = ''

    const base = bucketCount(msn, type)
    let added = 0
    urls.forEach((url) => {
      if (!url) return
      images.value.push({
        uid: nextUid('img'),
        osn: form.value.osn,
        msn: msn,
        imageType: type,
        url,
        position: base + added
      })
      added += 1
    })
    rebuildBuckets()

    const failed = list.length - added
    if (failed > 0 && added === 0) {
      ElMessage.error(t('page.productEditNew.imageUploadFailed'))
    } else {
      if (failed > 0) ElMessage.error(t('page.productEditNew.uploadSomeFailed', { count: failed }))
      ElMessage.success(
        added > 1
          ? t('page.productEditNew.imagesAddedCount', { count: added })
          : t('page.productEditNew.imagesAdded')
      )
    }
  }

  // ---- 拖拽：同桶改序 / 跨类型 / 跨货号 / 款↔货（仅本地草稿） ----
  const onBucketDragEnd = () => {
    Object.entries(bucketMap).forEach(([key, arr]) => {
      const sep = key.indexOf('|')
      const rawMsn = key.slice(0, sep)
      const type = key.slice(sep + 1)
      const targetMsn = rawMsn === KUAN_KEY ? null : rawMsn
      arr.forEach((img, idx) => {
        if (effectiveMsn(img) !== targetMsn) img.msn = targetMsn
        if (normImgType(img.imageType) !== type) img.imageType = type
        img.position = idx
      })
    })
  }

  // ---- 预览（按当前桶） ----
  const viewerVisible = ref(false)
  const viewerIndex = ref(0)
  const previewUrls = ref<string[]>([])

  const openBucketViewer = (msn: string | null, type: string, idx: number) => {
    const arr = bucketMap[bucketKeyOf(msn, type)] ?? []
    previewUrls.value = arr.map((i) => resolveAssetUrl(i.url))
    viewerIndex.value = idx
    viewerVisible.value = true
  }

  const removeImage = async (row: DraftImage) => {
    await ElMessageBox.confirm(
      t('page.productEditNew.deleteImageConfirm'),
      t('page.productEditNew.deleteImageTitle'),
      {
        type: 'warning',
        confirmButtonText: t('page.common.delete'),
        cancelButtonText: t('page.common.cancel')
      }
    )
    if (row.id) removedImageIds.add(row.id)
    images.value = images.value.filter((img) => img.uid !== row.uid)
    rebuildBuckets()
  }

  /** 清空某个分组的多图类型（主图/详情图/吊牌图/面料&内里图），保存后生效 */
  const clearBucket = async (msn: string | null, type: string) => {
    const rows = [...(bucketMap[bucketKeyOf(msn, type)] ?? [])]
    if (!rows.length) return
    await ElMessageBox.confirm(
      t('page.productEditNew.clearBucketConfirm', {
        count: rows.length,
        type: typeLabel(type)
      }),
      t('page.productEditNew.clearBucketTitle'),
      {
        type: 'warning',
        confirmButtonText: t('page.productEditNew.clear'),
        cancelButtonText: t('page.common.cancel')
      }
    )
    const uids = new Set(rows.map((img) => img.uid))
    rows.forEach((img) => {
      if (img.id) removedImageIds.add(img.id)
    })
    images.value = images.value.filter((img) => !uids.has(img.uid))
    rebuildBuckets()
    ElMessage.success(t('page.productEditNew.clearedSaved'))
  }

  // ====================== SKU 管理（颜色 × 尺码矩阵） ======================

  const skus = ref<DraftSku[]>([])
  const selectedSkus = ref<DraftSku[]>([])
  /** 规格轴：颜色 / 尺码的组合决定可生成的 SKU */
  const colorAxis = ref<string[]>([])
  const sizeAxis = ref<string[]>([])
  const newColor = ref('')
  const newSize = ref('')

  const totalStock = computed(() => skus.value.reduce((sum, s) => sum + (s.stock || 0), 0))

  const skuMapKey = (color: string, size: string) =>
    `${JSON.stringify(color)}${JSON.stringify(size)}`

  /** 行顺序跟随颜色 / 尺码轴的维护顺序 */
  const axisOrder = (axis: string[], value: string) => {
    const idx = axis.indexOf(value)
    return idx < 0 ? Number.MAX_SAFE_INTEGER : idx
  }

  const skuRows = computed(() =>
    skus.value
      .slice()
      .sort(
        (a, b) =>
          axisOrder(colorAxis.value, a.color) - axisOrder(colorAxis.value, b.color) ||
          axisOrder(sizeAxis.value, a.size) - axisOrder(sizeAxis.value, b.size) ||
          a.uid.localeCompare(b.uid)
      )
  )

  /** 颜色 × 尺码组合中尚无 SKU 的空格（批量补齐用） */
  const emptyCells = computed(() => {
    const occupied = new Set(skus.value.map((s) => skuMapKey(s.color, s.size)))
    const cells: Array<{ color: string; size: string }> = []
    colorAxis.value.forEach((c) => {
      sizeAxis.value.forEach((s) => {
        if (!occupied.has(skuMapKey(c, s))) cells.push({ color: c, size: s })
      })
    })
    return cells
  })

  /** 把已存在 SKU 的颜色/尺码并入轴（保留用户已添加的空轴值） */
  const syncAxisFromSkus = () => {
    skus.value.forEach((s) => {
      if (!colorAxis.value.includes(s.color)) colorAxis.value.push(s.color)
      if (!sizeAxis.value.includes(s.size)) sizeAxis.value.push(s.size)
    })
    sizeAxis.value = sortSizes(sizeAxis.value)
  }

  const syncColorCodeDraft = () => {
    Object.keys(colorCodeDraft).forEach((k) => delete colorCodeDraft[k])
    colorAxis.value.forEach((c) => {
      colorCodeDraft[c] = colorCodeMap.value[c] ?? ''
    })
  }

  watch(
    colorAxis,
    (list) => {
      list.forEach((c) => {
        if (colorCodeDraft[c] === undefined) colorCodeDraft[c] = colorCodeMap.value[c] ?? ''
      })
      Object.keys(colorCodeDraft).forEach((k) => {
        if (!list.includes(k)) delete colorCodeDraft[k]
      })
    },
    { immediate: true }
  )

  /** 从已有 SKU / 主货号回填色号（仅识别“款号 + 色号”的历史数据） */
  const initColorCodes = () => {
    const map: Record<string, string> = {}
    skus.value.forEach((s) => {
      const color = (s.color || '').trim()
      if (!color || map[color] !== undefined) return
      const code = colorCodeFromMsn(s.msn || '')
      if (code) map[color] = code
    })
    const legacy = (form.value.msn || '').trim()
    const first = colorAxis.value[0]
    if (first && map[first] === undefined && legacy) {
      const code = colorCodeFromMsn(legacy)
      if (code) map[first] = code
    }
    colorCodeMap.value = map
    syncColorCodeDraft()
    // 每个已设色号的颜色都应有自己的色图分组页签
    colorAxis.value.forEach((c) => {
      const msn = msnOfColor(c)
      if (msn && !allMsnGroups.value.includes(msn)) extraMsnGroups.value.push(msn)
    })
  }

  /** 提交色号：同步 SKU 货号，并把该颜色的色图分组迁移到新货号 */
  const applyColorCode = (color: string, silent = false) => {
    const code = (colorCodeDraft[color] ?? '').trim()
    if (code === colorCodeOf(color)) {
      colorCodeDraft[color] = colorCodeOf(color)
      return
    }
    const osn = (form.value.osn || '').trim()
    if (code && !osn) {
      ElMessage.warning(t('page.productEditNew.osnRequired'))
      colorCodeDraft[color] = colorCodeOf(color)
      return
    }
    if (code) {
      const target = `${osn}${code}`
      if (colorAxis.value.some((c) => c !== color && msnOfColor(c) === target)) {
        ElMessage.warning(t('page.productEditNew.colorCodeInUse', { code }))
        colorCodeDraft[color] = colorCodeOf(color)
        return
      }
      const oldGroup = msnOfColor(color) || (allMsnGroups.value.includes(color) ? color : '')
      colorCodeMap.value[color] = code
      migrateColorGroup(oldGroup, target)
    } else {
      const oldGroup = msnOfColor(color)
      delete colorCodeMap.value[color]
      if (oldGroup) migrateColorGroup(oldGroup, color)
    }
    skus.value.forEach((s) => {
      if (s.color === color) s.msn = msnOfColor(color) || null
    })
    if (!silent) ElMessage.success(t('page.productEditNew.colorCodeUpdated'))
  }

  /** 保存前提交尚未失焦的色号输入，避免 Ctrl+S 时遗漏 */
  const commitColorCodeDrafts = () => {
    colorAxis.value.forEach((c) => {
      if ((colorCodeDraft[c] ?? '').trim() !== colorCodeOf(c)) applyColorCode(c, true)
    })
  }

  /** 新建时可先后填写款号与色号：款号变化后货号分组整体迁移 */
  watch(
    () => form.value.osn,
    (next, prev) => {
      const from = (prev || '').trim()
      const to = (next || '').trim()
      if (!from || from === to) return
      colorAxis.value.forEach((c) => {
        const code = colorCodeOf(c)
        if (code) migrateColorGroup(`${from}${code}`, `${to}${code}`)
      })
      skus.value.forEach((s) => {
        s.msn = msnOfColor(s.color) || null
      })
      syncColorCodeDraft()
    }
  )

  const addColorAxis = () => {
    const v = newColor.value.trim()
    if (!v) return
    if (colorAxis.value.includes(v)) {
      ElMessage.warning(t('page.productEditNew.colorExists'))
      return
    }
    colorAxis.value.push(v)
    colorCodeDraft[v] = ''
    newColor.value = ''
    // 同步建立色号分组，方便直接维护该颜色的色图（已存在同色货号分组时不重复建）
    if (!msnOfColor(v) && !allMsnGroups.value.includes(v)) {
      extraMsnGroups.value.push(v)
      ensureMsnBuckets(v)
    }
  }

  /** 修改颜色名称：同步 SKU 颜色；颜色名下临时建立的分组也一并改名（仅本地草稿） */
  const renameColor = async (color: string) => {
    let value = ''
    try {
      const res = await ElMessageBox.prompt(
        t('page.productEditNew.renameColorPrompt'),
        t('page.productEditNew.renameColor'),
        {
          inputValue: color,
          inputPlaceholder: t('page.productEditNew.colorNamePlaceholder'),
          confirmButtonText: t('page.common.confirm'),
          cancelButtonText: t('page.common.cancel'),
          inputValidator: (v: string) => {
            const name = (v || '').trim()
            if (!name) return t('page.productEditNew.colorNameEmpty')
            if (name !== color && colorAxis.value.includes(name))
              return t('page.productEditNew.colorExists')
            return true
          }
        }
      )
      value = res.value.trim()
    } catch {
      return
    }
    if (!value || value === color) return

    // 有 SKU 以该颜色作为货号时视为真实货号分组，只改颜色名；否则连同临时分组一起改名
    const msnLinked = skus.value.some((s) => (s.msn || '').trim() === color)
    const isTempGroup = !msnLinked && allMsnGroups.value.includes(color)

    // 色号跟随颜色名迁移（货号由款号 + 色号推导，重命名颜色不影响货号）
    const code = colorCodeMap.value[color]
    if (code !== undefined) {
      colorCodeMap.value[value] = code
      delete colorCodeMap.value[color]
    }
    colorCodeDraft[value] = colorCodeDraft[color] ?? ''
    delete colorCodeDraft[color]

    skus.value.forEach((s) => {
      if (s.color === color) s.color = value
    })
    colorAxis.value = colorAxis.value.map((c) => (c === color ? value : c))

    if (isTempGroup) {
      extraMsnGroups.value = extraMsnGroups.value.map((m) => (m === color ? value : m))
      images.value.forEach((img) => {
        if (effectiveMsn(img) === color) img.msn = value
      })
      if (huoTypeTabMap[color]) {
        huoTypeTabMap[value] = huoTypeTabMap[color]
        delete huoTypeTabMap[color]
      }
      if (huoGroupTab.value === color) huoGroupTab.value = value
      rebuildBuckets()
    }
    ElMessage.success(t('page.productEditNew.colorRenamed'))
  }

  const addSizeAxis = () => {
    const v = newSize.value.trim()
    if (!v) return
    if (sizeAxis.value.includes(v)) {
      ElMessage.warning(t('page.productEditNew.sizeExists'))
      return
    }
    sizeAxis.value = sortSizes([...sizeAxis.value, v])
    newSize.value = ''
  }

  /** 删除颜色轴：该颜色下已有 SKU 时需确认级联删除（仅本地草稿） */
  const removeColorAxis = async (color: string) => {
    const related = skus.value.filter((s) => s.color === color)
    // 先取分组名：删除 SKU 后颜色与货号的映射就断了
    const group = bucketKeyOfColor(color)
    if (related.length) {
      await ElMessageBox.confirm(
        t('page.productEditNew.removeColorConfirm', {
          color,
          count: related.length
        }),
        t('page.productEditNew.removeColor'),
        {
          type: 'warning',
          confirmButtonText: t('page.productEditNew.deleteTogether'),
          cancelButtonText: t('page.common.cancel')
        }
      )
      dropSkus(related)
    }
    colorAxis.value = colorAxis.value.filter((c) => c !== color)
    delete colorCodeMap.value[color]
    delete colorCodeDraft[color]
    // 前端临时建的空分组一并清掉，避免留下没有图片的空页签
    extraMsnGroups.value = extraMsnGroups.value.filter(
      (m) => (m !== group && m !== color) || images.value.some((img) => effectiveMsn(img) === m)
    )
  }

  const removeSizeAxis = async (size: string) => {
    const related = skus.value.filter((s) => s.size === size)
    if (related.length) {
      await ElMessageBox.confirm(
        t('page.productEditNew.removeSizeConfirm', {
          size,
          count: related.length
        }),
        t('page.productEditNew.removeSize'),
        {
          type: 'warning',
          confirmButtonText: t('page.productEditNew.deleteTogether'),
          cancelButtonText: t('page.common.cancel')
        }
      )
      dropSkus(related)
    }
    sizeAxis.value = sizeAxis.value.filter((s) => s !== size)
  }

  /** 从草稿中移除 SKU，已落库的记入待删除集合 */
  const dropSkus = (rows: DraftSku[]) => {
    const uids = new Set(rows.map((r) => r.uid))
    rows.forEach((r) => {
      if (r.id) removedSkuIds.add(r.id)
    })
    skus.value = skus.value.filter((s) => !uids.has(s.uid))
    selectedSkus.value = selectedSkus.value.filter((s) => !uids.has(s.uid))
  }

  /** 条码默认推导：款号-颜色-尺码（去空白），创建时可改，后端保证全局唯一 */
  const suggestBarcode = (color: string, size: string) =>
    `${form.value.osn || 'SKU'}-${color || t('page.productEditNew.default')}-${size || t('page.productEditNew.default')}`.replace(
      /\s+/g,
      ''
    )

  const onSkuSelectionChange = (rows: DraftSku[]) => {
    selectedSkus.value = rows
  }

  const setSkuNumber = (
    row: DraftSku,
    field: 'marketPrice' | 'salePrice' | 'costPrice' | 'floorPrice' | 'stock',
    value: number | null | undefined
  ) => {
    const num = Math.max(0, Number(value) || 0)
    row[field] = field === 'stock' ? Math.floor(num) : num
  }

  const setSkuStatus = (row: DraftSku, value: string | number | boolean) => {
    row.status = value ? 1 : 0
  }

  /** 是否可补货按颜色维护：改任意尺码，同色所有 SKU 同步 */
  const setSkuReplenishable = (row: DraftSku, value: boolean) => {
    row.replenishable = value
    skus.value.forEach((s) => {
      if (s.color === row.color) s.replenishable = value
    })
  }

  /** 商品编码按颜色维护：改任意尺码，同色所有 SKU 同步为同一编码 */
  const syncProductCodeByColor = (row: DraftSku) => {
    const code = (row.productCode || '').trim()
    row.productCode = code
    skus.value.forEach((s) => {
      if (s.color === row.color) s.productCode = code
    })
  }

  /** 货号按颜色维护：改任意尺码，同色所有 SKU 同步为同一货号 */
  const syncMsnByColor = (row: DraftSku) => {
    const msn = (row.msn || '').trim()
    row.msn = msn || null
    skus.value.forEach((s) => {
      if (s.color === row.color) s.msn = msn || null
    })
  }

  /** 载入时归一：同色商品编码以第一个已维护值为准，避免历史数据同色不一致 */
  const normalizeProductCodes = () => {
    const codeByColor = new Map<string, string>()
    skus.value.forEach((s) => {
      const code = (s.productCode || '').trim()
      if (code && !codeByColor.has(s.color)) codeByColor.set(s.color, code)
    })
    skus.value.forEach((s) => {
      if (codeByColor.has(s.color)) s.productCode = codeByColor.get(s.color)
    })
  }

  /** 批量填充目标：优先选中行，未选中时应用到全部 */
  const fillTargets = computed(() => (selectedSkus.value.length ? selectedSkus.value : skus.value))

  const fillDialog = reactive({
    visible: false,
    marketPrice: false,
    salePrice: false,
    costPrice: false,
    floorPrice: false,
    status: false,
    marketPriceValue: 0,
    salePriceValue: 0,
    costPriceValue: 0,
    floorPriceValue: 0,
    statusValue: 1
  })

  const openFillDialog = () => {
    if (!skus.value.length) {
      ElMessage.warning(t('page.productEditNew.noSkusToFill'))
      return
    }
    fillDialog.marketPrice = false
    fillDialog.salePrice = false
    fillDialog.costPrice = false
    fillDialog.floorPrice = false
    fillDialog.status = false
    fillDialog.marketPriceValue = form.value.marketPrice
    fillDialog.salePriceValue = form.value.salePrice
    fillDialog.costPriceValue = 0
    fillDialog.floorPriceValue = 0
    fillDialog.statusValue = 1
    fillDialog.visible = true
  }

  const onApplyFill = () => {
    if (
      !fillDialog.marketPrice &&
      !fillDialog.salePrice &&
      !fillDialog.costPrice &&
      !fillDialog.floorPrice &&
      !fillDialog.status
    ) {
      ElMessage.warning(t('page.productEditNew.selectFillField'))
      return
    }
    const targets = fillTargets.value
    targets.forEach((s) => {
      if (fillDialog.marketPrice)
        s.marketPrice = Math.max(0, Number(fillDialog.marketPriceValue) || 0)
      if (fillDialog.salePrice) s.salePrice = Math.max(0, Number(fillDialog.salePriceValue) || 0)
      if (fillDialog.costPrice) s.costPrice = Math.max(0, Number(fillDialog.costPriceValue) || 0)
      if (fillDialog.floorPrice) s.floorPrice = Math.max(0, Number(fillDialog.floorPriceValue) || 0)
      if (fillDialog.status) s.status = fillDialog.statusValue
    })
    fillDialog.visible = false
    ElMessage.success(t('page.productEditNew.filledCount', { count: targets.length }))
  }

  const onDeleteSkuRow = async (row: DraftSku) => {
    await ElMessageBox.confirm(
      t('page.productEditNew.deleteSkuConfirm', {
        color: row.color || t('page.productEditNew.default'),
        size: row.size || t('page.productEditNew.default')
      }),
      t('page.productEditNew.deleteSkuTitle'),
      {
        type: 'warning',
        confirmButtonText: t('page.common.delete'),
        cancelButtonText: t('page.common.cancel')
      }
    )
    dropSkus([row])
  }

  const onDeleteSelected = async () => {
    const rows = selectedSkus.value.slice()
    if (!rows.length) return
    await ElMessageBox.confirm(
      t('page.productEditNew.deleteSkusConfirm', { count: rows.length }),
      t('page.productEditNew.deleteSkuTitle'),
      {
        type: 'warning',
        confirmButtonText: t('page.common.delete'),
        cancelButtonText: t('page.common.cancel')
      }
    )
    dropSkus(rows)
  }

  /** 表格内条码可清空，保存前统一校验非空且不重复 */
  const validateSkus = () => {
    skus.value.forEach((s) => {
      s.barcode = (s.barcode || '').trim()
    })
    const missing = skus.value.filter((s) => !s.barcode).length
    if (missing) {
      ElMessage.warning(t('page.productEditNew.missingBarcode', { count: missing }))
      scrollToId('skuInfo')
      return false
    }
    const seen = new Set<string>()
    for (const s of skus.value) {
      if (seen.has(s.barcode)) {
        ElMessage.warning(t('page.productEditNew.duplicateBarcode', { barcode: s.barcode }))
        scrollToId('skuInfo')
        return false
      }
      seen.add(s.barcode)
    }
    return true
  }

  /** 同色商品编码：新增尺码沿用该颜色已维护的编码 */
  const productCodeOfColor = (color: string) =>
    skus.value.find((s) => s.color === color && s.productCode)?.productCode || ''

  /** 同色货号：优先沿用表格内已编辑的货号，其次按款号+色号推导 */
  const msnOfColorValue = (color: string) =>
    skus.value.find((s) => s.color === color && s.msn)?.msn || msnOfColor(color) || null

  /** 补齐：为当前所有空组合批量生成 SKU（先进草稿，保存时提交） */
  const onBatchGenerate = () => {
    const cells = emptyCells.value
    if (!cells.length) return
    cells.forEach((c) => {
      skus.value.push({
        uid: nextUid('sku'),
        osn: form.value.osn,
        msn: msnOfColorValue(c.color),
        productCode: productCodeOfColor(c.color),
        barcode: suggestBarcode(c.color, c.size),
        color: c.color,
        size: c.size,
        marketPrice: form.value.marketPrice,
        salePrice: form.value.salePrice,
        costPrice: null,
        floorPrice: null,
        replenishable: form.value.replenishable !== false,
        stock: 0,
        status: 1
      })
    })
    ElMessage.success(t('page.productEditNew.generatedSkus', { count: cells.length }))
  }

  // ====================== 数据加载与保存 ======================

  const loadDetail = async (id: number) => {
    loading.value = true
    try {
      detail.value = await fetchProductDetail(id)
      fillForm(detail.value.product)
      images.value = (detail.value.images || [])
        .slice()
        .sort((a, b) => a.position - b.position)
        .map((img) => ({ ...img, uid: nextUid('img') }))
      imageOrigin.clear()
      images.value.forEach((img) => {
        if (img.id) {
          imageOrigin.set(
            img.id,
            imageFieldsKey(effectiveMsn(img), normImgType(img.imageType), img.position ?? 0)
          )
        }
      })
      removedImageIds.clear()
      skus.value = (detail.value.skus || []).map((s) => ({
        ...s,
        uid: nextUid('sku'),
        replenishable: s.replenishable !== false
      }))
      normalizeProductCodes()
      skuOrigin.clear()
      skus.value.forEach((s) => {
        if (s.id) skuOrigin.set(s.id, skuFieldsKey(s))
      })
      removedSkuIds.clear()
      syncAxisFromSkus()
      extraMsnGroups.value = []
      initColorCodes()
      rebuildBuckets()
      snapshot = buildSnapshot()
      worktabStore.updateTabTitle(tabPath, tabTitle.value)
    } finally {
      loading.value = false
      nextTick(measureHeaderTop)
    }
  }

  // ====================== 草稿落库（保存时统一提交） ======================

  /** 按当前分桶把图片的新增/改归属/改排序/删除同步到后端 */
  const syncImages = async () => {
    for (const id of [...removedImageIds]) {
      await deleteProductImage(id)
      removedImageIds.delete(id)
    }
    const desired = new Map<string, { msn: string | null; type: string; position: number }>()
    Object.entries(bucketMap).forEach(([key, arr]) => {
      const sep = key.indexOf('|')
      const raw = key.slice(0, sep)
      const type = key.slice(sep + 1)
      arr.forEach((img, idx) => {
        desired.set(img.uid, { msn: raw === KUAN_KEY ? null : raw, type, position: idx })
      })
    })
    for (const img of images.value) {
      const d = desired.get(img.uid)
      if (!d) continue
      if (!img.id) {
        img.id = await addProductImage({
          osn: form.value.osn,
          msn: d.msn,
          imageType: d.type,
          url: img.url,
          position: d.position
        })
        imageOrigin.set(img.id, imageFieldsKey(d.msn, d.type, d.position))
        continue
      }
      if (imageOrigin.get(img.id) !== imageFieldsKey(d.msn, d.type, d.position)) {
        await updateProductImage(img.id, {
          imageType: d.type,
          position: d.position,
          msn: d.msn,
          msnChanged: true
        })
      }
    }
    removedImageIds.clear()
  }

  /** 按本地 SKU 列表同步删除/修改/新增到后端 */
  const syncSkus = async () => {
    for (const id of [...removedSkuIds]) {
      await deleteSku(id)
      removedSkuIds.delete(id)
    }
    for (const s of skus.value) {
      if (!s.id || skuOrigin.get(s.id) === skuFieldsKey(s)) continue
      await updateSku(s.id, {
        msn: s.msn || '',
        productCode: s.productCode ?? null,
        skuId: s.skuId ?? null,
        barcode: s.barcode,
        color: s.color,
        marketPrice: s.marketPrice,
        salePrice: s.salePrice,
        costPrice: s.costPrice ?? null,
        floorPrice: s.floorPrice ?? null,
        replenishable: s.replenishable !== false,
        status: s.status
      })
      skuOrigin.set(s.id, skuFieldsKey(s))
    }
    const created = skus.value.filter((s) => !s.id)
    for (const s of created) {
      const id = await addSku({
        osn: form.value.osn,
        msn: s.msn || null,
        productCode: s.productCode ?? null,
        skuId: s.skuId ?? null,
        barcode: s.barcode,
        color: s.color,
        size: s.size,
        marketPrice: s.marketPrice,
        salePrice: s.salePrice,
        costPrice: s.costPrice ?? null,
        floorPrice: s.floorPrice ?? null,
        replenishable: s.replenishable !== false,
        stock: 0
      })
      s.id = id
      // 新增接口固定启用，草稿中设为停用的需要补一次更新
      if (s.status === 0) {
        await updateSku(id, {
          msn: s.msn || '',
          productCode: s.productCode ?? null,
          skuId: s.skuId ?? null,
          barcode: s.barcode,
          color: s.color,
          marketPrice: s.marketPrice,
          salePrice: s.salePrice,
          costPrice: s.costPrice ?? null,
          floorPrice: s.floorPrice ?? null,
          status: 0
        })
      }
      skuOrigin.set(id, skuFieldsKey(s))
    }
    removedSkuIds.clear()
  }

  const fillForm = (p: ProductDetailVO['product']) => {
    form.value = {
      name: p.name || '',
      osn: p.osn || '',
      spuId: p.spuId || '',
      msn: p.msn || '',
      category: p.category || '',
      brandSn: p.brandSn || '',
      supplier: p.supplier || '',
      supplierCode: p.supplierCode || '',
      marketPrice: Number(p.marketPrice) || 0,
      salePrice: Number(p.salePrice) || 0,
      status: p.status ?? 1,
      tags: (p.tags || []).slice(),
      replenishable: p.replenishable !== false,
      leadTimeDays: Number(p.leadTimeDays) >= 0 ? Number(p.leadTimeDays) : 10,
      replenishMoq: Number(p.replenishMoq) >= 0 ? Number(p.replenishMoq) : 0
    }
  }

  const buildPayload = () => ({
    name: form.value.name,
    osn: form.value.osn,
    spuId: form.value.spuId,
    category: form.value.category,
    brandSn: form.value.brandSn,
    supplier: form.value.supplier,
    supplierCode: form.value.supplierCode,
    marketPrice: form.value.marketPrice,
    salePrice: form.value.salePrice,
    status: form.value.status,
    tags: [...form.value.tags],
    replenishable: skus.value.length
      ? skus.value.every((s) => s.replenishable !== false)
      : form.value.replenishable,
    leadTimeDays: form.value.leadTimeDays,
    replenishMoq: form.value.replenishMoq
  })

  const save = async () => {
    commitColorCodeDrafts()
    if (!(await validateForm())) {
      ElMessage.warning(t('page.productEditNew.completeRequired'))
      const first = validationErrors.value[0]
      if (first) scrollToField(first.field)
      return
    }
    if (!validateSkus()) return
    submitting.value = true
    try {
      let pid = productId
      if (isCreate) {
        if (!createdProductId) createdProductId = await createProduct(buildPayload())
        else await updateProduct(createdProductId, buildPayload())
        pid = createdProductId
      } else {
        await updateProduct(pid, buildPayload())
      }
      // 图片与 SKU 的增删改都攒在草稿里，统一在此落库
      await syncImages()
      await syncSkus()
      pageStaleStore.mark(PAGE_STALE_KEYS.productList)
      if (isCreate) {
        ElMessage.success(t('page.productEditNew.productCreated'))
        await router.replace(`/product/edit/${pid}`)
        // 新页面实例会自行加载详情，这里仅清理「新增商品」页签
        worktabStore.removeTab(tabPath)
        return
      }
      ElMessage.success(t('page.productEditNew.productSaved'))
      // 保存成功后关闭编辑页签，由标签页逻辑切回相邻页签
      worktabStore.removeTab(tabPath)
      return
    } finally {
      submitting.value = false
    }
  }

  /** Ctrl / Cmd + S 快捷保存（仅当前激活的页签监听） */
  const onKeydown = (e: KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault()
      save()
    }
  }

  // ====================== 生命周期 ======================

  onMounted(async () => {
    measureHeaderTop()
    window.addEventListener('resize', measureHeaderTop)
    await nextTick()
    measureHeaderTop()
    await loadBrands()

    if (isCreate) {
      worktabStore.updateTabTitle(tabPath, tabTitle.value)
      snapshot = buildSnapshot()
      return
    }
    if (!productId) {
      ElMessage.error(t('page.productEditNew.invalidProductId'))
      router.replace('/product/list')
      return
    }
    await loadDetail(productId)
  })

  onActivated(() => {
    measureHeaderTop()
    window.addEventListener('keydown', onKeydown)
  })

  onDeactivated(() => {
    window.removeEventListener('keydown', onKeydown)
  })

  onBeforeUnmount(() => {
    window.removeEventListener('resize', measureHeaderTop)
    window.removeEventListener('keydown', onKeydown)
  })
</script>

<style scoped lang="scss" src="./index.scss"></style>
