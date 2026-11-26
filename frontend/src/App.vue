<script setup>
import { useRoute } from 'vue-router';
import AppLayout from '@/components/AppLayout.vue';

const route = useRoute();
</script>

<template>
  <!-- Las pantallas de login/registro no llevan menú lateral -->
  <RouterView v-if="route.meta.guestOnly" />
  <AppLayout v-else>
    <RouterView />
  </AppLayout>
</template>
