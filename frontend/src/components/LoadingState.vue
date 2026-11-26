<script setup>
defineProps({
  text: { type: String, default: 'Cargando...' },
});
</script>

<template>
  <div class="loading" role="status">
    <span class="spinner" />
    <span>{{ text }}</span>
  </div>
</template>

<style scoped>
.loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  padding: 2.5rem 1rem;
  color: var(--gray-500);
  font-size: 0.9rem;
}

.spinner {
  width: 1.4rem;
  height: 1.4rem;
  border: 3px solid var(--gray-200);
  border-top-color: var(--green-600);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
