import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { api } from './api';

const STAGING_KEY = 'nxlp_grid_staging_grant';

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

export async function isStagingVerified(): Promise<boolean> {
  const v = await getItem(STAGING_KEY);
  return v === 'staging-verified';
}

export async function verifyStagingPasscode(passcode: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const { data } = await api.post('/staging/verify', { passcode });
    if (data?.grant) {
      await setItem(STAGING_KEY, data.grant);
      return { ok: true };
    }
    return { ok: false, error: 'Verification failed' };
  } catch (e: any) {
    return { ok: false, error: e?.response?.data?.detail || 'Verification failed' };
  }
}

export async function clearStaging() {
  await delItem(STAGING_KEY);
}
