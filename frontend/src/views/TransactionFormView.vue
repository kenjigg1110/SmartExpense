<script setup>
// Vista para crear (/movimientos/nuevo) o editar (/movimientos/:id/editar).
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import PageHeader from '@/components/PageHeader.vue';
import TransactionForm from '@/components/TransactionForm.vue';
import LoadingState from '@/components/LoadingState.vue';
import AlertMessage from '@/components/AlertMessage.vue';
import { transactionService } from '@/services/transactionService';

const route = useRoute();
const router = useRouter();

const isEdit = computed(() => Boolean(route.params.id));
const transaction = ref(null);
const loading = ref(false);
const loadError = ref('');
const submitting = ref(false);
const submitError = ref('');
const serverErrors = ref({});
const formKey = ref(0); // fuerza a reiniciar el formulario al cambiar de ruta

watch(
  () => route.params.id,
  async (id) => {
    transaction.value = null;
    loadError.value = '';
    submitError.value = '';
    serverErrors.value = {};
    formKey.value += 1;
    if (!id) return;
    loading.value = true;
    try {
      transaction.value = await transactionService.get(id);
    } catch (err) {
      loadError.value = err.status === 404 ? 'Este movimiento no existe o no te pertenece.' : err.message;
    } finally {
      loading.value = false;
    }
  },
  { immediate: true }
);

async function onSubmit(data) {
  submitting.value = true;
  submitError.value = '';
  serverErrors.value = {};
  try {
    if (isEdit.value) {
      await transactionService.update(route.params.id, data);
    } else {
      await transactionService.create(data);
    }
    router.push('/movimientos');
  } catch (err) {
    submitError.value = err.message;
    serverErrors.value = err.details;
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <div class="page narrow">
    <PageHeader
      :title="isEdit ? 'Editar movimiento' : 'Agregar movimiento'"
      :subtitle="isEdit ? 'Actualiza los datos del movimiento.' : 'Registra un nuevo ingreso o gasto.'"
    />

    <article class="card">
      <LoadingState v-if="loading" />
      <AlertMessage v-else-if="loadError" type="error">
        {{ loadError }} <RouterLink to="/movimientos">Volver a mis movimientos</RouterLink>
      </AlertMessage>
      <template v-else-if="!isEdit || transaction">
        <AlertMessage v-if="submitError" type="error" :message="submitError" class="mb" />
        <TransactionForm
          :key="formKey"
          :initial="transaction"
          :submitting="submitting"
          :server-errors="serverErrors"
          :submit-text="isEdit ? 'Guardar cambios' : 'Guardar movimiento'"
          @submit="onSubmit"
          @cancel="router.back()"
        />
      </template>
    </article>
  </div>
</template>

<style scoped>
.narrow {
  max-width: 640px;
}

.mb {
  margin-bottom: 1rem;
}
</style>
