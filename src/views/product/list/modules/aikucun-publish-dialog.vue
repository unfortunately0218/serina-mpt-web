<!-- 一键发布到爱库存：上传图片预览 + 平台参数 + 批量发布 + 违禁词检查结果 -->
<template>
  <ElDialog
    :model-value="visible"
    :title="$t('page.productAikucunPublish.title')"
    width="960px"
    :close-on-click-modal="false"
    @update:model-value="visible = $event"
    @closed="onClosed"
  >
    <!-- 配置缺失引导 -->
    <ElAlert
      v-if="configMissing || catalogFailed"
      type="warning"
      :closable="false"
      class="guide-alert"
    >
      <template #title>
        {{ configMessage || $t('page.productAikucunPublish.catalogFailed') }}
      </template>
      <div class="guide-actions">
        <span>{{ $t('page.productAikucunPublish.configGuide') }}</span>
        <ElButton size="small" type="primary" @click="goConfig">{{
          $t('page.productAikucunPublish.goConfig')
        }}</ElButton>
      </div>
    </ElAlert>

    <!-- 顶部发布参数 -->
    <ElForm :model="publishParams" label-width="110px" class="pub-form" @submit.prevent>
      <ElFormItem :label="$t('page.productBrand.brand')" required>
        <ElSelect
          v-if="brandOptions.length"
          v-model="publishParams.brandId"
          :placeholder="$t('page.productAikucunPublish.selectBrand')"
          clearable
          style="width: 320px"
        >
          <ElOption v-for="b in brandOptions" :key="b.value" :label="b.label" :value="b.value" />
        </ElSelect>
        <template v-else>
          <span class="tip-text">{{ $t('page.productAikucunPublish.brandListFailed') }}</span>
          <ElButton link type="primary" size="small" :loading="catalogLoading" @click="loadCatalog">
            {{ $t('page.productAikucunPublish.reloadBrands') }}
          </ElButton>
        </template>
      </ElFormItem>

      <ElFormItem :label="$t('page.productAikucunPublish.platformCategory')" required>
        <template v-if="categoryRoots.length">
          <ElSelect
            v-model="catL1"
            :placeholder="$t('page.productAikucunPublish.categoryL1')"
            clearable
            style="width: 160px"
            @change="onCatL1Change"
          >
            <ElOption v-for="n in categoryRoots" :key="n.value" :label="n.label" :value="n.value" />
          </ElSelect>
          <ElSelect
            v-model="catL2"
            :placeholder="$t('page.productAikucunPublish.categoryL2')"
            clearable
            style="width: 160px; margin-left: 8px"
            :disabled="!catL1"
            @change="onCatL2Change"
          >
            <ElOption v-for="n in catL2Options" :key="n.value" :label="n.label" :value="n.value" />
          </ElSelect>
          <ElSelect
            v-model="catL3"
            :placeholder="$t('page.productAikucunPublish.categoryL3')"
            clearable
            style="width: 160px; margin-left: 8px"
            :disabled="!catL2"
            :loading="descendantLoading"
            @change="onCatL3Change"
          >
            <ElOption v-for="n in catL3Options" :key="n.value" :label="n.label" :value="n.value" />
          </ElSelect>
        </template>
        <template v-else>
          <span class="tip-text">{{ $t('page.productAikucunPublish.categoryListFailed') }}</span>
          <ElButton link type="primary" size="small" :loading="catalogLoading" @click="loadCatalog">
            {{ $t('page.productAikucunPublish.reloadCategories') }}
          </ElButton>
        </template>
      </ElFormItem>

      <!-- 成分/面料：固定必填，始终可见 -->
      <ElFormItem :label="$t('page.productAikucunPublish.material')" required>
        <ElInput
          v-model="publishParams.material"
          :maxlength="30"
          show-word-limit
          :placeholder="$t('page.productAikucunPublish.materialPlaceholder')"
          style="width: 320px"
        />
      </ElFormItem>

      <!-- 必填基本属性（选完三级类目后由平台 properties 渲染，跳过成分/面料 P1003） -->
      <template v-for="p in basicProps.filter((bp) => bp.code !== 'P1003')" :key="p.code">
        <ElFormItem :label="p.name" required>
          <ElSelect
            v-if="p.inputType === 2"
            v-model="basicValues[p.code]"
            multiple
            clearable
            :placeholder="$t('page.productAikucunPublish.multiSelect')"
            style="width: 320px"
          >
            <ElOption v-for="o in p.options" :key="o.value" :label="o.label" :value="o.value" />
          </ElSelect>
          <ElSelect
            v-else-if="p.inputType === 3"
            v-model="basicValues[p.code]"
            clearable
            :placeholder="$t('page.productAikucunPublish.selectPlaceholder')"
            style="width: 320px"
          >
            <ElOption v-for="o in p.options" :key="o.value" :label="o.label" :value="o.value" />
          </ElSelect>
          <ElInput
            v-else
            v-model="basicValues[p.code]"
            :maxlength="30"
            show-word-limit
            style="width: 320px"
          />
        </ElFormItem>
      </template>

      <ElFormItem :label="$t('page.productAikucunPublish.productType')" required>
        <ElSelect
          v-if="productTypeOptions.length"
          v-model="publishParams.productTypeCode"
          :placeholder="$t('page.productAikucunPublish.selectProductType')"
          clearable
          style="width: 320px"
        >
          <ElOption
            v-for="t in productTypeOptions"
            :key="t.value"
            :label="t.label"
            :value="t.value"
          />
        </ElSelect>
        <ElInput
          v-else
          v-model="publishParams.productTypeCode"
          :placeholder="$t('page.productAikucunPublish.productTypeCodePlaceholder')"
          style="width: 320px"
        />
      </ElFormItem>

      <ElFormItem :label="$t('page.productAikucunPublish.sevenDayReturn')" required>
        <ElSelect v-model="publishParams.sevenDayReturn" style="width: 200px">
          <ElOption :label="$t('page.productAikucunPublish.notSupported')" :value="0" />
          <ElOption :label="$t('page.productAikucunPublish.supported')" :value="1" />
          <ElOption :label="$t('page.productAikucunPublish.partiallySupported')" :value="2" />
          <ElOption :label="$t('page.productAikucunPublish.platformDefault')" :value="3" />
        </ElSelect>
      </ElFormItem>

      <ElFormItem :label="$t('page.productAikucunPublish.exchangeGoods')">
        <ElSwitch v-model="publishParams.exchangeGoods" />
      </ElFormItem>

      <ElFormItem :label="$t('page.productAikucunPublish.sizeImage')" required>
        <div class="size-img-wrap">
          <div v-if="sizeImageCandidates.length" class="size-img-grid">
            <div
              v-for="im in sizeImageCandidates"
              :key="im.id"
              class="size-img-card"
              :class="{ selected: sizeImageImageId === im.id }"
              @click="onPickSizeImageId(im.id)"
            >
              <ElImage :src="resolveAssetUrl(im.localUrl)" fit="contain" class="size-img" />
              <ElIcon v-if="sizeImageImageId === im.id" class="size-img-check">
                <Check />
              </ElIcon>
            </div>
          </div>
          <span v-else class="tip-text">{{ $t('page.productAikucunPublish.noDetailImages') }}</span>

          <!-- 已手动上传的高亮卡片（key 模式） -->
          <div v-if="sizeImageKey" class="size-img-card upload-card">
            <div class="upload-card__body">{{
              $t('page.productAikucunPublish.manualUploaded')
            }}</div>
            <ElIcon v-if="sizeImageImageId === undefined" class="size-img-check"><Check /></ElIcon>
          </div>

          <input
            ref="sizeFileInput"
            type="file"
            accept="image/*"
            style="display: none"
            @change="onPickSizeImage"
          />
          <div class="size-img-actions">
            <ElButton
              link
              type="primary"
              size="small"
              :loading="sizeUploading"
              @click="sizeFileInput?.click()"
            >
              {{
                sizeUploading
                  ? $t('page.productAikucunPublish.uploadingProgress', { percent: sizeProgress })
                  : $t('page.productAikucunPublish.manualUpload')
              }}
            </ElButton>
            <ElButton link size="small" @click="onClearSizeImage">{{
              $t('page.productAikucunPublish.clearSelection')
            }}</ElButton>
            <span v-if="sizeImageKey" class="tip-text">{{ sizeImageKey }}</span>
          </div>
        </div>
      </ElFormItem>

      <ElCollapse class="advanced">
        <ElCollapseItem :title="$t('page.productAikucunPublish.colorMsnTitle')" name="color">
          <div v-for="c in colorOptions" :key="c || 'default'" class="color-row">
            <span class="color-name">{{ c || $t('page.productAikucunPublish.defaultColor') }}</span>
            <ElInput
              v-model="colorMsn[c]"
              :placeholder="$t('page.productAikucunPublish.colorMsnPlaceholder')"
              size="small"
              style="width: 360px"
            />
          </div>
          <span v-if="!colorOptions.length" class="tip-text">{{
            $t('page.productAikucunPublish.noColors')
          }}</span>
        </ElCollapseItem>
      </ElCollapse>
    </ElForm>

    <!-- 将上传的图片 + 即时违禁词检查结果 -->
    <div class="plan-section">
      <div class="plan-head">
        <span class="plan-title">{{ $t('page.productAikucunPublish.imagesToUpload') }}</span>
        <span class="tip-text">
          {{
            $t('page.productAikucunPublish.imagesSummary', {
              count: totalPlanImages
            })
          }}
        </span>
      </div>

      <ElAlert v-if="planError" type="warning" :closable="false" class="plan-alert">
        <template #title>{{ planError }}</template>
        <div class="guide-actions">
          <span>{{ $t('page.productAikucunPublish.planLoadFailed') }}</span>
          <ElButton size="small" @click="refreshPlans">{{
            $t('page.productAikucunPublish.retry')
          }}</ElButton>
          <ElButton size="small" type="primary" @click="goConfig">{{
            $t('page.productAikucunPublish.goConfig')
          }}</ElButton>
        </div>
      </ElAlert>

      <div v-loading="planLoading" class="plan-area">
        <div v-for="entry in plans" :key="entry.productId" class="plan-card">
          <div class="plan-card__head">
            <div class="plan-card__title">
              <span class="osn">{{ entry.osn || `#${entry.productId}` }}</span>
              <span class="pname">{{ entry.productName }}</span>
            </div>
            <div class="plan-card__tags">
              <ElTag size="small" type="info">{{
                $t('page.productAikucunPublish.imageTag', { count: entry.images.length })
              }}</ElTag>
              <ElTag
                v-if="entry.result"
                size="small"
                :type="entry.result.success ? 'success' : 'danger'"
              >
                {{
                  entry.result.success
                    ? $t('page.productAikucunPublish.publishSuccess')
                    : $t('page.productAikucunPublish.publishFailed')
                }}
              </ElTag>
            </div>
          </div>

          <div v-if="entry.images.length" class="img-grid">
            <div
              v-for="(im, i) in entry.images"
              :key="`${im.localUrl}-${i}`"
              class="img-card"
              :class="imageCheckClass(entry, im)"
            >
              <ElImage :src="resolveAssetUrl(im.localUrl)" fit="cover" class="img-thumb" />
              <div class="img-meta">
                <span class="img-scene">{{ sceneLabel(im.sceneName) }}</span>
                <span v-if="im.msn" class="img-msn" :title="im.msn">{{ im.msn }}</span>
              </div>
              <div class="img-check" :title="imageCheckText(entry, im)">
                {{ imageCheckText(entry, im) }}
              </div>
            </div>
          </div>
          <ElEmpty
            v-else-if="!planLoading"
            :description="$t('page.productAikucunPublish.noPlanImages')"
            :image-size="48"
          />

          <div v-if="entry.error" class="plan-error">{{ entry.error }}</div>

          <div v-if="entry.check" class="check-summary">
            <div class="check-summary__head">
              <span class="check-summary__title" :class="entry.check.passed ? 'is-pass' : 'is-err'">
                {{
                  entry.check.passed
                    ? $t('page.productAikucunPublish.checkPassed')
                    : $t('page.productAikucunPublish.checkFailed')
                }}
              </span>
              <span class="tip-text">{{
                $t('page.productAikucunPublish.checkedWords', {
                  count: entry.check.checkedWords
                })
              }}</span>
            </div>
            <template v-if="entry.check.textHits.length">
              <div v-for="(hit, i) in entry.check.textHits" :key="i" class="hit-row">
                <ElTag type="danger" size="small">{{ hit.word }}</ElTag>
                <span class="hit-field">{{ hit.field }}</span>
                <span class="hit-value" :title="hit.value">{{ hit.value }}</span>
              </div>
            </template>
            <div v-else-if="!entry.check.checkedWords" class="check-pass">{{
              $t('page.productAikucunPublish.noForbiddenWords')
            }}</div>
          </div>

          <template v-if="entry.result">
            <ul v-if="entry.result.errors?.length" class="msgs err">
              <li v-for="(e, i) in entry.result.errors" :key="i">{{ e }}</li>
            </ul>
            <ul v-if="entry.result.warnings?.length" class="msgs warn">
              <li v-for="(w, i) in entry.result.warnings" :key="i">{{ w }}</li>
            </ul>
          </template>
        </div>
      </div>
    </div>

    <template #footer>
      <ElButton @click="visible = false">{{
        publishFinished ? $t('page.common.close') : $t('page.common.cancel')
      }}</ElButton>
      <ElButton
        type="primary"
        :loading="publishing"
        :disabled="configMissing || publishing || publishFinished || planLoading || planBlocked"
        :title="planBlocked ? $t('page.productAikucunPublish.blockedTooltip') : ''"
        @click="onPublish"
      >
        {{
          publishFinished
            ? $t('page.productAikucunPublish.publishCompleted')
            : productIds.length > 1
              ? $t('page.productAikucunPublish.confirmPublishCount', {
                  count: productIds.length
                })
              : $t('page.productAikucunPublish.confirmPublish')
        }}
      </ElButton>
    </template>
  </ElDialog>
