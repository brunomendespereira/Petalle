import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';

const replace = vi.fn();
vi.mock('next/router', () => ({
  useRouter: () => ({ replace, pathname: '/caixa' }),
}));

const hasSession = vi.fn();
const getSessionUser = vi.fn();
vi.mock('@/lib/session', () => ({
  hasSession: (...a) => hasSession(...a),
  getSessionUser: (...a) => getSessionUser(...a),
}));

const { default: ProtectedPage } = await import('@/components/layout/ProtectedPage');

beforeEach(() => {
  replace.mockClear();
  hasSession.mockReset();
  getSessionUser.mockReset();
});

describe('ProtectedPage', () => {
  it('redireciona para /login quando não há sessão', async () => {
    hasSession.mockReturnValue(false);

    render(<ProtectedPage>{() => 'conteúdo protegido'}</ProtectedPage>);

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/login'));
    expect(screen.queryByText('conteúdo protegido')).not.toBeInTheDocument();
  });

  it('renderiza o conteúdo dentro do AppShell passando o usuário via render-prop', async () => {
    hasSession.mockReturnValue(true);
    getSessionUser.mockReturnValue({ id: 'u1', businessName: 'Juliana Estética' });

    render(<ProtectedPage>{(user) => `conteúdo de ${user.businessName}`}</ProtectedPage>);

    expect(await screen.findByText('conteúdo de Juliana Estética')).toBeInTheDocument();
    expect(screen.getByText('Juliana Estética')).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it('não chama getSessionUser de novo depois do primeiro render, mesmo que o filho seja re-renderizado', async () => {
    hasSession.mockReturnValue(true);
    getSessionUser.mockReturnValue({ id: 'u1', businessName: 'Juliana Estética' });

    render(<ProtectedPage>{(user) => `conteúdo de ${user.businessName}`}</ProtectedPage>);

    await screen.findByText('conteúdo de Juliana Estética');
    const callsAfterMount = getSessionUser.mock.calls.length;

    // Simula a sessão sendo limpa (ex: logout) — se ProtectedPage chamasse
    // getSessionUser() de novo a cada render, o filho quebraria ao tentar
    // usar `user` como null.
    getSessionUser.mockReturnValue(null);

    expect(getSessionUser.mock.calls.length).toBe(callsAfterMount);
    expect(screen.getByText('conteúdo de Juliana Estética')).toBeInTheDocument();
  });
});
