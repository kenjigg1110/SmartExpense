import { createRouter, createWebHistory } from 'vue-router';
import { authStore } from '@/store/auth';
import { onUnauthorized } from '@/services/api';

// Las vistas se cargan bajo demanda (lazy loading) para que la app inicie más rápido.
const routes = [
  { path: '/', redirect: '/dashboard' },
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/LoginView.vue'),
    meta: { guestOnly: true, title: 'Iniciar sesión' },
  },
  {
    path: '/registro',
    name: 'register',
    component: () => import('@/views/RegisterView.vue'),
    meta: { guestOnly: true, title: 'Crear cuenta' },
  },
  {
    path: '/dashboard',
    name: 'dashboard',
    component: () => import('@/views/DashboardView.vue'),
    meta: { requiresAuth: true, title: 'Dashboard' },
  },
  {
    path: '/movimientos',
    name: 'transactions',
    component: () => import('@/views/TransactionsView.vue'),
    meta: { requiresAuth: true, title: 'Mis movimientos' },
  },
  {
    path: '/movimientos/nuevo',
    name: 'transaction-new',
    component: () => import('@/views/TransactionFormView.vue'),
    meta: { requiresAuth: true, title: 'Agregar movimiento' },
  },
  {
    path: '/movimientos/:id/editar',
    name: 'transaction-edit',
    component: () => import('@/views/TransactionFormView.vue'),
    meta: { requiresAuth: true, title: 'Editar movimiento' },
  },
  {
    path: '/analisis',
    name: 'ai-analysis',
    component: () => import('@/views/AiAnalysisView.vue'),
    meta: { requiresAuth: true, title: 'Análisis con IA' },
  },
  {
    path: '/perfil',
    name: 'profile',
    component: () => import('@/views/ProfileView.vue'),
    meta: { requiresAuth: true, title: 'Mi perfil' },
  },
  { path: '/:pathMatch(.*)*', redirect: '/dashboard' },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
});

// Guardia global: protege rutas privadas y evita que un usuario logueado vea el login.
router.beforeEach((to) => {
  const loggedIn = authStore.isAuthenticated.value;
  if (to.meta.requiresAuth && !loggedIn) {
    return { name: 'login', query: { redirect: to.fullPath } };
  }
  if (to.meta.guestOnly && loggedIn) {
    return { name: 'dashboard' };
  }
  return true;
});

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} · SmartExpense` : 'SmartExpense';
});

// Si el backend indica que el token ya no es válido, se cierra la sesión.
onUnauthorized(() => {
  authStore.clear();
  const current = router.currentRoute.value;
  if (current.meta.requiresAuth) {
    router.push({ name: 'login', query: { redirect: current.fullPath, expired: '1' } });
  }
});

export default router;
