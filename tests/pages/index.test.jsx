import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';

const replace = vi.fn();
vi.mock('next/router', () => ({ useRouter: () => ({ replace, pathname: '/' }) }));

const hasSession = vi.fn();
vi.mock('@/lib/session', () => ({ hasSession: (...a) => hasSession(...a) }));

const { default: Home } = await import('@/pages/index');

beforeEach(() => {
  replace.mockClear();
  hasSession.mockReset();
});

describe('Landing', () => {
  it('mostra a landing para visitante sem sessão', () => {
    hasSession.mockReturnValue(false);

    render(<Home />);

    expect(screen.getByText('Controle o caixa do seu espaço de estética')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Criar conta' })).toHaveAttribute('href', '/cadastro');
    expect(replace).not.toHaveBeenCalled();
  });

  it('redireciona para /caixa quando já existe sessão', async () => {
    hasSession.mockReturnValue(true);

    render(<Home />);

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/caixa'));
  });
});
