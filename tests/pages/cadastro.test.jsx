import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

const push = vi.fn();
vi.mock('next/router', () => ({ useRouter: () => ({ push, pathname: '/cadastro' }) }));

const saveSession = vi.fn();
vi.mock('@/lib/session', () => ({ saveSession: (...a) => saveSession(...a) }));

const triggerSync = vi.fn();
vi.mock('@/lib/offline/sync', () => ({ triggerSync: (...a) => triggerSync(...a) }));

const { default: Cadastro } = await import('@/pages/cadastro');

beforeEach(() => {
  push.mockClear();
  saveSession.mockClear();
  triggerSync.mockClear();
  vi.stubGlobal('fetch', vi.fn());
});

describe('Cadastro', () => {
  it('salva a sessão e redireciona para /bem-vindo em caso de sucesso', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ user: { id: 'u1', businessName: 'Juliana Estética' } }),
    });

    render(<Cadastro />);

    fireEvent.change(screen.getByLabelText('Nome do negócio'), {
      target: { value: 'Juliana Estética' },
    });
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'j@a.com' } });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'senha1234' } });
    fireEvent.click(screen.getByRole('button', { name: 'Criar minha conta grátis' }));

    await waitFor(() => expect(push).toHaveBeenCalledWith('/bem-vindo'));
    expect(saveSession).toHaveBeenCalledWith({ id: 'u1', businessName: 'Juliana Estética' });
    expect(triggerSync).toHaveBeenCalled();
  });

  it('mostra erro de e-mail duplicado sem redirecionar', async () => {
    fetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: 'Já existe uma conta com esse e-mail' }),
    });

    render(<Cadastro />);

    fireEvent.change(screen.getByLabelText('Nome do negócio'), { target: { value: 'X' } });
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'j@a.com' } });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'senha1234' } });
    fireEvent.click(screen.getByRole('button', { name: 'Criar minha conta grátis' }));

    expect(await screen.findByText('Já existe uma conta com esse e-mail')).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it('mostra mensagem de falha de rede sem travar o formulário', async () => {
    fetch.mockRejectedValueOnce(new Error('network error'));

    render(<Cadastro />);

    fireEvent.change(screen.getByLabelText('Nome do negócio'), { target: { value: 'X' } });
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'j@a.com' } });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'senha1234' } });
    fireEvent.click(screen.getByRole('button', { name: 'Criar minha conta grátis' }));

    expect(
      await screen.findByText('Sem conexão. Verifique sua internet e tente novamente.')
    ).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Criar minha conta grátis' })).not.toBeDisabled();
  });
});
