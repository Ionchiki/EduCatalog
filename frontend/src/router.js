import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from './store.js';
import LoginPage from './pages/LoginPage.vue';
import RegisterPage from './pages/RegisterPage.vue';
import CatalogsPage from './pages/CatalogsPage.vue';
import CatalogPage from './pages/CatalogPage.vue';
import MaterialFormPage from './pages/MaterialFormPage.vue';
import ImportPage from './pages/ImportPage.vue';
import DedupPage from './pages/DedupPage.vue';
import PairsPage from './pages/PairsPage.vue';
import JournalPage from './pages/JournalPage.vue';

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', name: 'login', component: LoginPage },
    { path: '/register', name: 'register', component: RegisterPage },
    { path: '/catalogs', name: 'catalogs', component: CatalogsPage, meta: { requiresAuth: true } },
    { path: '/catalogs/:catalogId', name: 'catalog', component: CatalogPage, meta: { requiresAuth: true } },
    { path: '/catalogs/:catalogId/materials/new', name: 'material-new', component: MaterialFormPage, meta: { requiresAuth: true } },
    { path: '/materials/:id/edit', name: 'material-edit', component: MaterialFormPage, meta: { requiresAuth: true } },
    { path: '/catalogs/:catalogId/import', name: 'import', component: ImportPage, meta: { requiresAuth: true } },
    { path: '/catalogs/:catalogId/dedup', name: 'dedup', component: DedupPage, meta: { requiresAuth: true } },
    { path: '/dedup/runs/:runId/pairs', name: 'pairs', component: PairsPage, meta: { requiresAuth: true } },
    { path: '/catalogs/:catalogId/journal', name: 'journal', component: JournalPage, meta: { requiresAuth: true } },
    { path: '/', redirect: '/catalogs' }
  ]
});

router.beforeEach((to) => {
  const store = useAuthStore();
  if (to.meta.requiresAuth && !store.isAuthed) return { name: 'login' };
  if ((to.name === 'login' || to.name === 'register') && store.isAuthed) return { name: 'catalogs' };
});