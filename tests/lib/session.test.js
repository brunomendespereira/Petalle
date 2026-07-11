import { describe, it, expect, vi, beforeEach } from 'vitest';

const clearLocalData = vi.fn().mockResolvedValue();
vi.mock('@/lib/offline/localDb', () => ({ clearLocalData: (...a) => clearLocalData(...a) }));

const {
  saveSession,
  getSessionUser,
  hasSession,
  clearSession,
  hasSeenInstallTutorial,
  markInstallTutorialSeen,
} = await import('@/lib/session');

beforeEach(() => {
  localStorage.removeItem('petalle_session');
  localStorage.removeItem('petalle_user');
  localStorage.removeItem('petalle_install_tutorial_seen');
  clearLocalData.mockClear();
});

describe('sessão client-side', () => {
  it('hasSession é falso antes do login', () => {
    expect(hasSession()).toBe(false);
  });

  it('saveSession marca a sessão como ativa e guarda os dados do usuário', () => {
    saveSession({ id: 'u1', businessName: 'Studio', email: 'a@a.com' });

    expect(hasSession()).toBe(true);
    expect(getSessionUser()).toEqual({ id: 'u1', businessName: 'Studio', email: 'a@a.com' });
  });

  it('clearSession limpa a sessão e apaga os dados locais do Dexie', async () => {
    saveSession({ id: 'u1', businessName: 'Studio', email: 'a@a.com' });

    await clearSession();

    expect(hasSession()).toBe(false);
    expect(getSessionUser()).toBeNull();
    expect(clearLocalData).toHaveBeenCalledTimes(1);
  });
});

describe('tutorial de instalação', () => {
  it('hasSeenInstallTutorial é falso por padrão', () => {
    expect(hasSeenInstallTutorial()).toBe(false);
  });

  it('markInstallTutorialSeen marca como visto', () => {
    markInstallTutorialSeen();
    expect(hasSeenInstallTutorial()).toBe(true);
  });
});
