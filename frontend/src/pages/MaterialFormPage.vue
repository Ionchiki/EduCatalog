<script setup>
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from '../api.js';
import BackToCatalog from '../components/BackToCatalog.vue';

const route = useRoute();
const router = useRouter();
const isEdit = !!route.params.id;
const error = ref('');
const catalogId = ref(route.params.catalogId || null);
const form = ref({
  title: '', authors: '', year: '', type: '', subject: '', tags: '', source_url: '', description: ''
});

onMounted(async () => {
  if (!isEdit) return;
  const { data } = await api.get(`/materials/${route.params.id}`);
  catalogId.value = data.catalog_id;
  form.value = { ...data, year: data.year ?? '', tags: (data.tags || []).join(', ') };
});

async function save() {
  error.value = '';
  if (!form.value.title.trim()) {
    error.value = 'Название обязательно для заполнения';
    return;
  }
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
    else await api.post(`/catalogs/${catalogId.value}/materials`, payload);
    router.push(`/catalogs/${catalogId.value}`);
  } catch (e) {
    error.value = e.response?.data?.error || 'Ошибка сохранения';
  }
}
</script>

<template>
  <div class="narrow" style="max-width:640px">
    <BackToCatalog v-if="catalogId" :catalog-id="catalogId" />
    <h1>{{ isEdit ? 'Редактирование' : 'Новый материал' }}</h1>
    <form @submit.prevent="save">
      <label>Название* <input v-model="form.title" required /></label>
      <label>Авторы (необязательно) <input v-model="form.authors" placeholder="Иванов И., Петров П." /></label>
      <label>Год (необязательно) <input v-model="form.year" type="number" /></label>
      <label>Тип (необязательно) <input v-model="form.type" placeholder="книга / курс / статья" /></label>
      <label>Предмет (необязательно) <input v-model="form.subject" /></label>
      <label>Теги (необязательно, через запятую) <input v-model="form.tags" /></label>
      <label>Источник URL (необязательно) <input v-model="form.source_url" /></label>
      <label>Описание (необязательно) <textarea v-model="form.description" rows="3"></textarea></label>
      <button type="submit">Сохранить</button>
      <p v-if="error" class="error">{{ error }}</p>
    </form>
  </div>
</template>