<script setup>
// Formulario reutilizable para crear y editar movimientos.
// Para gastos, puede pedir al backend (Gemini) una categoría sugerida.
import { computed, onMounted, reactive, ref, watch } from 'vue';
import AppIcon from './AppIcon.vue';
import AlertMessage from './AlertMessage.vue';
import { transactionService } from '@/services/transactionService';
import { aiService } from '@/services/aiService';
import { todayISO } from '@/utils/format';

const props = defineProps({
  initial: { type: Object, default: null }, // movimiento existente al editar
  submitting: { type: Boolean, default: false },
  serverErrors: { type: Object, default: () => ({}) },
  submitText: { type: String, default: 'Guardar movimiento' },
});
const emit = defineEmits(['submit', 'cancel']);

const form = reactive({
  type: props.initial?.type || 'gasto',
  description: props.initial?.description || '',
  amount: props.initial?.amount ?? '',
  category: props.initial?.category || '',
  date: props.initial?.date || todayISO(),
});

// No se permiten fechas futuras (según la fecha local del usuario).
const maxDate = todayISO();

const categories = ref({ ingreso: [], gasto: [] });
const categoriesError = ref('');
const localErrors = ref({});
const errors = computed(() => ({ ...props.serverErrors, ...localErrors.value }));

// ---- Sugerencia de categoría con IA ----
const suggestion = ref(null); // { category, source }
const suggesting = ref(false);
const categoryTouched = ref(Boolean(props.initial)); // al editar no se sobrescribe la categoría
let suggestionRequestId = 0;

const currentCategories = computed(() => categories.value[form.type] || []);
const canSuggest = computed(() => form.type === 'gasto' && form.description.trim().length >= 3);

onMounted(async () => {
  try {
    categories.value = await transactionService.getCategories();
  } catch (err) {
    categoriesError.value = err.message;
  }
});

// Si cambia el tipo y la categoría ya no aplica, se limpia.
watch(
  () => form.type,
  () => {
    if (!currentCategories.value.includes(form.category)) form.category = '';
    suggestion.value = null;
  }
);

async function suggestCategory({ force = false } = {}) {
  if (!canSuggest.value || (categoryTouched.value && !force)) return;
  const requestId = ++suggestionRequestId;
  suggesting.value = true;
  try {
    const result = await aiService.classify(form.description.trim());
    // Ignora respuestas viejas si el usuario siguió escribiendo.
    if (requestId !== suggestionRequestId || form.type !== 'gasto') return;
    suggestion.value = result;
    form.category = result.category;
  } catch {
    if (requestId === suggestionRequestId) suggestion.value = null;
  } finally {
    if (requestId === suggestionRequestId) suggesting.value = false;
  }
}

function onCategoryChange() {
  categoryTouched.value = true;
}

function validate() {
  const e = {};
  const amount = Number(form.amount);
  if (form.description.trim().length < 2) e.description = 'Escribe una descripción (mínimo 2 caracteres).';
  if (!Number.isFinite(amount) || amount <= 0) e.amount = 'La cantidad debe ser mayor a 0.';
  if (!form.category) e.category = 'Selecciona una categoría.';
  if (!form.date) e.date = 'Selecciona una fecha.';
  else if (form.date > todayISO()) e.date = 'La fecha no puede ser futura.';
  localErrors.value = e;
  return Object.keys(e).length === 0;
}

function onSubmit() {
  if (!validate()) return;
  emit('submit', {
    type: form.type,
    description: form.description.trim(),
    amount: Number(form.amount),
    category: form.category,
    date: form.date,
  });
}
</script>

