import { clearLocalData } from '@/lib/offline/localDb';

const SESSION_FLAG_KEY = 'petalle_session';
const SESSION_USER_KEY = 'petalle_user';
const INSTALL_TUTORIAL_SEEN_KEY = 'petalle_install_tutorial_seen';

// Flag não sensível usada só para UX (evitar mostrar a tela de login por
// engano ao abrir o app offline). A autenticação de verdade é o cookie
// httpOnly, validado pelo servidor em cada chamada de API — ver CLAUDE.md.
export function saveSession(user) {
  localStorage.setItem(SESSION_FLAG_KEY, '1');
  localStorage.setItem(SESSION_USER_KEY, JSON.stringify(user));
}

export function hasSession() {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem(SESSION_FLAG_KEY) === '1';
}

export function getSessionUser() {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(SESSION_USER_KEY);
  return raw ? JSON.parse(raw) : null;
}

export async function clearSession() {
  localStorage.removeItem(SESSION_FLAG_KEY);
  localStorage.removeItem(SESSION_USER_KEY);
  await clearLocalData();
}

// Controla se o tutorial de instalação (pages/bem-vindo.js) já foi
// mostrado, para não repeti-lo a cada login.
export function hasSeenInstallTutorial() {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem(INSTALL_TUTORIAL_SEEN_KEY) === '1';
}

export function markInstallTutorialSeen() {
  localStorage.setItem(INSTALL_TUTORIAL_SEEN_KEY, '1');
}
