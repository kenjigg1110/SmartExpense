<script setup>
import { computed, ref } from 'vue';
import PageHeader from '@/components/PageHeader.vue';
import StatCard from '@/components/StatCard.vue';
import AlertMessage from '@/components/AlertMessage.vue';
import LoadingState from '@/components/LoadingState.vue';
import EmptyState from '@/components/EmptyState.vue';
import AppIcon from '@/components/AppIcon.vue';
import { aiService } from '@/services/aiService';
import { formatCurrency, formatDate, formatPercent } from '@/utils/format';
import { categoryColor } from '@/utils/categoryColors';

const PERIODS = [
  { value: 1, label: 'Este mes' },
  { value: 3, label: 'Últimos 3 meses' },
  { value: 6, label: 'Últimos 6 meses' },
];

const months = ref(3);
const result = ref(null);
const loading = ref(false);
const error = ref('');

const analysis = computed(() => result.value?.analysis);
const totals = computed(() => result.value?.stats.totals);

async function analyze() {
  loading.value = true;
  error.value = '';
  try {
    result.value = await aiService.analyze(months.value);
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="page">
    <PageHeader title="Análisis con IA" subtitle="Descubre tus hábitos y recibe recomendaciones personalizadas." />

    <section class="card hero">
      <div class="hero-text">
        <span class="badge badge-ai"><AppIcon name="sparkles" :size="12" /> Impulsado por Google Gemini</span>
        <h2>¿En qué se va tu dinero?</h2>
        <p>
          Enviamos a la IA un resumen anónimo de tus movimientos (sin tu nombre ni correo).
          Los totales los calcula SmartExpense; la IA solo los interpreta.
        </p>
      </div>
      <div class="hero-actions">
        <label for="period" class="sr-only">Periodo</label>
        <select id="period" v-model.number="months" class="select" :disabled="loading">
          <option v-for="p in PERIODS" :key="p.value" :value="p.value">{{ p.label }}</option>
        </select>
        <button class="btn btn-primary" :disabled="loading" @click="analyze">
          <AppIcon name="sparkles" :size="18" />
          {{ loading ? 'Analizando...' : 'Analizar mis gastos' }}
        </button>
      </div>
    </section>

    <AlertMessage type="error" :message="error" />
    <LoadingState v-if="loading" text="La IA está analizando tus movimientos. Esto puede tardar unos segundos..." />

    <template v-if="result && !loading">
      <p class="period text-muted">
        Periodo analizado: {{ formatDate(result.period.startDate) }} – {{ formatDate(result.period.endDate) }}
      </p>

      <!-- Cifras calculadas por el backend -->
      <section class="grid-stats">
        <StatCard label="Ingresos" :value="formatCurrency(totals.income)" icon="arrowUp" variant="income" />
        <StatCard label="Gastos" :value="formatCurrency(totals.expenses)" icon="arrowDown" variant="expense" />
        <StatCard label="Balance" :value="formatCurrency(totals.balance)" icon="wallet" variant="balance" />
        <StatCard label="Gastos vs. ingresos" :value="formatPercent(totals.expenseRatio)" icon="percent" :progress="totals.expenseRatio ?? 0" />
      </section>

      <AlertMessage v-if="!analysis" type="warning" :message="result.message" />

      <template v-if="analysis">
        <article class="card summary">
          <h2 class="card-title"><AppIcon name="sparkles" :size="18" /> Resumen</h2>
          <p>{{ analysis.summary }}</p>
        </article>

        <section class="grid-2">
          <article class="card">
            <h2 class="card-title section-title"><AppIcon name="target" :size="18" /> Categorías con mayor gasto</h2>
            <ul class="top-list">
              <li v-for="c in analysis.topCategories" :key="c.category">
                <div class="top-row">
                  <span class="dot" :style="{ background: categoryColor(c.category) }" />
                  <strong>{{ c.category }}</strong>
                  <span class="amount">{{ formatCurrency(c.total) }}</span>
                  <span class="badge">{{ formatPercent(c.percentage) }}</span>
                </div>
                <p>{{ c.comment }}</p>
              </li>
            </ul>
          </article>

          <article class="card">
            <h2 class="card-title section-title"><AppIcon name="chart" :size="18" /> Hábitos detectados</h2>
            <ul class="bullet-list">
              <li v-for="(h, i) in analysis.habits" :key="i">{{ h }}</li>
            </ul>
          </article>
        </section>

        <article class="card">
          <h2 class="card-title section-title"><AppIcon name="scissors" :size="18" /> Gastos que podrías reducir</h2>
          <div class="reduce-grid">
            <div v-for="(r, i) in analysis.reducibleExpenses" :key="i" class="reduce-item">
              <span class="badge" :style="{ background: categoryColor(r.category) + '22', color: categoryColor(r.category) }">{{ r.category }}</span>
              <p>{{ r.suggestion }}</p>
              <span v-if="r.estimatedMonthlySaving" class="saving">
                Ahorro estimado por la IA: <strong>{{ formatCurrency(r.estimatedMonthlySaving) }}/mes</strong>
              </span>
            </div>
          </div>
        </article>

        <section class="grid-2">
          <article class="card">
            <h2 class="card-title section-title"><AppIcon name="lightbulb" :size="18" /> Recomendaciones</h2>
            <ol class="numbered-list">
              <li v-for="(r, i) in analysis.recommendations" :key="i">{{ r }}</li>
            </ol>
          </article>
          <article class="card">
            <h2 class="card-title section-title"><AppIcon name="piggy" :size="18" /> Consejos de ahorro</h2>
            <ul class="check-list">
              <li v-for="(t, i) in analysis.savingTips" :key="i"><AppIcon name="check" :size="16" /> {{ t }}</li>
            </ul>
          </article>
        </section>

        <p class="disclaimer">
          Este análisis es generado por inteligencia artificial con fines informativos y no sustituye la asesoría de un profesional financiero.
        </p>
      </template>
    </template>

    <article v-if="!result && !loading" class="card">
      <EmptyState
        icon="sparkles"
        title="Aún no has generado un análisis"
        text="Elige un periodo y presiona “Analizar mis gastos” para recibir recomendaciones personalizadas."
      />
    </article>
  </div>
</template>

<style scoped>
.hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.5rem;
  flex-wrap: wrap;
  background: linear-gradient(135deg, var(--green-50), var(--white) 60%);
}

.hero-text {
  max-width: 560px;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  align-items: flex-start;
}

.hero-text h2 {
  font-size: 1.3rem;
}

.hero-text p {
  color: var(--gray-600);
  font-size: 0.92rem;
}

.hero-actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.hero-actions .select {
  width: auto;
}

.period {
  font-size: 0.9rem;
}

.summary {
  border-left: 4px solid var(--green-600);
}

.summary .card-title,
.section-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
  color: var(--green-900);
}

