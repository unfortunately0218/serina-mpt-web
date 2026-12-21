<!-- 站点底部：备案号、前后端版本号、作者（固定在框架底部） -->
<template>
  <footer class="art-site-footer">
    <a v-if="icp" href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer">
      {{ icp }}
    </a>
    <span v-if="icp" class="footer-divider">·</span>
    <a
      v-if="siteStore.policeRecord"
      class="footer-police"
      :href="siteStore.policeRecordUrl"
      target="_blank"
      rel="noopener noreferrer"
    >
      <img :src="policeIcon" alt="" width="14" height="15" aria-hidden="true" />
      <span>{{ siteStore.policeRecord }}</span>
    </a>
    <span v-if="siteStore.policeRecord" class="footer-divider">·</span>
    <span>Web Ver. {{ frontendVersion }}</span>
    <template v-if="siteStore.backendVersion">
      <span class="footer-divider">·</span>
      <span>Service Ver. {{ siteStore.backendVersion }}</span>
    </template>
    <template v-if="author">
      <span class="footer-divider">·</span>
      <span>Powered by {{ author }}</span>
    </template>
  </footer>
</template>

<script setup lang="ts">
  import { useSiteStore } from '@/store/modules/site'
  import policeIcon from '@/assets/images/beian-police.png'

  defineOptions({ name: 'ArtSiteFooter' })

  const siteStore = useSiteStore()
  const icp = computed(() => siteStore.icp)
  const author = computed(() => siteStore.author)
  const frontendVersion = __APP_VERSION__

  onMounted(() => {
    document.documentElement.style.setProperty('--site-footer-height', '34px')
    siteStore.load()
  })
</script>

<style scoped>
  .art-site-footer {
    position: fixed;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 100;
    display: flex;
    gap: 2px;
    align-items: center;
    justify-content: center;
    height: var(--site-footer-height, 34px);
    padding: 6px 16px;
    overflow: hidden;
    color: var(--el-text-color-secondary);
    font-size: 12px;
    line-height: 20px;
    white-space: nowrap;
    background: var(--default-bg-color);
    border-top: 1px solid var(--art-card-border);
  }

  .art-site-footer a {
    color: inherit;
    text-decoration: none;
    transition: color 0.2s;
  }

  .art-site-footer a:hover {
    color: var(--el-color-primary);
  }

  .footer-police {
    display: inline-flex;
    gap: 4px;
    align-items: center;
  }

  .footer-police img {
    flex-shrink: 0;
    width: 14px;
    height: 15px;
    object-fit: contain;
  }

  .footer-divider {
    margin: 0 6px;
    opacity: 0.6;
  }
</style>
