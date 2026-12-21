import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { z } from 'zod';

const envSchema = z.object({
  apiUrl: z.string().url().default('http://localhost:4000'),
  wsUrl: z.string().url().default('http://localhost:4000'),
  environment: z.enum(['development', 'staging', 'production']).default('development'),
});

function resolveLocalHost(url: string): string {
  if (__DEV__ && /^https?:\/\/localhost(:|\/|$)/.test(url)) {
    const host =
      Platform.OS === 'web'
        ? globalThis.location?.hostname
        : Constants.expoConfig?.hostUri?.split(':')[0];
    if (
      host &&
      /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host) &&
      /^\d+(\.\d+){3}$/.test(host)
    )
      return url.replace('localhost', host);
    if (Platform.OS === 'android') return url.replace('localhost', '10.0.2.2');
  }
  return url;
}

const rawApi = resolveLocalHost(process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000');
const rawWs = resolveLocalHost(
  process.env.EXPO_PUBLIC_WS_URL || process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000',
);

export const env = envSchema.parse({
  apiUrl: rawApi,
  wsUrl: rawWs,
  environment: process.env.EXPO_PUBLIC_ENV || 'development',
});
