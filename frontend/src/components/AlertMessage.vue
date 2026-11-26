<script setup>
import AppIcon from './AppIcon.vue';

defineProps({
  type: { type: String, default: 'info' }, // info | success | warning | error
  message: { type: String, default: '' },
  dismissible: { type: Boolean, default: false },
});
defineEmits(['close']);

const ICON = { info: 'info', success: 'check', warning: 'alert', error: 'alert' };
</script>

<template>
  <div v-if="message || $slots.default" class="alert" :class="type" role="alert">
    <AppIcon :name="ICON[type]" :size="18" />
    <div class="alert-body">
      <slot>{{ message }}</slot>
    </div>
    <button v-if="dismissible" class="alert-close" aria-label="Cerrar" @click="$emit('close')">
      <AppIcon name="close" :size="16" />
    </button>
  </div>
</template>

<style scoped>
.alert {
  display: flex;
  align-items: flex-start;
  gap: 0.6rem;
  padding: 0.75rem 1rem;
  border-radius: var(--radius-sm);
  font-size: 0.9rem;
  border: 1px solid transparent;
}

.alert svg {
  flex-shrink: 0;
  margin-top: 0.1rem;
}

.alert-body {
  flex: 1;
}

.info {
  background: var(--info-bg);
  color: var(--info);
}

.success {
  background: var(--green-50);
  color: var(--green-700);
  border-color: var(--green-100);
}

.warning {
  background: var(--warning-bg);
  color: var(--warning);
}

.error {
  background: var(--danger-bg);
  color: var(--danger);
}

.alert-close {
  border: none;
  background: none;
  color: inherit;
  cursor: pointer;
  padding: 0;
  opacity: 0.7;
}

.alert-close:hover {
  opacity: 1;
}
</style>
