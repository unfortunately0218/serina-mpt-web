<template>
  <div class="auto-head">
    <div class="auto-head__main">
      <span class="auto-head__badge">
        <ArtSvgIcon :icon="icon" />
      </span>
      <div class="auto-head__text">
        <h2 class="auto-head__title">{{ title }}</h2>
        <p v-if="description" class="auto-head__desc">{{ description }}</p>
      </div>
    </div>
    <div v-if="$slots.default" class="auto-head__actions">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
  defineOptions({ name: 'AutomationHead' })

  withDefaults(
    defineProps<{
      title: string
      description?: string
      icon?: string
    }>(),
    {
      description: '',
      icon: 'ri:magic-line'
    }
  )
</script>

<style scoped lang="scss">
  .auto-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;

    &__main {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 0;
    }

    &__badge {
      width: 38px;
      height: 38px;
      flex-shrink: 0;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border-radius: 11px;
      font-size: 20px;
      color: var(--el-color-primary);
      background: var(--el-color-primary-light-9);
      border: 1px solid var(--el-color-primary-light-8);
    }

    &__title {
      margin: 0;
      font-size: 16px;
      font-weight: 600;
      line-height: 1.3;
      color: var(--el-text-color-primary);
    }

    &__desc {
      margin: 2px 0 0;
      font-size: 12px;
      line-height: 1.5;
      color: var(--el-text-color-secondary);
    }

    &__actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;

      // Element Plus 会给相邻按钮叠加 12px 外边距，与 gap 叠加后间距不一致；
      // 徽标包裹的按钮不参与该规则，导致第一个间隔偏窄。统一交给 gap 控制。
      :deep(.el-button + .el-button) {
        margin-left: 0;
      }

      :deep(.el-badge) {
        display: inline-flex;
        align-items: center;
        line-height: 1;
      }
    }
  }

  @media (max-width: 640px) {
    .auto-head {
      &__actions {
        width: 100%;
      }
    }
  }
</style>
