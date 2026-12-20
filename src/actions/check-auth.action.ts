import { authFirebase } from '../firebase';
import { authMomentsAction } from '../api/auth';
import { logoutAction } from './logout.action';
import { loadSession } from '../storage/session';
import type { AuthResponse } from '../types';

export const checkAuthAction = async (): Promise<AuthResponse | null> => {
  const stored = await loadSession();
  // Sin sesión guardada → Login
  if (!stored) return null;

  // Firebase usa inMemoryPersistence: solo recuerda al usuario mientras la app sigue abierta.
  const firebaseUser = authFirebase.currentUser;

  if (firebaseUser) {
    // Firebase tiene al usuario → sesión nueva de la API con un idToken fresco
    try {
      const sesion = await authMomentsAction(await firebaseUser.getIdToken());
      return {
        accessToken:   sesion.sessionToken,
        expiresAt:     sesion.expiresAt,
        displayName:   firebaseUser.displayName ?? stored.displayName,
        email:         firebaseUser.email       ?? stored.email,
        emailVerified: firebaseUser.emailVerified,
        uid:           firebaseUser.uid,
      };
    } catch {
      await logoutAction();
      return null;
    }
  }

  // Reinicio del app: no hay forma de renovar sin Firebase.
  // Sesión vencida (o de una versión anterior, sin vencimiento) → Login.
  if (!stored.expiresAt || stored.expiresAt <= Date.now()) return null;
  return stored;
};
