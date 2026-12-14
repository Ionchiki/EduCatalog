<script setup>
defineProps({
  catalogId: { type: String, required: true }
});
</script>

<template>
  <router-link :to="`/catalogs/${catalogId}`" class="back-link">← Назад к каталогу</router-link>
</template>

<style scoped>
.back-link { display: inline-block; margin-bottom: 12px; color: #1d4ed8; text-decoration: none; }
.back-link:hover { text-decoration: underline; }
</style>