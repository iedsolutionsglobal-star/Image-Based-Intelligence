import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const BASE = process.env.EXPO_PUBLIC_BACKEND_URL;

export const api = axios.create({
  baseURL: `${BASE}/api`,
  timeout: 30000,
});

const TOKEN_KEY = 'nxlp_grid_token';

async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    try { return window.localStorage.getItem(key); } catch { return null; }
  }
  return await SecureStore.getItemAsync(key);
}
async function setItem(key: string, value: string) {
  if (Platform.OS === 'web') {
    try { window.localStorage.setItem(key, value); } catch {}
    return;
  }
  await SecureStore.setItemAsync(key, value);
}
async function delItem(key: string) {
  if (Platform.OS === 'web') {
    try { window.localStorage.removeItem(key); } catch {}
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export async function setToken(token: string) {
  await setItem(TOKEN_KEY, token);
}
export async function getToken(): Promise<string | null> {
  return await getItem(TOKEN_KEY);
}
export async function clearToken() {
  await delItem(TOKEN_KEY);
}

api.interceptors.request.use(async (config) => {
  const token = await getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export type User = {
  id: string;
  name: string;
  email: string;
  role: string;
  organization?: string;
  country?: string;
};

export async function login(email: string, password: string) {
  const { data } = await api.post('/auth/login', { email, password });
  await setToken(data.access_token);
  return data.user as User;
}

export async function register(payload: {
  name: string; email: string; password: string; role: string; organization?: string; country?: string;
}) {
  const { data } = await api.post('/auth/register', payload);
  await setToken(data.access_token);
  return data.user as User;
}

export async function fetchMe(): Promise<User | null> {
  try {
    const { data } = await api.get('/auth/me');
    return data;
  } catch {
    return null;
  }
}
