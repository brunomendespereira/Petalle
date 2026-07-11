import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

vi.mock('next/router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), pathname: '/perfil' }),
}));

const sessionUser = { id: 'user-1', businessName: 'Juliana Estética', email: 'juliana@example.com' };
const saveSession = vi.fn();
vi.mock('@/lib/session', () => ({
  hasSession: () => true,
  getSessionUser: () => sessionUser,
  saveSession: (...args) => saveSession(...args),
  clearSession: vi.fn(),
}));

const { default: Perfil } = await import('@/pages/perfil');

beforeEach(() => {
  saveSession.mockClear();
  vi.stubGlobal('fetch', vi.fn());
});

describe('Perfil', () => {
  it('salva as alterações e atualiza a sessão local', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        user: { id: 'user-1', businessName: 'Studio da Juliana', email: 'juliana@example.com' },
      }),
    });

    render(<Perfil />);

    const nameInput = screen.getByLabelText('Nome do negócio');
    fireEvent.change(nameInput, { target: { value: 'Studio da Juliana' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));

    await screen.findByText('Alterações salvas.');
    expect(saveSession).toHaveBeenCalledWith({
      id: 'user-1',
      businessName: 'Studio da Juliana',
      email: 'juliana@example.com',
    });
  });

  it('mostra erro quando o e-mail já está em uso', async () => {
    fetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: 'Já existe uma conta com esse e-mail' }),
    });

    render(<Perfil />);

    fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));

    await waitFor(() => {
      expect(screen.getByText('Já existe uma conta com esse e-mail')).toBeInTheDocument();
    });
  });
});
