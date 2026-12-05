<!-- 404页面 -->
<template>
  <ArtException
    :data="{
      title: '404',
      desc: $t('page.exceptionPage.404'),
      btnText: $t('page.exceptionPage.gohome'),
      imgUrl
    }"
  />
</template>

<script setup lang="ts">
  import imgUrl from '@imgs/svg/404.svg'
  defineOptions({ name: 'Exception404' })
</script>
