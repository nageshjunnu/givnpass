import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { fastStorage } from './mmkv';

const FALLBACK_PREFIX = 'sec_';

export const secureStorage = {
  async getItem(key: string): Promise<string | null> {
    if (Platform.OS === 'web') {
      return fastStorage.getString(`${FALLBACK_PREFIX}${key}`) ?? null;
    }
    try {
      return await SecureStore.getItemAsync(key);
    } catch {
      return fastStorage.getString(`${FALLBACK_PREFIX}${key}`) ?? null;
    }
  },

  async setItem(key: string, value: string): Promise<void> {
    if (Platform.OS === 'web') {
      fastStorage.setString(`${FALLBACK_PREFIX}${key}`, value);
      return;
    }
    try {
      await SecureStore.setItemAsync(key, value);
    } catch {
      fastStorage.setString(`${FALLBACK_PREFIX}${key}`, value);
    }
  },

  async removeItem(key: string): Promise<void> {
    if (Platform.OS === 'web') {
      fastStorage.remove(`${FALLBACK_PREFIX}${key}`);
      return;
    }
    try {
      await SecureStore.deleteItemAsync(key);
    } catch {
      fastStorage.remove(`${FALLBACK_PREFIX}${key}`);
    }
  },
};
