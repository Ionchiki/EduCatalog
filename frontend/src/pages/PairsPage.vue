<script setup>
import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { api } from '../api.js';
import BackToCatalog from '../components/BackToCatalog.vue';

const route = useRoute();
const runId = route.params.runId;
const pairs = ref([]);
const choice = ref({});
const catalogId = ref(null);

async function load() {
  const { data: run } = await api.get(`/dedup/runs/${runId}`);
  catalogId.value = run.catalog_id;
  const { data } = await api.get(`/dedup/runs/${runId}/pairs`, { params: { status: 'pending' } });
  pairs.value = data;
}
async function merge(pair) {
  const canonical = choice.value[pair.id] === 2 ? 2 : 1;
  await api.post(`/dedup/pairs/${pair.id}/merge`, { canonical });
  load();
}
async function reject(pair) {
  await api.post(`/dedup/pairs/${pair.id}/reject`, {});
  load();
}
onMounted(load);
</script>

<template>
  <div>
    <BackToCatalog v-if="catalogId" :catalog-id="catalogId" />
    <h1>Подозрительные пары</h1>
    <p class="muted">Осталось разобрать: {{ pairs.length }}</p>
    <div v-for="p in pairs" :key="p.id" class="pair-card">
      <div class="pair-grid">
        <div>
          <h4>{{ p.title_1 }}</h4>
          <p class="muted">{{ p.authors_1 }} · {{ p.year_1 }} · {{ (p.tags_1 || []).join(', ') }}</p>
          <label><input type="radio" :name="p.id" :value="1" v-model="choice[p.id]" /> оставить эту запись основной</label>
        </div>
        <div>
          <h4>{{ p.title_2 }}</h4>
          <p class="muted">{{ p.authors_2 }} · {{ p.year_2 }} · {{ (p.tags_2 || []).join(', ') }}</p>
          <label><input type="radio" :name="p.id" :value="2" v-model="choice[p.id]" /> оставить эту запись основной</label>
        </div>
      </div>
      <p>
        Схожесть: <strong>{{ p.score.toFixed(3) }}</strong>
        (название {{ p.title_similarity.toFixed(2) }}, авторы {{ p.authors_similarity.toFixed(2) }},
        год {{ p.year_score.toFixed(2) }}, теги {{ p.tags_similarity.toFixed(2) }})
      </p>
      <div class="row">
        <button @click="merge(p)">Объединить</button>
        <button class="link danger" @click="reject(p)">Не дубликат</button>
      </div>
    </div>
  </div>
</template>