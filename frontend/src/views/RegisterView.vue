<script setup>
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import AuthLayout from '@/components/AuthLayout.vue';
import AlertMessage from '@/components/AlertMessage.vue';
import { authService } from '@/services/authService';

const router = useRouter();

const form = reactive({ name: '', email: '', password: '', confirmPassword: '' });
const errors = ref({});
const errorMessage = ref('');
const loading = ref(false);

function validate() {
  const e = {};
  if (form.name.trim().length < 2) e.name = 'Escribe tu nombre (mínimo 2 caracteres).';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Correo electrónico no válido.';
  if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) {
    e.password = 'Mínimo 8 caracteres, con al menos una letra y un número.';
  }
  if (form.password !== form.confirmPassword) e.confirmPassword = 'Las contraseñas no coinciden.';
  errors.value = e;
  return Object.keys(e).length === 0;
}

async function onSubmit() {
  errorMessage.value = '';
  if (!validate()) return;
  loading.value = true;
  try {
    await authService.register({ name: form.name, email: form.email, password: form.password });
    router.push('/dashboard');
  } catch (err) {
    errorMessage.value = err.message;
    errors.value = err.details;
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <AuthLayout title="Crea tu cuenta" subtitle="Empieza a controlar tus gastos en minutos.">
    <form class="form-grid" novalidate @submit.prevent="onSubmit">
      <AlertMessage type="error" :message="errorMessage" />

      <div class="field">
        <label for="name">Nombre</label>
        <input id="name" v-model="form.name" class="input" :class="{ 'has-error': errors.name }" autocomplete="name" placeholder="Tu nombre" maxlength="60" />
        <span v-if="errors.name" class="field-error">{{ errors.name }}</span>
      </div>

      <div class="field">
        <label for="email">Correo electrónico</label>
        <input id="email" v-model.trim="form.email" class="input" :class="{ 'has-error': errors.email }" type="email" autocomplete="email" placeholder="tucorreo@ejemplo.com" />
        <span v-if="errors.email" class="field-error">{{ errors.email }}</span>
      </div>

      <div class="field">
        <label for="password">Contraseña</label>
        <input id="password" v-model="form.password" class="input" :class="{ 'has-error': errors.password }" type="password" autocomplete="new-password" placeholder="Mínimo 8 caracteres" maxlength="72" />
        <span v-if="errors.password" class="field-error">{{ errors.password }}</span>
      </div>

      <div class="field">
        <label for="confirmPassword">Confirmar contraseña</label>
        <input id="confirmPassword" v-model="form.confirmPassword" class="input" :class="{ 'has-error': errors.confirmPassword }" type="password" autocomplete="new-password" placeholder="Repite tu contraseña" maxlength="72" />
        <span v-if="errors.confirmPassword" class="field-error">{{ errors.confirmPassword }}</span>
      </div>

      <button class="btn btn-primary btn-block" type="submit" :disabled="loading">
        {{ loading ? 'Creando cuenta...' : 'Crear cuenta' }}
      </button>

      <p class="switch">¿Ya tienes cuenta? <RouterLink to="/login">Inicia sesión</RouterLink></p>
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
