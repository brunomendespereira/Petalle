import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';

const push = vi.fn();
const replace = vi.fn();
vi.mock('next/router', () => ({ useRouter: () => ({ push, replace, pathname: '/bem-vindo' }) }));

const hasSession = vi.fn();
const hasSeenInstallTutorial = vi.fn();
const markInstallTutorialSeen = vi.fn();
vi.mock('@/lib/session', () => ({
  hasSession: (...a) => hasSession(...a),
  hasSeenInstallTutorial: (...a) => hasSeenInstallTutorial(...a),
  markInstallTutorialSeen: (...a) => markInstallTutorialSeen(...a),
}));

const usePlatformMock = vi.fn();
vi.mock('@/hooks/usePlatform', () => ({ usePlatform: (...a) => usePlatformMock(...a) }));

const { default: BemVindo } = await import('@/pages/bem-vindo');

beforeEach(() => {
  push.mockClear();
  replace.mockClear();
  hasSession.mockReset().mockReturnValue(true);
  hasSeenInstallTutorial.mockReset().mockReturnValue(false);
  markInstallTutorialSeen.mockClear();
  usePlatformMock.mockReset();
});

describe('BemVindo', () => {
  it('mostra as instruções de instalação para iOS', async () => {
    usePlatformMock.mockReturnValue({
      os: 'ios',
      isStandalone: false,
      canPromptInstall: false,
      promptInstall: vi.fn(),
    });

    render(<BemVindo />);

    await screen.findByText(/Adicionar à Tela de Início/);
  });

  it('pula direto para /caixa quando o app já está instalado (standalone)', async () => {
    usePlatformMock.mockReturnValue({
      os: 'ios',
      isStandalone: true,
      canPromptInstall: false,
      promptInstall: vi.fn(),
    });

    render(<BemVindo />);

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/caixa'));
  });

  it('pula direto para /caixa quando o tutorial já foi visto antes', async () => {
    hasSeenInstallTutorial.mockReturnValue(true);
    usePlatformMock.mockReturnValue({
      os: 'android',
      isStandalone: false,
      canPromptInstall: false,
      promptInstall: vi.fn(),
    });

    render(<BemVindo />);

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/caixa'));
  });

  it('marca o tutorial como visto e vai para /caixa ao continuar no navegador', async () => {
    usePlatformMock.mockReturnValue({
      os: 'desktop',
      isStandalone: false,
      canPromptInstall: false,
      promptInstall: vi.fn(),
    });

    render(<BemVindo />);

    const skipButton = await screen.findByRole('button', { name: 'Continuar no navegador' });
    skipButton.click();

    expect(markInstallTutorialSeen).toHaveBeenCalled();
    expect(push).toHaveBeenCalledWith('/caixa');
  });

  it('redireciona para /login quando não há sessão', async () => {
    hasSession.mockReturnValue(false);
    usePlatformMock.mockReturnValue({
      os: 'desktop',
      isStandalone: false,
      canPromptInstall: false,
      promptInstall: vi.fn(),
    });

    render(<BemVindo />);

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/login'));
  });
});
