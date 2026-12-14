<script setup>
import { onMounted, ref } from 'vue';
import { api } from '../api.js';

const catalogs = ref([]);
const name = ref('');
const error = ref('');

async function load() {
  const { data } = await api.get('/catalogs');
  catalogs.value = data;
}
async function create() {
  error.value = '';
  try {
    const { data } = await api.post('/catalogs', { name: name.value });
    catalogs.value.unshift(data);
    name.value = '';
  } catch (e) {
    error.value = e.response?.data?.error || 'Ошибка создания';
  }
}
onMounted(load);
</script>

<template>
  <div>
    <h1>Каталоги</h1>
    <form @submit.prevent="create" class="row">
      <input v-model="name" placeholder="Название нового каталога" required />
      <button type="submit">Создать</button>
    </form>
    <p v-if="error" class="error">{{ error }}</p>
    <table>
      <thead><tr><th>Название</th><th>Материалов</th><th></th></tr></thead>
      <tbody>
        <tr v-for="c in catalogs" :key="c.id">
          <td>{{ c.name }}</td>
          <td>{{ c.materials_count }}</td>
          <td><router-link :to="`/catalogs/${c.id}`">Открыть</router-link></td>
        </tr>
      </tbody>
    </table>
  </div>
</template>