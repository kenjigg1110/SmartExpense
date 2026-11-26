<script setup>
import AppIcon from './AppIcon.vue';

defineProps({
  icon: { type: String, default: 'chart' },
  title: { type: String, required: true },
  text: { type: String, default: '' },
});
</script>

<template>
  <div class="empty">
    <span class="empty-icon"><AppIcon :name="icon" :size="24" /></span>
    <h3>{{ title }}</h3>
    <p v-if="text">{{ text }}</p>
    <slot />
  </div>
</template>

<style scoped>
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  padding: 2rem 1rem;
  text-align: center;
}

.empty-icon {
  display: grid;
  place-items: center;
  width: 3rem;
  height: 3rem;
  border-radius: 50%;
  background: var(--green-50);
  color: var(--green-700);
  margin-bottom: 0.25rem;
}

h3 {
  font-size: 1rem;
}

p {
  max-width: 340px;
  font-size: 0.9rem;
  color: var(--gray-500);
  margin-bottom: 0.5rem;
}
</style>
