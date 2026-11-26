<script setup>
import { reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import AuthLayout from '@/components/AuthLayout.vue';
import AlertMessage from '@/components/AlertMessage.vue';
import { authService } from '@/services/authService';

const router = useRouter();
const route = useRoute();

const form = reactive({ email: '', password: '' });
const errors = ref({});
const errorMessage = ref('');
const loading = ref(false);

async function onSubmit() {
  errorMessage.value = '';
  errors.value = {};
  loading.value = true;
  try {
    await authService.login(form);
    // Solo se permiten redirecciones internas.
    const target = route.query.redirect;
    const redirect = typeof target === 'string' && target.startsWith('/') && !target.startsWith('//') ? target : '/dashboard';
    router.push(redirect);
  } catch (err) {
    errorMessage.value = err.message;
    errors.value = err.details;
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <AuthLayout title="Bienvenido de nuevo" subtitle="Inicia sesión para ver tus finanzas.">
    <form class="form-grid" novalidate @submit.prevent="onSubmit">
      <AlertMessage v-if="route.query.expired && !errorMessage" type="warning" message="Tu sesión expiró. Inicia sesión de nuevo." />
      <AlertMessage type="error" :message="errorMessage" />

      <div class="field">
        <label for="email">Correo electrónico</label>
        <input id="email" v-model.trim="form.email" class="input" :class="{ 'has-error': errors.email }" type="email" autocomplete="email" placeholder="tucorreo@ejemplo.com" required />
        <span v-if="errors.email" class="field-error">{{ errors.email }}</span>
      </div>

      <div class="field">
        <label for="password">Contraseña</label>
        <input id="password" v-model="form.password" class="input" :class="{ 'has-error': errors.password }" type="password" autocomplete="current-password" placeholder="••••••••" required />
        <span v-if="errors.password" class="field-error">{{ errors.password }}</span>
      </div>

      <button class="btn btn-primary btn-block" type="submit" :disabled="loading">
        {{ loading ? 'Ingresando...' : 'Iniciar sesión' }}
      </button>

      <p class="switch">¿No tienes cuenta? <RouterLink to="/registro">Regístrate gratis</RouterLink></p>
    </form>
  </AuthLayout>
</template>

<style scoped>
.switch {
  text-align: center;
  font-size: 0.9rem;
  color: var(--gray-500);
}
</style>
