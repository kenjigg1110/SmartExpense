import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    port: 5173,
    // En desarrollo, las peticiones a /api se reenvían al backend.
    // Así no hace falta configurar VITE_API_URL localmente.
    proxy: {
      '/api': 'http://localhost:4000',
    },
  },
});
