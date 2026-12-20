import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { authFirebase } from '../firebase';
import { loadSession, saveSession } from '../storage/session';
import { useAuthStore } from '../store/useAuthStore';
import { authMomentsAction } from './auth';

import { BASE_URL } from './config';

export { BASE_URL };

const client = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

// ─── Request: sesión de la API guardada en SecureStore ────────────────────────
client.interceptors.request.use(async (config) => {
  const session = await loadSession();
  if (session?.accessToken) {
    config.headers.Authorization = `Bearer ${session.accessToken}`;
  }
  return config;
});

// ─── Renovación: la sesión de la API dura 1 h ─────────────────────────────────
// Mientras Firebase recuerde al usuario (la app sigue abierta) se pide un idToken
// nuevo y otra sesión, sin volver al login. Varios 401 comparten la renovación.
let renovando: Promise<string | null> | null = null;

const renovarSesion = (): Promise<string | null> => {
  renovando ??= (async () => {
    const user = authFirebase.currentUser;
    const stored = await loadSession();
    if (!user || !stored) return null;
    try {
      const sesion = await authMomentsAction(await user.getIdToken());
      await saveSession({ ...stored, accessToken: sesion.sessionToken, expiresAt: sesion.expiresAt });
      return sesion.sessionToken;
    } catch {
      return null;
    }
  })().finally(() => { renovando = null; });
  return renovando;
};

// ─── Response: 401 → renovar y reintentar; si no se puede (o 403) → login ─────
client.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as (InternalAxiosRequestConfig & { _reintento?: boolean }) | undefined;
    const status = error.response?.status;

    if (status === 401 && config && !config._reintento) {
      config._reintento = true;
      const token = await renovarSesion();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
        return client(config);
      }
    }

    if (status === 401 || status === 403) {
      await useAuthStore.getState().logout();
    }
    return Promise.reject(error);
  }
);

export default client;
