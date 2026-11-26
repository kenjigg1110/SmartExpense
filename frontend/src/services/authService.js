import { api } from './api';
import { authStore } from '@/store/auth';

export const authService = {
  async register({ name, email, password }) {
    const { token, user } = await api.post('/auth/register', { name, email, password });
    authStore.setSession(token, user);
    return user;
  },

  async login({ email, password }) {
    const { token, user } = await api.post('/auth/login', { email, password });
    authStore.setSession(token, user);
    return user;
  },

  async fetchProfile() {
    const { user } = await api.get('/auth/me');
    authStore.setUser(user);
    return user;
  },

  async updateProfile({ name }) {
    const { user } = await api.put('/auth/me', { name });
    authStore.setUser(user);
    return user;
  },

  // Con JWT la sesión vive en el cliente: cerrar sesión = borrar el token.
  logout() {
    authStore.clear();
  },
};
