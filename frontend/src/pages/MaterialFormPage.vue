<script setup>
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from '../api.js';

const route = useRoute();
const router = useRouter();
const isEdit = !!route.params.id;
const error = ref('');
const form = ref({
  title: '', authors: '', year: '', type: '', subject: '', tags: '', source_url: '', description: ''
});

onMounted(async () => {
  if (!isEdit) return;
  const { data } = await api.get(`/materials/${route.params.id}`);
  form.value = { ...data, year: data.year ?? '', tags: (data.tags || []).join(', ') };
});

async function save() {
  error.value = '';
  const payload = {
    title: form.value.title,
    authors: form.value.authors || null,
    year: form.value.year === '' ? null : Number(form.value.year),
    type: form.value.type || null,
    subject: form.value.subject || null,
    tags: form.value.tags.split(',').map((s) => s.trim()).filter(Boolean),
    source_url: form.value.source_url || null,
    description: form.value.description || null
  };
  try {
    if (isEdit) await api.patch(`/materials/${route.params.id}`, payload);
    else await api.post(`/catalogs/${route.params.catalogId}/materials`, payload);
    router.back();
  } catch (e) {
    error.value = e.response?.data?.error || 'Ошибка сохранения';
  }
}
</script>

<template>
  <div class="narrow" style="max-width:640px">
    <h1>{{ isEdit ? 'Редактирование' : 'Новый материал' }}</h1>
    <form @submit.prevent="save">
      <label>Название* <input v-model="form.title" required /></label>
      <label>Авторы <input v-model="form.authors" placeholder="Иванов И., Петров П." /></label>
      <label>Год <input v-model="form.year" type="number" /></label>
      <label>Тип <input v-model="form.type" placeholder="книга / курс / статья" /></label>
      <label>Предмет <input v-model="form.subject" /></label>
      <label>Теги (через запятую) <input v-model="form.tags" /></label>
      <label>Источник URL <input v-model="form.source_url" /></label>
      <label>Описание <textarea v-model="form.description" rows="3"></textarea></label>
      <button type="submit">Сохранить</button>
      <p v-if="error" class="error">{{ error }}</p>
    </form>
  </div>
</template>