.summary p {
  color: var(--gray-700);
}

.top-list,
.bullet-list,
.check-list,
.numbered-list {
  margin: 0;
  display: grid;
  gap: 0.85rem;
  color: var(--gray-700);
  font-size: 0.92rem;
}

.top-list,
.check-list {
  list-style: none;
  padding: 0;
}

.bullet-list,
.numbered-list {
  padding-left: 1.2rem;
}

.top-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
  margin-bottom: 0.2rem;
}

.top-row .amount {
  margin-left: auto;
  font-weight: 700;
}

.dot {
  width: 0.7rem;
  height: 0.7rem;
  border-radius: 50%;
}

.check-list li {
  display: flex;
  gap: 0.5rem;
}

.check-list svg {
  flex-shrink: 0;
  margin-top: 0.2rem;
  color: var(--green-600);
}

.reduce-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 1rem;
}

.reduce-item {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.5rem;
  padding: 1rem;
  border: 1px solid var(--gray-200);
  border-radius: var(--radius);
  background: var(--gray-50);
  font-size: 0.92rem;
  color: var(--gray-700);
}

.saving {
  font-size: 0.82rem;
  color: var(--green-700);
}

.disclaimer {
  font-size: 0.8rem;
  color: var(--gray-500);
  text-align: center;
}
</style>
