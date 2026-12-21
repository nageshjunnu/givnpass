import { MMKV } from 'react-native-mmkv';

interface StorageAdapter {
  getString: (key: string) => string | undefined;
  set: (key: string, value: string) => void;
  delete: (key: string) => void;
  contains: (key: string) => boolean;
}

const memoryFallback = new Map<string, string>();

let storage: StorageAdapter;
try {
  const mmkv = new MMKV({ id: 'givnpass-fast-storage' });
  storage = {
    getString: (k) => mmkv.getString(k),
    set: (k, v) => mmkv.set(k, v),
    delete: (k) => mmkv.delete(k),
    contains: (k) => mmkv.contains(k),
  };
} catch {
  storage = {
    getString: (k) => memoryFallback.get(k),
    set: (k, v) => memoryFallback.set(k, v),
    delete: (k) => memoryFallback.delete(k),
    contains: (k) => memoryFallback.has(k),
  };
}

export const fastStorage = {
  getJson<T>(key: string, fallback: T): T {
    try {
      const raw = storage.getString(key);
      if (!raw) return fallback;
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  },
  setJson<T>(key: string, value: T): void {
    try {
      storage.set(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota errors
    }
  },
  getString(key: string): string | undefined {
    return storage.getString(key);
  },
  setString(key: string, value: string): void {
    storage.set(key, value);
  },
  remove(key: string): void {
    storage.delete(key);
  },
};
