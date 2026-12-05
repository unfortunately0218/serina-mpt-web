<!-- 500页面 -->
<template>
  <ArtException
    :data="{
      title: '500',
      desc: $t('page.exceptionPage.500'),
      btnText: $t('page.exceptionPage.gohome'),
      imgUrl
    }"
  />
</template>

<script setup lang="ts">
  import imgUrl from '@imgs/svg/500.svg'
  defineOptions({ name: 'Exception500' })
</script>
