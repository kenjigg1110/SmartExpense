<script setup>
// Diseño compartido por las pantallas de inicio de sesión y registro.
import BrandLogo from './BrandLogo.vue';
import AppIcon from './AppIcon.vue';

defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
});

const FEATURES = [
  { icon: 'chart', text: 'Visualiza en qué gastas tu dinero cada mes.' },
  { icon: 'sparkles', text: 'Clasificación automática de gastos con IA.' },
  { icon: 'lightbulb', text: 'Recomendaciones personalizadas de ahorro.' },
];
</script>

<template>
  <div class="auth">
    <section class="auth-brand">
      <BrandLogo light />
      <div class="brand-copy">
        <h2>Toma el control de tus finanzas personales.</h2>
        <p>Registra tus ingresos y gastos, entiende tus hábitos y recibe consejos inteligentes.</p>
        <ul>
          <li v-for="f in FEATURES" :key="f.text">
            <span><AppIcon :name="f.icon" :size="18" /></span>
            {{ f.text }}
          </li>
        </ul>
      </div>
      <small>Proyecto universitario · Ingeniería en Computación</small>
    </section>

    <section class="auth-form">
      <div class="auth-card">
        <BrandLogo class="mobile-logo" />
        <h1>{{ title }}</h1>
        <p v-if="subtitle" class="subtitle">{{ subtitle }}</p>
        <slot />
      </div>
    </section>
  </div>
</template>

<style scoped>
.auth {
  min-height: 100vh;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  background: var(--white);
}

.auth-brand {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 2rem;
  padding: 3rem;
  background:
    radial-gradient(circle at 85% 15%, rgba(74, 222, 128, 0.18), transparent 45%),
    linear-gradient(160deg, var(--green-900), var(--green-950));
  color: var(--white);
}

.brand-copy {
  max-width: 440px;
}

.brand-copy h2 {
  color: var(--white);
  font-size: 2.1rem;
  letter-spacing: -0.02em;
}

.brand-copy p {
  margin-top: 1rem;
  color: rgba(255, 255, 255, 0.75);
}

.brand-copy ul {
  list-style: none;
  padding: 0;
  margin: 2rem 0 0;
  display: grid;
  gap: 0.9rem;
}

.brand-copy li {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  color: rgba(255, 255, 255, 0.9);
}

.brand-copy li span {
  display: grid;
  place-items: center;
  width: 2.2rem;
  height: 2.2rem;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.1);
  color: #4ade80;
}

.auth-brand small {
  color: rgba(255, 255, 255, 0.5);
}

.auth-form {
  display: grid;
  place-items: center;
  padding: 2rem 1.25rem;
  background: var(--gray-50);
}

.auth-card {
  width: 100%;
  max-width: 400px;
}

.mobile-logo {
  display: none;
  margin-bottom: 2rem;
}

h1 {
  font-size: 1.75rem;
  letter-spacing: -0.02em;
}

.subtitle {
  margin: 0.4rem 0 1.75rem;
  color: var(--gray-500);
}

@media (max-width: 900px) {
  .auth {
    grid-template-columns: 1fr;
  }

  .auth-brand {
    display: none;
  }

  .mobile-logo {
    display: inline-flex;
  }
}
</style>
