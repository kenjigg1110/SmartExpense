<script setup>
// Tarjeta para un indicador (ingresos, gastos, balance, %).
import AppIcon from './AppIcon.vue';

defineProps({
  label: { type: String, required: true },
  value: { type: String, required: true },
  icon: { type: String, default: 'wallet' },
  variant: { type: String, default: 'neutral' }, // neutral | income | expense | balance
  hint: { type: String, default: '' },
  progress: { type: Number, default: null }, // 0-100 opcional: muestra una barra
});
</script>

<template>
  <article class="stat-card card" :class="variant">
    <div class="stat-top">
      <span class="stat-label">{{ label }}</span>
      <span class="stat-icon"><AppIcon :name="icon" :size="18" /></span>
    </div>
    <strong class="stat-value">{{ value }}</strong>
    <div v-if="progress !== null" class="progress" role="progressbar" :aria-valuenow="progress" aria-valuemin="0" aria-valuemax="100">
      <div class="progress-bar" :class="{ over: progress >= 100, warn: progress >= 80 && progress < 100 }" :style="{ width: `${Math.min(progress, 100)}%` }" />
    </div>
    <span v-if="hint" class="stat-hint">{{ hint }}</span>
  </article>
</template>

<style scoped>
.stat-card {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.stat-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.stat-label {
  font-size: 0.85rem;
  font-weight: 500;
  color: var(--gray-500);
}

.stat-icon {
  display: grid;
  place-items: center;
  width: 2.1rem;
  height: 2.1rem;
  border-radius: 10px;
  background: var(--gray-100);
  color: var(--gray-600);
}

.income .stat-icon {
  background: var(--income-bg);
  color: var(--income);
}

.expense .stat-icon {
  background: var(--expense-bg);
  color: var(--expense);
}

.balance {
  background: linear-gradient(135deg, var(--green-800), var(--green-950));
  border-color: transparent;
}

.balance .stat-label,
.balance .stat-hint {
  color: rgba(255, 255, 255, 0.75);
}

.balance .stat-value {
  color: var(--white);
}

.balance .stat-icon {
  background: rgba(255, 255, 255, 0.12);
  color: #4ade80;
}

.stat-value {
  font-size: 1.55rem;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.stat-hint {
  font-size: 0.8rem;
  color: var(--gray-500);
}

.progress {
  height: 6px;
  border-radius: 999px;
  background: var(--gray-200);
  overflow: hidden;
}

.progress-bar {
  height: 100%;
  border-radius: inherit;
  background: var(--green-600);
  transition: width 0.4s ease;
}

.progress-bar.warn {
  background: #f59e0b;
}

.progress-bar.over {
  background: var(--danger);
}
</style>
