<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import PageHeader from '@/components/PageHeader.vue';
import TransactionList from '@/components/TransactionList.vue';
import LoadingState from '@/components/LoadingState.vue';
import EmptyState from '@/components/EmptyState.vue';
import AlertMessage from '@/components/AlertMessage.vue';
import ConfirmDialog from '@/components/ConfirmDialog.vue';
import AppIcon from '@/components/AppIcon.vue';
import { transactionService } from '@/services/transactionService';
import { formatCurrency } from '@/utils/format';

const router = useRouter();

const filters = reactive({ type: '', category: '', startDate: '', endDate: '' });
const page = ref(1);
const result = ref(null);
const categories = ref({ ingreso: [], gasto: [] });
const loading = ref(false);
const error = ref('');
const success = ref('');

const toDelete = ref(null);
const deleting = ref(false);

// Si se elige un tipo, solo se muestran sus categorías; si no, todas (sin repetir "Otros").
const categoryOptions = computed(() => {
  if (filters.type) return categories.value[filters.type] || [];
  return [...new Set([...categories.value.gasto, ...categories.value.ingreso])];
});

const hasFilters = computed(() => Object.values(filters).some(Boolean));

async function load() {
  loading.value = true;
  error.value = '';
  try {
    result.value = await transactionService.list({ ...filters, page: page.value, limit: 15 });
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
}

function applyFilters() {
  if (filters.startDate && filters.endDate && filters.startDate > filters.endDate) {
    error.value = 'La fecha inicial no puede ser posterior a la final.';
    return;
  }
  page.value = 1;
  load();
}

function onTypeChange() {
  if (filters.category && !categoryOptions.value.includes(filters.category)) filters.category = '';
  applyFilters();
}

function clearFilters() {
  Object.assign(filters, { type: '', category: '', startDate: '', endDate: '' });
  applyFilters();
}

function goToPage(p) {
  page.value = p;
  load();
}

async function confirmDelete() {
  deleting.value = true;
  try {
    await transactionService.remove(toDelete.value.id);
    success.value = 'Movimiento eliminado correctamente.';
    toDelete.value = null;
    // Si se borró el último elemento de la página, regresa a la anterior.
    if (result.value.items.length === 1 && page.value > 1) page.value -= 1;
    await load();
  } catch (err) {
    error.value = err.message;
    toDelete.value = null;
  } finally {
    deleting.value = false;
  }
}

onMounted(async () => {
  load();
  try {
    categories.value = await transactionService.getCategories();
  } catch {
    /* el filtro de categoría quedará vacío; la lista sigue funcionando */
  }
});
</script>

<template>
  <div class="page">
    <PageHeader title="Mis movimientos" subtitle="Consulta, filtra y administra tu historial.">
      <RouterLink to="/movimientos/nuevo" class="btn btn-primary">
        <AppIcon name="plus" :size="18" /> Nuevo movimiento
      </RouterLink>
    </PageHeader>

    <section class="card filters">
      <div class="field">
        <label for="f-type">Tipo</label>
        <select id="f-type" v-model="filters.type" class="select" @change="onTypeChange">
          <option value="">Todos</option>
          <option value="ingreso">Ingresos</option>
          <option value="gasto">Gastos</option>
        </select>
      </div>
      <div class="field">
        <label for="f-category">Categoría</label>
        <select id="f-category" v-model="filters.category" class="select" @change="applyFilters">
          <option value="">Todas</option>
          <option v-for="c in categoryOptions" :key="c" :value="c">{{ c }}</option>
        </select>
      </div>
      <div class="field">
        <label for="f-start">Desde</label>
        <input id="f-start" v-model="filters.startDate" class="input" type="date" @change="applyFilters" />
      </div>
      <div class="field">
        <label for="f-end">Hasta</label>
        <input id="f-end" v-model="filters.endDate" class="input" type="date" @change="applyFilters" />
      </div>
      <button class="btn btn-ghost clear" :disabled="!hasFilters" @click="clearFilters">Limpiar filtros</button>
    </section>

    <AlertMessage type="success" :message="success" dismissible @close="success = ''" />
    <AlertMessage type="error" :message="error" dismissible @close="error = ''" />

    <section v-if="result" class="totals">
      <div><span>Ingresos</span><strong class="text-income">{{ formatCurrency(result.totals.income) }}</strong></div>
      <div><span>Gastos</span><strong class="text-expense">{{ formatCurrency(result.totals.expenses) }}</strong></div>
      <div><span>Balance</span><strong>{{ formatCurrency(result.totals.balance) }}</strong></div>
      <div><span>Movimientos</span><strong>{{ result.pagination.total }}</strong></div>
    </section>

    <article class="card">
      <LoadingState v-if="loading && !result" />
      <template v-else-if="result">
        <TransactionList
          v-if="result.items.length"
          :class="{ dimmed: loading }"
          :transactions="result.items"
          @edit="(tx) => router.push(`/movimientos/${tx.id}/editar`)"
          @delete="(tx) => (toDelete = tx)"
        />
        <EmptyState
          v-else
          icon="list"
          :title="hasFilters ? 'Sin resultados' : 'Aún no tienes movimientos'"
          :text="hasFilters ? 'Prueba con otros filtros.' : 'Registra tu primer ingreso o gasto.'"
        >
          <RouterLink v-if="!hasFilters" to="/movimientos/nuevo" class="btn btn-primary btn-sm">Agregar movimiento</RouterLink>
        </EmptyState>

        <nav v-if="result.pagination.pages > 1" class="pagination" aria-label="Paginación">
          <button class="btn btn-secondary btn-sm" :disabled="page <= 1 || loading" @click="goToPage(page - 1)">Anterior</button>
          <span>Página {{ result.pagination.page }} de {{ result.pagination.pages }}</span>
          <button class="btn btn-secondary btn-sm" :disabled="page >= result.pagination.pages || loading" @click="goToPage(page + 1)">Siguiente</button>
        </nav>
      </template>
    </article>

    <ConfirmDialog
      :open="Boolean(toDelete)"
      title="Eliminar movimiento"
      :message="toDelete ? `¿Seguro que deseas eliminar “${toDelete.description}” por ${formatCurrency(toDelete.amount)}? Esta acción no se puede deshacer.` : ''"
      confirm-text="Eliminar"
      :loading="deleting"
      @confirm="confirmDelete"
      @cancel="toDelete = null"
    />
  </div>
</template>

<style scoped>
.filters {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr)) auto;
  gap: 1rem;
  align-items: end;
}

@media (max-width: 960px) {
  .filters {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .clear {
    grid-column: 1 / -1;
  }
}

.totals {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 0.75rem;
}

.totals div {
  display: flex;
  flex-direction: column;
  padding: 0.75rem 1rem;
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius);
}

.totals span {
  font-size: 0.8rem;
  color: var(--gray-500);
}

.totals strong {
  font-size: 1.1rem;
}

.dimmed {
  opacity: 0.5;
  transition: opacity 0.2s;
}

.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  margin-top: 1rem;
  font-size: 0.9rem;
  color: var(--gray-600);
}
</style>
