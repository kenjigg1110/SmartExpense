<script setup>
// Diálogo de confirmación reutilizable (por ejemplo, para eliminar).
defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, default: '¿Estás seguro?' },
  message: { type: String, default: '' },
  confirmText: { type: String, default: 'Confirmar' },
  loading: { type: Boolean, default: false },
});
defineEmits(['confirm', 'cancel']);
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="overlay" @click.self="$emit('cancel')">
      <div class="dialog card" role="dialog" aria-modal="true" :aria-label="title">
        <h3>{{ title }}</h3>
        <p v-if="message">{{ message }}</p>
        <div class="dialog-actions">
          <button class="btn btn-secondary" :disabled="loading" @click="$emit('cancel')">Cancelar</button>
          <button class="btn btn-danger" :disabled="loading" @click="$emit('confirm')">
            {{ loading ? 'Procesando...' : confirmText }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: grid;
  place-items: center;
  padding: 1rem;
  background: rgba(6, 42, 31, 0.45);
}

.dialog {
  width: 100%;
  max-width: 420px;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.2);
}

h3 {
  font-size: 1.1rem;
}

p {
  color: var(--gray-600);
  font-size: 0.92rem;
}

.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-top: 0.5rem;
}
</style>
