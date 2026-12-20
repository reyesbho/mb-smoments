import { signInWithEmailAndPassword, type UserCredential } from 'firebase/auth';
import { authFirebase } from '../firebase';
import { authMomentsAction } from '../api/auth';
import { logoutAction } from './logout.action';
import type { AuthResponse } from '../types';

export const loginAction = async (email: string, password: string): Promise<AuthResponse | null> => {
  try {
    const userCredentials: UserCredential = await signInWithEmailAndPassword(
      authFirebase,
      email,
      password
    );

    const idToken = await userCredentials.user.getIdToken();
    const authCredentials: AuthResponse = {
      accessToken:   '',
      displayName:   userCredentials.user.displayName ?? '',
      email:         userCredentials.user.email ?? '',
      emailVerified: userCredentials.user.emailVerified,
      uid:           userCredentials.user.uid,
    };

    try {
      // La API devuelve su propia sesión: esa es la que se guarda y se manda como Bearer
      const sesion = await authMomentsAction(idToken);
      authCredentials.accessToken = sesion.sessionToken;
      authCredentials.expiresAt = sesion.expiresAt;
    } catch {
      await logoutAction();
      throw new Error('Error al autenticarse');
    }

    return authCredentials;
  } catch (error) {
    return null;
  }
};
