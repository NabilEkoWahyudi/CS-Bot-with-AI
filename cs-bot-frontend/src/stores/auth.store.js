import { defineStore } from 'pinia';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    isLoggedIn: localStorage.getItem('isLoggedIn') === 'true',
    user: (() => {
      try {
        const data = JSON.parse(localStorage.getItem('userAccount') || '{}');
        if (data._p) {
          const rest = JSON.parse(decodeURIComponent(atob(data._p)));
          return { role: data.role, ...rest };
        }
        return data; // Fallback jika format lama
      } catch (e) {
        return {};
      }
    })(),
    unauthorizedAccess: localStorage.getItem('_unauthorized_access') === 'true'
  }),
  actions: {
    login(userData) {
      this.isLoggedIn = true;
      this.user = userData;
      localStorage.setItem('isLoggedIn', 'true');
      
      // Save user account with simple encoding for the rest of data
      if (userData) {
        const { role, ...rest } = userData;
        const payload = btoa(encodeURIComponent(JSON.stringify(rest)));
        localStorage.setItem('userAccount', JSON.stringify({ role, _p: payload }));
      }
    },
    logout() {
      this.isLoggedIn = false;
      this.user = {};
      this.unauthorizedAccess = false;
      localStorage.removeItem('isLoggedIn');
      localStorage.removeItem('userAccount');
      localStorage.removeItem('_unauthorized_access');
      localStorage.clear(); // Bersihkan sisa data
    },
    setUnauthorized(value) {
      this.unauthorizedAccess = value;
      if (value) {
        localStorage.setItem('_unauthorized_access', 'true');
      } else {
        localStorage.removeItem('_unauthorized_access');
      }
    }
  },
  getters: {
    userRole: (state) => state.user?.role?.replace(/\s/g, '').toUpperCase() || '',
    isAdmin: (state) => {
      const role = state.user?.role?.replace(/\s/g, '').toUpperCase() || '';
      return role === 'SUPERADMIN' || role === 'ADMIN';
    }
  }
});
