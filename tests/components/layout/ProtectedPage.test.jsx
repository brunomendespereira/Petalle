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

    render(<ProtectedPage>conteúdo protegido</ProtectedPage>);

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/login'));
    expect(screen.queryByText('conteúdo protegido')).not.toBeInTheDocument();
  });

  it('renderiza o conteúdo dentro do AppShell quando há sessão', async () => {
    hasSession.mockReturnValue(true);
    getSessionUser.mockReturnValue({ id: 'u1', businessName: 'Juliana Estética' });

    render(<ProtectedPage>conteúdo protegido</ProtectedPage>);

    expect(await screen.findByText('conteúdo protegido')).toBeInTheDocument();
    expect(screen.getByText('Juliana Estética')).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });
});
