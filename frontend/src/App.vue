<script setup>
import { useAuthStore } from './store.js';
import { useRouter } from 'vue-router';
const store = useAuthStore();
const router = useRouter();
function logout() {
  store.logout();
  router.push('/login');
}
</script>

<template>
  <div>
    <nav v-if="store.isAuthed" class="navbar">
      <strong class="brand">EduCatalog</strong>
      <router-link to="/catalogs">Каталоги</router-link>
      <button class="link logout" @click="logout">Выйти</button>
    </nav>
    <main class="container">
      <router-view />
    </main>
  </div>
</template>