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
  if (password.value.length < 8) {
    error.value = 'Пароль должен содержать не менее 8 символов';
    return;
  }
  try {
    await store.register(email.value, password.value);
    router.push('/catalogs');
  } catch (e) {
    error.value = e.response?.data?.error || 'Ошибка регистрации';
  }
}
</script>

<template>
  <div class="narrow">
    <h1>Регистрация</h1>
    <form @submit.prevent="submit">
      <label>Email <input v-model="email" type="email" required /></label>
      <label>Пароль (мин. 8 символов) <input v-model="password" type="password" required /></label>
      <button type="submit">Создать аккаунт</button>
      <p v-if="error" class="error">{{ error }}</p>
    </form>
    <p>Уже есть аккаунт? <router-link to="/login">Вход</router-link></p>
  </div>
</template>