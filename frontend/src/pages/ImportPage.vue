<script setup>
import { ref } from 'vue';
import { useRoute } from 'vue-router';
import { api } from '../api.js';
import BackToCatalog from '../components/BackToCatalog.vue';

const route = useRoute();
const catalogId = route.params.catalogId;
const fileName = ref('');
const csvText = ref('');
const job = ref(null);
const busy = ref(false);

function onFile(e) {
  const file = e.target.files[0];
  if (!file) return;
  fileName.value = file.name;
  const reader = new FileReader();
  reader.onload = () => { csvText.value = String(reader.result); };
  reader.readAsText(file, 'utf-8');
}

async function submit() {
  busy.value = true;
  job.value = null;
  try {
    const { data } = await api.post(`/catalogs/${catalogId}/import`, {
      fileName: fileName.value,
      csvText: csvText.value
    });
    job.value = data;
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div>
  <BackToCatalog :catalog-id="catalogId" />
    <h1>Импорт CSV</h1>
    <p class="muted">Колонки: title, authors, year, type, subject, tags, source_url, description</p>
    <input type="file" accept=".csv,text/csv" @change="onFile" />
    <div class="row">
      <button :disabled="busy || !csvText" @click="submit">Загрузить</button>
      <span v-if="busy">Идёт импорт…</span>
    </div>
    <div v-if="job">
      <h3>Результат</h3>
      <p>Всего строк: {{ job.total_rows }}, добавлено: {{ job.inserted_rows }}, ошибок: {{ job.error_rows }}</p>
      <table v-if="job.errors.length">
        <thead><tr><th>Строка</th><th>Ошибка</th></tr></thead>
        <tbody>
          <tr v-for="e in job.errors" :key="e.row"><td>{{ e.row }}</td><td>{{ e.error }}</td></tr>
        </tbody>
      </table>
    </div>
  </div>
</template>