</template>
<script setup lang="ts">
  import {
    ElAlert,
    ElButton,
    ElCollapse,
    ElCollapseItem,
    ElDialog,
    ElEmpty,
    ElForm,
    ElFormItem,
    ElIcon,
    ElImage,
    ElInput,
    ElMessage,
    ElMessageBox,
    ElOption,
    ElSelect,
    ElSwitch,
    ElTag
  } from 'element-plus'
  import { Check } from '@element-plus/icons-vue'
  import { useAikucunPublish } from './use-aikucun-publish'

  const props = defineProps<{
    visible: boolean
    productIds: number[]
  }>()

  const emit = defineEmits<{
    (e: 'update:visible', v: boolean): void
    (e: 'published'): void
  }>()

  const { resolveAssetUrl, visible,
    plans,
    planLoading,
    planError,
    publishing,
    publishFinished,
    totalPlanImages,
    configMissing,
    configMessage,
    brandOptions,
    categoryRoots,
    productTypeOptions,
    catalogFailed,
    catalogLoading,
    catL1,
    catL2,
    catL3,
    catL3Options,
    descendantLoading,
    basicProps,
    basicValues,
    sizeImageImageId,
    sizeImageKey,
    sizeUploading,
    sizeProgress,
    sizeFileInput,
    publishParams,
    colorOptions,
    colorMsn,
    catL2Options,
    sceneLabel,
    imageCheckClass,
    imageCheckText,
    planBlocked,
    sizeImageCandidates,
    onCatL1Change,
    onCatL2Change,
    onCatL3Change,
    onPickSizeImageId,
    onClearSizeImage,
    onPickSizeImage,
    loadCatalog,
    refreshPlans,
    onPublish,
    goConfig,
    onClosed } = useAikucunPublish(props, emit)
</script>

<style scoped lang="scss" src="./aikucun-publish-dialog.scss"></style>
