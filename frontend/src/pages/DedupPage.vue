<script setup>
import { onMounted, onUnmounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { api } from '../api.js';
import BackToCatalog from '../components/BackToCatalog.vue';

const route = useRoute();
const catalogId = route.params.catalogId;
const runs = ref([]);
const threshold = ref(0.8);
let timer = null;

async function load() {
  const { data } = await api.get('/dedup/runs', { params: { catalogId } });
  runs.value = data;
}
async function run() {
  await api.post(`/catalogs/${catalogId}/dedup/run`, { threshold: Number(threshold.value) });
  load();
}
onMounted(() => {
  load();
  timer = setInterval(load, 2000);
});
onUnmounted(() => timer && clearInterval(timer));
</script>

<template>
  <div>
  <BackToCatalog :catalog-id="catalogId" />
    <h1>Поиск дубликатов</h1>
    <div class="row">
      <label>Порог схожести <input v-model.number="threshold" type="number" step="0.05" min="0" max="1" style="width:90px" /></label>
      <button @click="run">Запустить проверку</button>
    </div>
    <table>
      <thead><tr><th>Статус</th><th>Материалов</th><th>Пар проверено</th><th>Найдено</th><th></th></tr></thead>
      <tbody>
        <tr v-for="r in runs" :key="r.id">
          <td>{{ r.status }}</td>
          <td>{{ r.total_materials ?? '—' }}</td>
          <td>{{ r.candidate_pairs ?? '—' }}</td>
          <td>{{ r.found_pairs ?? '—' }}</td>
          <td>
            <router-link v-if="r.status === 'finished'" :to="`/dedup/runs/${r.id}/pairs`">Разбор пар</router-link>
            <span v-else-if="r.status === 'failed'" class="error">{{ r.error_message }}</span>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>