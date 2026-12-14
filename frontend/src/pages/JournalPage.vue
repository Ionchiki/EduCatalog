<script setup>
import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { api } from '../api.js';
import BackToCatalog from '../components/BackToCatalog.vue';

const route = useRoute();
const events = ref([]);

onMounted(async () => {
  const { data } = await api.get(`/catalogs/${route.params.catalogId}/merge-events`);
  events.value = data;
});
</script>

<template>
  <div>
  <BackToCatalog :catalog-id="route.params.catalogId" />
    <h1>Журнал объединений</h1>
    <table>
      <thead><tr><th>Дата</th><th>Основная запись</th><th>Помечена дубликатом</th></tr></thead>
      <tbody>
        <tr v-for="e in events" :key="e.id">
          <td>{{ new Date(e.created_at).toLocaleString('ru-RU') }}</td>
          <td>{{ e.canonical_title }}</td>
          <td>{{ e.duplicate_title }}</td>
        </tr>
      </tbody>
    </table>
    <p v-if="!events.length" class="muted">Объединений пока не было.</p>
  </div>
</template>