<script setup>
import { computed, ref, watch } from 'vue';
import PageHeader from '@/components/PageHeader.vue';
import StatCard from '@/components/StatCard.vue';
import BaseChart from '@/components/BaseChart.vue';
import TransactionList from '@/components/TransactionList.vue';
import LoadingState from '@/components/LoadingState.vue';
import EmptyState from '@/components/EmptyState.vue';
import AlertMessage from '@/components/AlertMessage.vue';
import AppIcon from '@/components/AppIcon.vue';
import { dashboardService } from '@/services/dashboardService';
import { authStore } from '@/store/auth';
import { currentMonth, formatCurrency, formatMonth, formatPercent } from '@/utils/format';
import { categoryColor } from '@/utils/categoryColors';

const month = ref(currentMonth());
const summary = ref(null);
const loading = ref(true);
const error = ref('');

const firstName = computed(() => authStore.state.user?.name?.split(' ')[0] || '');

async function load() {
  loading.value = true;
  error.value = '';
  try {
    summary.value = await dashboardService.getSummary(month.value);
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
}

watch(month, (value) => value && load(), { immediate: true });

const totals = computed(() => summary.value?.totals);

const ratioHint = computed(() => {
  const ratio = totals.value?.expenseRatio;
  if (ratio === null || ratio === undefined) return 'Registra ingresos para calcularlo';
  if (ratio >= 100) return 'Gastaste más de lo que ingresaste';
  if (ratio >= 80) return 'Cuidado: estás cerca de tu límite';
  return 'Vas bien este mes';
});

const categoryChart = computed(() => {
  const rows = summary.value?.byCategory || [];
  return {
    labels: rows.map((r) => r.category),
    datasets: [
      {
        data: rows.map((r) => r.total),
        backgroundColor: rows.map((r) => categoryColor(r.category)),
        borderWidth: 2,
        borderColor: '#fff',
      },
    ],
  };
});

const categoryOptions = {
  cutout: '68%',
  plugins: {
    legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, padding: 14 } },
    tooltip: { callbacks: { label: (ctx) => ` ${ctx.label}: ${formatCurrency(ctx.parsed)}` } },
  },
};

const trendChart = computed(() => {
  const rows = summary.value?.trend || [];
  return {
    labels: rows.map((r) => formatMonth(r.month, 'short')),
    datasets: [
      { label: 'Ingresos', data: rows.map((r) => r.income), backgroundColor: '#22a06b', borderRadius: 6, maxBarThickness: 28 },
      { label: 'Gastos', data: rows.map((r) => r.expenses), backgroundColor: '#f97316', borderRadius: 6, maxBarThickness: 28 },
    ],
  };
});

const trendOptions = {
  plugins: {
    legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8 } },
    tooltip: { callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y)}` } },
  },
  scales: {
    x: { grid: { display: false } },
    y: { beginAtZero: true, ticks: { callback: (v) => formatCurrency(v).replace('.00', '') } },
  },
};
</script>

<template>
  <div class="page">
    <PageHeader :title="`Hola${firstName ? ', ' + firstName : ''} 👋`" :subtitle="`Resumen de ${formatMonth(month)}`">
      <label class="sr-only" for="month">Mes</label>
      <input id="month" v-model="month" class="input month-input" type="month" />
      <RouterLink to="/movimientos/nuevo" class="btn btn-primary">
        <AppIcon name="plus" :size="18" /> Nuevo movimiento
      </RouterLink>
    </PageHeader>

    <AlertMessage v-if="error" type="error" :message="error" />
    <LoadingState v-if="loading && !summary" text="Cargando tu resumen..." />

    <template v-if="summary">
      <section class="grid-stats">
        <StatCard label="Ingresos del mes" :value="formatCurrency(totals.income)" icon="arrowUp" variant="income" :hint="`${totals.incomeCount} movimiento(s)`" />
        <StatCard label="Gastos del mes" :value="formatCurrency(totals.expenses)" icon="arrowDown" variant="expense" :hint="`${totals.expenseCount} movimiento(s)`" />
        <StatCard label="Balance disponible" :value="formatCurrency(totals.balance)" icon="wallet" variant="balance" :hint="totals.balance >= 0 ? 'Ingresos − gastos' : 'Balance negativo'" />
        <StatCard
          label="Gastos vs. ingresos"
          :value="formatPercent(totals.expenseRatio)"
          icon="percent"
          :progress="totals.expenseRatio ?? 0"
          :hint="ratioHint"
        />
      </section>

      <section class="grid-2">
        <article class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Gastos por categoría</h2>
              <p class="card-subtitle">Distribución de {{ formatMonth(month) }}</p>
            </div>
          </div>
          <BaseChart v-if="summary.byCategory.length" type="doughnut" :data="categoryChart" :options="categoryOptions" />
          <EmptyState v-else icon="chart" title="Sin gastos este mes" text="Cuando registres gastos verás aquí su distribución." />
        </article>

        <article class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Ingresos vs. gastos</h2>
              <p class="card-subtitle">Últimos 6 meses</p>
            </div>
          </div>
          <BaseChart type="bar" :data="trendChart" :options="trendOptions" />
        </article>
      </section>

      <article class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Movimientos recientes</h2>
            <p class="card-subtitle">Tus últimas transacciones registradas</p>
          </div>
          <RouterLink to="/movimientos" class="btn btn-secondary btn-sm">Ver todos</RouterLink>
        </div>
        <TransactionList v-if="summary.recent.length" :transactions="summary.recent" :show-actions="false" />
        <EmptyState v-else icon="list" title="Aún no tienes movimientos" text="Registra tu primer ingreso o gasto para comenzar.">
          <RouterLink to="/movimientos/nuevo" class="btn btn-primary btn-sm">Agregar movimiento</RouterLink>
        </EmptyState>
      </article>
    </template>
  </div>
</template>

<style scoped>
.month-input {
  width: auto;
}
</style>
