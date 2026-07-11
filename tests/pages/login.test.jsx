import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

const push = vi.fn();
vi.mock('next/router', () => ({ useRouter: () => ({ push, pathname: '/login' }) }));

const saveSession = vi.fn();
vi.mock('@/lib/session', () => ({ saveSession: (...a) => saveSession(...a) }));

const triggerSync = vi.fn();
vi.mock('@/lib/offline/sync', () => ({ triggerSync: (...a) => triggerSync(...a) }));

const { default: Login } = await import('@/pages/login');

beforeEach(() => {
  push.mockClear();
  saveSession.mockClear();
  triggerSync.mockClear();
  vi.stubGlobal('fetch', vi.fn());
});

describe('Login', () => {
  it('salva a sessão e redireciona para /caixa em caso de sucesso', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ user: { id: 'u1', businessName: 'Studio' } }),
    });

    render(<Login />);

    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'a@a.com' } });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'senha123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    await waitFor(() => expect(push).toHaveBeenCalledWith('/bem-vindo'));
    expect(saveSession).toHaveBeenCalledWith({ id: 'u1', businessName: 'Studio' });
    expect(triggerSync).toHaveBeenCalled();
  });

  it('mostra a mensagem de erro retornada pela API sem redirecionar', async () => {
    fetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: 'E-mail ou senha inválidos' }),
    });

    render(<Login />);

    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'a@a.com' } });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'errada' } });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByText('E-mail ou senha inválidos')).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
    expect(saveSession).not.toHaveBeenCalled();
  });

  it('mostra mensagem de falha de rede sem travar o formulário', async () => {
    fetch.mockRejectedValueOnce(new Error('network error'));

    render(<Login />);

    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'a@a.com' } });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'senha123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(
      await screen.findByText('Sem conexão. Verifique sua internet e tente novamente.')
    ).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
    expect(saveSession).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Entrar' })).not.toBeDisabled();
  });

  it('não confunde uma resposta de erro do servidor sem corpo JSON com falha de rede', async () => {
    fetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: async () => {
        throw new SyntaxError('Unexpected token I in JSON at position 0');
      },
    });

    render(<Login />);

    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'a@a.com' } });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'senha123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByText('Não foi possível entrar. Tente novamente.')).toBeInTheDocument();
    expect(
      screen.queryByText('Sem conexão. Verifique sua internet e tente novamente.')
    ).not.toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });
});