<template>
  <form class="form-grid" novalidate @submit.prevent="onSubmit">
    <AlertMessage v-if="categoriesError" type="error" :message="categoriesError" />

    <!-- Tipo -->
    <div class="field">
      <span class="label">Tipo de movimiento</span>
      <div class="type-toggle" role="radiogroup">
        <button
          type="button"
          role="radio"
          :aria-checked="form.type === 'gasto'"
          :class="{ active: form.type === 'gasto', expense: true }"
          @click="form.type = 'gasto'"
        >
          <AppIcon name="arrowDown" :size="16" /> Gasto
        </button>
        <button
          type="button"
          role="radio"
          :aria-checked="form.type === 'ingreso'"
          :class="{ active: form.type === 'ingreso', income: true }"
          @click="form.type = 'ingreso'"
        >
          <AppIcon name="arrowUp" :size="16" /> Ingreso
        </button>
      </div>
    </div>

    <!-- Descripción -->
    <div class="field">
      <label for="description">Descripción</label>
      <input
        id="description"
        v-model="form.description"
        class="input"
        :class="{ 'has-error': errors.description }"
        maxlength="120"
        :placeholder="form.type === 'gasto' ? 'Ej. Comida en McDonald’s' : 'Ej. Pago de nómina'"
        autocomplete="off"
        @blur="suggestCategory()"
      />
      <span v-if="errors.description" class="field-error">{{ errors.description }}</span>
    </div>

    <div class="form-row">
      <!-- Cantidad -->
      <div class="field">
        <label for="amount">Cantidad (MXN)</label>
        <div class="money-input">
          <span>$</span>
          <input
            id="amount"
            v-model="form.amount"
            class="input"
            :class="{ 'has-error': errors.amount }"
            type="number"
            min="0.01"
            step="0.01"
            inputmode="decimal"
            placeholder="0.00"
          />
        </div>
        <span v-if="errors.amount" class="field-error">{{ errors.amount }}</span>
      </div>

      <!-- Fecha -->
      <div class="field">
        <label for="date">Fecha</label>
        <input id="date" v-model="form.date" class="input" :class="{ 'has-error': errors.date }" type="date" :max="maxDate" />
        <span v-if="errors.date" class="field-error">{{ errors.date }}</span>
      </div>
    </div>

    <!-- Categoría -->
    <div class="field">
      <div class="category-label">
        <label for="category">Categoría</label>
        <button
          v-if="form.type === 'gasto'"
          type="button"
          class="btn btn-ghost btn-sm ai-btn"
          :disabled="!canSuggest || suggesting"
          @click="suggestCategory({ force: true })"
        >
          <AppIcon name="sparkles" :size="16" />
          {{ suggesting ? 'Analizando...' : 'Sugerir con IA' }}
        </button>
      </div>
      <select
        id="category"
        v-model="form.category"
        class="select"
        :class="{ 'has-error': errors.category }"
        @change="onCategoryChange"
      >
        <option value="" disabled>Selecciona una categoría</option>
        <option v-for="cat in currentCategories" :key="cat" :value="cat">{{ cat }}</option>
      </select>
      <span v-if="errors.category" class="field-error">{{ errors.category }}</span>
      <span v-else-if="suggestion && form.type === 'gasto'" class="field-hint suggestion">
        <span class="badge badge-ai"><AppIcon name="sparkles" :size="12" /> Sugerencia</span>
        {{ suggestion.source === 'ia' ? 'Categoría sugerida por IA' : 'Sugerida por reglas locales (IA no disponible)' }}:
        <strong>{{ suggestion.category }}</strong>. Puedes cambiarla si no es correcta.
      </span>
      <span v-else-if="form.type === 'gasto'" class="field-hint">
        Escribe la descripción y la IA sugerirá una categoría automáticamente.
      </span>
    </div>

    <div class="form-actions">
      <button type="button" class="btn btn-secondary" :disabled="submitting" @click="emit('cancel')">Cancelar</button>
      <button type="submit" class="btn btn-primary" :disabled="submitting">
        {{ submitting ? 'Guardando...' : submitText }}
      </button>
    </div>
  </form>
</template>

<style scoped>
.type-toggle {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.5rem;
  padding: 0.3rem;
  background: var(--gray-100);
  border-radius: var(--radius);
}

.type-toggle button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  padding: 0.6rem;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  font: inherit;
  font-weight: 600;
  color: var(--gray-500);
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}

.type-toggle button.active {
  background: var(--white);
  box-shadow: var(--shadow-sm);
}

.type-toggle button.active.expense {
  color: var(--expense);
}

.type-toggle button.active.income {
  color: var(--income);
}

.money-input {
  position: relative;
}

.money-input span {
  position: absolute;
  left: 0.8rem;
  top: 50%;
  transform: translateY(-50%);
  color: var(--gray-500);
}

.money-input .input {
  padding-left: 1.6rem;
}

.category-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.ai-btn {
  color: var(--green-700);
}

.suggestion {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-top: 0.5rem;
}

@media (max-width: 480px) {
  .form-actions {
    flex-direction: column-reverse;
  }

  .form-actions .btn {
    width: 100%;
  }
}
</style>
