<script setup>
// Estructura principal de la app privada: menú lateral + contenido.
// En celulares el menú se oculta y se abre con el botón de hamburguesa.
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { authStore } from '@/store/auth';
import { authService } from '@/services/authService';
import AppIcon from './AppIcon.vue';
import BrandLogo from './BrandLogo.vue';

const route = useRoute();
const router = useRouter();
const menuOpen = ref(false);

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { to: '/movimientos', label: 'Mis movimientos', icon: 'list' },
  { to: '/movimientos/nuevo', label: 'Agregar movimiento', icon: 'plus' },
  { to: '/analisis', label: 'Análisis con IA', icon: 'sparkles' },
  { to: '/perfil', label: 'Mi perfil', icon: 'user' },
];

const user = computed(() => authStore.state.user);
const initials = computed(() =>
  (user.value?.name || '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('')
);

// "Mis movimientos" no debe marcarse activo cuando estás en "Agregar movimiento".
function isActive(item) {
  if (item.to === '/movimientos') return route.path === '/movimientos' || /\/movimientos\/[^/]+\/editar/.test(route.path);
  return route.path === item.to;
}

watch(() => route.fullPath, () => {
  menuOpen.value = false;
});

function logout() {
  authService.logout();
  router.push({ name: 'login' });
}
</script>

<template>
  <div class="layout">
    <aside class="sidebar" :class="{ open: menuOpen }">
      <div class="sidebar-top">
        <BrandLogo light />
        <button class="icon-btn close-btn" aria-label="Cerrar menú" @click="menuOpen = false">
          <AppIcon name="close" />
        </button>
      </div>

      <nav class="nav">
        <RouterLink
          v-for="item in NAV_ITEMS"
          :key="item.to"
          :to="item.to"
          class="nav-link"
          :class="{ active: isActive(item) }"
        >
          <AppIcon :name="item.icon" />
          <span>{{ item.label }}</span>
        </RouterLink>
      </nav>

      <div class="sidebar-footer">
        <div class="user-chip">
          <div class="avatar">{{ initials }}</div>
          <div class="user-info">
            <strong>{{ user?.name }}</strong>
            <span>{{ user?.email }}</span>
          </div>
        </div>
        <button class="nav-link logout" @click="logout">
          <AppIcon name="logout" />
          <span>Cerrar sesión</span>
        </button>
      </div>
    </aside>

    <div v-if="menuOpen" class="backdrop" @click="menuOpen = false" />

    <div class="main">
      <header class="topbar">
        <button class="icon-btn" aria-label="Abrir menú" @click="menuOpen = true">
          <AppIcon name="menu" />
        </button>
        <BrandLogo />
      </header>
      <main class="content">
        <slot />
      </main>
    </div>
  </div>
</template>

<style scoped>
.layout {
  min-height: 100vh;
}

.sidebar {
  position: fixed;
  inset: 0 auto 0 0;
  width: var(--sidebar-width);
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  padding: 1.5rem 1rem;
  background: linear-gradient(180deg, var(--green-900), var(--green-950));
  color: var(--white);
  z-index: 30;
  transition: transform 0.25s ease;
}

.sidebar-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 0.5rem;
}

.close-btn {
  display: none;
  color: var(--white);
}

.close-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: var(--white);
}

.nav {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.nav-link {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  width: 100%;
  padding: 0.7rem 0.85rem;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  color: rgba(255, 255, 255, 0.75);
  font: inherit;
  font-size: 0.92rem;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  text-decoration: none !important;
  transition: background 0.15s, color 0.15s;
}

.nav-link:hover {
  background: rgba(255, 255, 255, 0.08);
  color: var(--white);
}

.nav-link.active {
  background: rgba(74, 222, 128, 0.16);
  color: var(--white);
  box-shadow: inset 3px 0 0 #4ade80;
}

.sidebar-footer {
  margin-top: auto;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding-top: 1rem;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.user-chip {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  padding: 0.5rem;
  min-width: 0;
}

.avatar {
  flex-shrink: 0;
  display: grid;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 50%;
  background: #4ade80;
  color: var(--green-950);
  font-weight: 700;
  font-size: 0.85rem;
}

.user-info {
  display: flex;
  flex-direction: column;
  min-width: 0;
  font-size: 0.85rem;
}

.user-info strong,
.user-info span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.user-info span {
  color: rgba(255, 255, 255, 0.6);
  font-size: 0.78rem;
}

.logout:hover {
  background: rgba(239, 68, 68, 0.15);
}

.main {
  margin-left: var(--sidebar-width);
  min-height: 100vh;
}

.topbar {
  display: none;
}

.content {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem;
}

.backdrop {
  display: none;
}

@media (max-width: 900px) {
  .sidebar {
    transform: translateX(-100%);
  }

  .sidebar.open {
    transform: translateX(0);
  }

  .close-btn {
    display: inline-flex;
  }

  .backdrop {
    display: block;
    position: fixed;
    inset: 0;
    background: rgba(6, 42, 31, 0.45);
    z-index: 20;
  }

  .main {
    margin-left: 0;
  }

  .topbar {
    position: sticky;
    top: 0;
    z-index: 10;
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.75rem 1rem;
    background: var(--white);
    border-bottom: 1px solid var(--gray-200);
  }

  .content {
    padding: 1.25rem 1rem 2rem;
  }
}
</style>
