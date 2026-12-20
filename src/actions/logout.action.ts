import { signOut } from 'firebase/auth';
import { authFirebase } from '../firebase';
import { logoutApiAction } from '../api/auth';

export const logoutAction = async (): Promise<void> => {
  // Primero Firebase, para que nada renueve la sesión mientras se cierra
  await signOut(authFirebase).catch(() => undefined);
  await logoutApiAction();
};
