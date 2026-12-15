import AsyncStorage from '@react-native-async-storage/async-storage';

export interface StorageAdapter {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

const memoryStore = new Map<string, string>();

export const memoryStorage: StorageAdapter = {
  async getItem(key) {
    return memoryStore.get(key) ?? null;
  },
  async setItem(key, value) {
    memoryStore.set(key, value);
  },
  async removeItem(key) {
    memoryStore.delete(key);
  },
};

/**
 * Persistent app storage backed by AsyncStorage with safe fallback
 * when running in non-browser SSR contexts.
 */
export const appStorage: StorageAdapter = {
  async getItem(key) {
    try {
      return await AsyncStorage.getItem(key);
    } catch {
      return memoryStorage.getItem(key);
    }
  },
  async setItem(key, value) {
    try {
      await AsyncStorage.setItem(key, value);
    } catch {
      await memoryStorage.setItem(key, value);
    }
  },
  async removeItem(key) {
    try {
      await AsyncStorage.removeItem(key);
    } catch {
      await memoryStorage.removeItem(key);
    }
  },
};

export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'nethoc.auth.access_token',
  REFRESH_TOKEN: 'nethoc.auth.refresh_token',
  SESSION: 'nethoc.auth.session',
  INTRO_SEEN: 'nethoc.app.intro_seen',
  MOCK_DB: 'nethoc.mock.db',
  THEME_PREFERENCE: 'nethoc.app.theme_preference',
} as const;
