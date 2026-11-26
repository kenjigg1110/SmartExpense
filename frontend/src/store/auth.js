// Estado global de sesión (sin librerías extra: solo reactive de Vue).
// El token y los datos básicos del usuario se guardan en localStorage
// para mantener la sesión al recargar la página.
import { reactive, computed } from 'vue';

const TOKEN_KEY = 'smartexpense_token';
const USER_KEY = 'smartexpense_user';

function readUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || 'null');
  } catch {
    return null;
  }
}

const state = reactive({
  token: localStorage.getItem(TOKEN_KEY),
  user: readUser(),
});

export const authStore = {
  state,
  isAuthenticated: computed(() => Boolean(state.token)),

  setSession(token, user) {
    state.token = token;
    state.user = user;
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },

  setUser(user) {
    state.user = user;
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },

  clear() {
    state.token = null;
    state.user = null;
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
};
