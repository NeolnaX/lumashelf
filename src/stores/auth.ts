import { defineStore } from 'pinia';
import { api, clearToken, setToken, type User } from '../api';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null as User | null,
    ready: false
  }),
  actions: {
    async bootstrap() {
      try {
        const { user } = await api.me();
        this.user = user;
      } catch {
        clearToken();
        this.user = null;
      } finally {
        this.ready = true;
      }
    },
    async login(username: string, password: string) {
      const data = await api.login({ username, password });
      setToken(data.token);
      this.user = data.user;
    },
    async register(username: string, password: string) {
      const data = await api.register({ username, password });
      setToken(data.token);
      this.user = data.user;
    },
    logout() {
      clearToken();
      this.user = null;
    }
  }
});
