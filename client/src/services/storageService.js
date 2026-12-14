import { createInitialDataset } from '../data/mockData';

const STORE_KEY = 'ams_dataset_v1';
const TOKEN_KEY = 'ams_token';
const USER_KEY = 'ams_user';

export const storageService = {
  getDataset() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.students)) {
          return parsed;
        }
      }
    } catch {
      // Fallback to fresh dataset if localStorage is corrupted
    }
    const fresh = createInitialDataset();
    this.saveDataset(fresh);
    return fresh;
  },

  saveDataset(dataset) {
    localStorage.setItem(STORE_KEY, JSON.stringify(dataset));
  },

  resetDataset() {
    const fresh = createInitialDataset();
    this.saveDataset(fresh);
    return fresh;
  },

  getToken() {
    return localStorage.getItem(TOKEN_KEY);
  },

  setSession(token, user) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },

  getSessionUser() {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
};
