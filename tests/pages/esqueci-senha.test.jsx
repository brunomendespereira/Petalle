import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

vi.mock('next/router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), pathname: '/esqueci-senha' }),
}));

const { default: EsqueciSenha } = await import('@/pages/esqueci-senha');

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn());
});

describe('EsqueciSenha', () => {
  it('mostra a mensagem genérica de envio em caso de sucesso', async () => {
    fetch.mockResolvedValueOnce({ ok: true, json: async () => ({}) });

    render(<EsqueciSenha />);

    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'a@a.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar link de recuperação' }));

    expect(
      await screen.findByText(/Se esse e-mail existir, enviamos instruções de recuperação/)
    ).toBeInTheDocument();
  });

  it('mostra mensagem de falha de rede em vez da mensagem de sucesso', async () => {
    fetch.mockRejectedValueOnce(new Error('network error'));

    render(<EsqueciSenha />);

    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'a@a.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar link de recuperação' }));

    expect(
      await screen.findByText('Sem conexão. Verifique sua internet e tente novamente.')
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Se esse e-mail existir, enviamos instruções de recuperação/)
    ).not.toBeInTheDocument();
  });
});
