import axios from 'axios';
import { env } from '../../config/env';
export const api = axios.create({ baseURL: env.apiUrl, timeout: 10000 });
export const errorMessage = (e: unknown): string =>
  axios.isAxiosError<{ message?: string }>(e)
    ? e.response?.data?.message ?? 'Cannot reach the server. Check your connection and try again.'
    : 'Something went wrong. Try again.';
