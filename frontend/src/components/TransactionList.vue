<script setup>
// Lista de movimientos reutilizable (dashboard y "Mis movimientos").
// En escritorio se ve como tabla y en celular como tarjetas.
import AppIcon from './AppIcon.vue';
import { formatCurrency, formatDate } from '@/utils/format';
import { categoryColor } from '@/utils/categoryColors';

defineProps({
  transactions: { type: Array, required: true },
  showActions: { type: Boolean, default: true },
});
defineEmits(['edit', 'delete']);
</script>

<template>
  <div class="tx-wrapper">
    <table class="tx-table">
      <thead>
        <tr>
          <th>Descripción</th>
          <th>Categoría</th>
          <th>Fecha</th>
          <th class="right">Cantidad</th>
          <th v-if="showActions" class="right"><span class="sr-only">Acciones</span></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="tx in transactions" :key="tx.id">
          <td class="desc">
            <span class="type-dot" :class="tx.type === 'ingreso' ? 'income' : 'expense'">
              <AppIcon :name="tx.type === 'ingreso' ? 'arrowUp' : 'arrowDown'" :size="14" />
            </span>
            <span class="desc-text">{{ tx.description }}</span>
          </td>
          <td>
            <span class="badge category" :style="{ '--c': categoryColor(tx.category) }">{{ tx.category }}</span>
          </td>
          <td class="date">{{ formatDate(tx.date) }}</td>
          <td class="right amount" :class="tx.type === 'ingreso' ? 'text-income' : 'text-expense'">
            {{ tx.type === 'ingreso' ? '+' : '−' }}{{ formatCurrency(tx.amount) }}
          </td>
          <td v-if="showActions" class="right actions">
            <button class="icon-btn" title="Editar" aria-label="Editar" @click="$emit('edit', tx)">
              <AppIcon name="edit" :size="16" />
            </button>
            <button class="icon-btn danger" title="Eliminar" aria-label="Eliminar" @click="$emit('delete', tx)">
              <AppIcon name="trash" :size="16" />
            </button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.tx-wrapper {
  width: 100%;
  overflow-x: auto;
}

.tx-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9rem;
}

th {
  padding: 0.6rem 0.75rem;
  text-align: left;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--gray-500);
  border-bottom: 1px solid var(--gray-200);
}

td {
  padding: 0.75rem;
  border-bottom: 1px solid var(--gray-100);
  vertical-align: middle;
}

tr:last-child td {
  border-bottom: none;
}

tbody tr:hover {
  background: var(--gray-50);
}

.right {
  text-align: right;
}

.desc {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-weight: 500;
}

.desc-text {
  overflow-wrap: anywhere;
}

.type-dot {
  flex-shrink: 0;
  display: grid;
  place-items: center;
  width: 1.8rem;
  height: 1.8rem;
  border-radius: 50%;
}

.type-dot.income {
  background: var(--income-bg);
  color: var(--income);
}

.type-dot.expense {
  background: var(--expense-bg);
  color: var(--expense);
}

.category {
  background: color-mix(in srgb, var(--c) 14%, white);
  color: color-mix(in srgb, var(--c) 80%, black);
}

.date {
  color: var(--gray-500);
  white-space: nowrap;
}

.amount {
  font-weight: 700;
  white-space: nowrap;
}

.actions {
  white-space: nowrap;
}

/* ---- Vista de tarjetas en celulares ---- */
@media (max-width: 640px) {
  thead {
    display: none;
  }

  .tx-table,
  tbody,
  tr,
  td {
    display: block;
  }

  tr {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 0.25rem 0.75rem;
    padding: 0.75rem 0;
    border-bottom: 1px solid var(--gray-100);
  }

  tbody tr:hover {
    background: none;
  }

  td {
    padding: 0;
    border: none;
  }

  .desc {
    grid-column: 1;
  }

  .amount {
    grid-column: 2;
    grid-row: 1;
  }

  .date {
    font-size: 0.8rem;
  }

  .actions {
    grid-column: 2;
    grid-row: 2 / span 2;
    align-self: end;
  }
}
</style>
