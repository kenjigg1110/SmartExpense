<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import PageHeader from '@/components/PageHeader.vue';
import AlertMessage from '@/components/AlertMessage.vue';
import AppIcon from '@/components/AppIcon.vue';
import { authStore } from '@/store/auth';
import { authService } from '@/services/authService';
import { formatDate } from '@/utils/format';

const router = useRouter();
const user = computed(() => authStore.state.user);

const name = ref(user.value?.name || '');
const saving = ref(false);
const success = ref('');
const error = ref('');
const nameError = ref('');

onMounted(async () => {
  // Refresca los datos desde el servidor (por si cambiaron en otro dispositivo).
  try {
    const fresh = await authService.fetchProfile();
    name.value = fresh.name;
  } catch {
    /* si falla se muestran los datos guardados localmente */
  }
});

async function save() {
  success.value = '';
  error.value = '';
  nameError.value = '';
  if (name.value.trim().length < 2) {
    nameError.value = 'El nombre debe tener al menos 2 caracteres.';
    return;
  }
  saving.value = true;
  try {
    await authService.updateProfile({ name: name.value.trim() });
    success.value = 'Perfil actualizado correctamente.';
  } catch (err) {
    error.value = err.message;
    nameError.value = err.details?.name || '';
  } finally {
    saving.value = false;
  }
}

function logout() {
  authService.logout();
  router.push({ name: 'login' });
}
</script>

<template>
  <div class="page narrow">
    <PageHeader title="Mi perfil" subtitle="Administra la información de tu cuenta." />

    <article class="card profile-head">
      <div class="avatar">{{ (user?.name || '?')[0].toUpperCase() }}</div>
      <div>
        <h2>{{ user?.name }}</h2>
        <p class="text-muted">{{ user?.email }}</p>
        <p v-if="user?.createdAt" class="text-muted small">Miembro desde {{ formatDate(user.createdAt.slice(0, 10), { month: 'long', year: 'numeric' }) }}</p>
      </div>
    </article>

    <article class="card">
      <h2 class="card-title mb">Datos personales</h2>
      <form class="form-grid" novalidate @submit.prevent="save">
        <AlertMessage type="success" :message="success" />
        <AlertMessage type="error" :message="error" />

        <div class="field">
          <label for="name">Nombre</label>
          <input id="name" v-model="name" class="input" :class="{ 'has-error': nameError }" maxlength="60" />
          <span v-if="nameError" class="field-error">{{ nameError }}</span>
        </div>

        <div class="field">
          <label for="email">Correo electrónico</label>
          <input id="email" :value="user?.email" class="input" disabled />
          <span class="field-hint">El correo no se puede modificar en esta versión.</span>
        </div>

        <div class="actions">
          <button class="btn btn-primary" type="submit" :disabled="saving">{{ saving ? 'Guardando...' : 'Guardar cambios' }}</button>
        </div>
      </form>
    </article>

    <article class="card session">
      <div>
        <h2 class="card-title">Sesión</h2>
        <p class="text-muted small">Cierra tu sesión en este dispositivo.</p>
      </div>
      <button class="btn btn-secondary" @click="logout"><AppIcon name="logout" :size="18" /> Cerrar sesión</button>
    </article>
  </div>
</template>

<style scoped>
.narrow {
  max-width: 640px;
}

.profile-head {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.avatar {
  display: grid;
  place-items: center;
  width: 4rem;
  height: 4rem;
  flex-shrink: 0;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--green-700), var(--green-950));
  color: var(--white);
  font-size: 1.6rem;
  font-weight: 700;
}

.profile-head h2 {
  font-size: 1.2rem;
}

.small {
  font-size: 0.85rem;
}

.mb {
  margin-bottom: 1rem;
}

.actions {
  display: flex;
  justify-content: flex-end;
}

.session {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}

.input:disabled {
  background: var(--gray-100);
  color: var(--gray-500);
}
</style>
