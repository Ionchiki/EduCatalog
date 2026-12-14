<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../store.js';

const email = ref('');
const password = ref('');
const error = ref('');
const store = useAuthStore();
const router = useRouter();

async function submit() {
  error.value = '';
  try {
    await store.login(email.value, password.value);
    router.push('/catalogs');
  } catch (e) {
    error.value = e.response?.data?.error || 'Ошибка входа';
  }
}
</script>

<template>
  <div class="narrow">
    <h1>Вход</h1>
    <form @submit.prevent="submit">
      <div class="field">
        <label for="email">Email</label>
        <input id="email" v-model="email" type="email" required />
      </div>
      <div class="field">
        <label for="password">Пароль</label>
        <input id="password" v-model="password" type="password" required />
      </div>
      <button type="submit">Войти</button>
      <p v-if="error" class="error">{{ error }}</p>
    </form>
    <p>Нет аккаунта? <router-link to="/register">Регистрация</router-link></p>
  </div>
</template>