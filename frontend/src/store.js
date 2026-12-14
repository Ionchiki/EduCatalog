import { defineStore } from 'pinia';
import { api } from './api.js';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem('token') || null,
    user: null
  }),
  getters: {
    isAuthed: (s) => !!s.token
  },
  actions: {
    async login(email, password) {
      const { data } = await api.post('/auth/login', { email, password });
      this.setSession(data);
    },
    async register(email, password) {
      const { data } = await api.post('/auth/register', { email, password });
      this.setSession(data);
    },
    setSession(data) {
      this.token = data.token;
      this.user = data.user;
      localStorage.setItem('token', data.token);
    },
    logout() {
      this.token = null;
      this.user = null;
      localStorage.removeItem('token');
    }
  }
});