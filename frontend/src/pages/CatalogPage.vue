<script setup>
import { onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { api } from '../api.js';

const route = useRoute();
const catalogId = route.params.catalogId;
const items = ref([]);
const total = ref(0);
const page = ref(1);
const q = ref('');
const status = ref('active');

async function load() {
  const { data } = await api.get(`/catalogs/${catalogId}/materials`, {
    params: { q: q.value, page: page.value, limit: 25, status: status.value }
  });
  items.value = data.items;
  total.value = data.total;
}
async function remove(id) {
  if (!confirm('Удалить материал?')) return;
  await api.delete(`/materials/${id}`);
  load();
}
watch([q, status], () => {
  page.value = 1;
  load();
});
onMounted(load);
</script>

<template>
  <div>
    <h1>Материалы каталога</h1>
    <div class="row">
      <router-link :to="`/catalogs/${catalogId}/materials/new`"><button>Добавить</button></router-link>
      <router-link :to="`/catalogs/${catalogId}/import`"><button>Импорт CSV</button></router-link>
      <router-link :to="`/catalogs/${catalogId}/dedup`"><button>Поиск дубликатов</button></router-link>
      <router-link :to="`/catalogs/${catalogId}/journal`"><button>Журнал</button></router-link>
    </div>
    <div class="row">
      <input v-model="q" placeholder="Поиск по названию/автору" />
      <select v-model="status">
        <option value="active">Активные</option>
        <option value="duplicate">Дубликаты</option>
        <option value="archived">Архив</option>
      </select>
    </div>
    <table>
      <thead><tr><th>Название</th><th>Авторы</th><th>Год</th><th>Тип</th><th>Теги</th><th></th></tr></thead>
      <tbody>
        <tr v-for="m in items" :key="m.id">
          <td>{{ m.title }}</td>
          <td>{{ m.authors }}</td>
          <td>{{ m.year }}</td>
          <td>{{ m.type }}</td>
          <td>{{ (m.tags || []).join(', ') }}</td>
          <td class="actions">
            <router-link :to="`/materials/${m.id}/edit`">Изменить</router-link>
            <button class="link danger" @click="remove(m.id)">Удалить</button>
          </td>
        </tr>
      </tbody>
    </table>
    <div class="row">
      <button :disabled="page <= 1" @click="page--; load()">Назад</button>
      <span>Стр. {{ page }} из {{ Math.max(1, Math.ceil(total / 25)) }}</span>
      <button :disabled="page * 25 >= total" @click="page++; load()">Вперёд</button>
    </div>
  </div>
</template>