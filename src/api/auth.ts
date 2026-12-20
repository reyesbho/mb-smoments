import axios from 'axios';
import { BASE_URL } from './config';

export interface SesionApi {
  sessionToken: string;
  expiresAt?: number;
}

// Cambia el idToken de Firebase por una sesión de la API.
// Usa axios directo (sin los interceptores del cliente) para no entrar en ciclos de renovación.
export async function authMomentsAction(idToken: string): Promise<SesionApi> {
  const { data } = await axios.post(`${BASE_URL}/user/auth`, { idToken }, { withCredentials: true });
  if (!data?.sessionToken) throw new Error('La API no devolvió la sesión');
  return { sessionToken: data.sessionToken, expiresAt: data.expiresAt };
}

// Borra la cookie de sesión en la API. Si falla (sin red), la sesión vence sola.
export async function logoutApiAction(): Promise<void> {
  await axios.post(`${BASE_URL}/user/logout`, null, { withCredentials: true }).catch(() => undefined);
}
