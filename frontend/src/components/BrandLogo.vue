<script setup>
defineProps({
  light: { type: Boolean, default: false },
});
</script>

<template>
  <div class="brand" :class="{ light }">
    <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" :fill="light ? '#ffffff1f' : '#0b3d2e'" />
      <path d="M9 20l5-5 4 4 6-7" fill="none" stroke="#4ade80" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
    <span>Smart<strong>Expense</strong></span>
  </div>
</template>

<style scoped>
.brand {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  font-size: 1.15rem;
  color: var(--green-900);
  letter-spacing: -0.01em;
}

.brand strong {
  font-weight: 800;
}

.brand.light {
  color: var(--white);
}
</style>
