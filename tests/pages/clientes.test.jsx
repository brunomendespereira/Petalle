import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import localDb from '@/lib/offline/localDb';

vi.mock('next/router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), pathname: '/clientes' }),
}));

const user = { id: 'user-1', businessName: 'Juliana Estética' };
vi.mock('@/lib/session', () => ({
  hasSession: () => true,
  getSessionUser: () => user,
  clearSession: vi.fn(),
}));

const { default: Clientes } = await import('@/pages/clientes');

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline em teste')));
});

afterEach(async () => {
  vi.unstubAllGlobals();
  await Promise.all([
    localDb.clients.clear(),
    localDb.creditSales.clear(),
    localDb.cashEntries.clear(),
    localDb.mutationQueue.clear(),
  ]);
});

describe('Clientes', () => {
  it('cadastra um novo cliente', async () => {
    render(<Clientes />);

    await screen.findByText('Novo cliente');

    fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Camila Souza' } });
    fireEvent.click(screen.getByRole('button', { name: '+ Novo cliente' }));

    await screen.findByText('Camila Souza');
    expect(screen.getByText('Em dia')).toBeInTheDocument();
  });

  it('mascara o telefone digitado no cadastro (DDD + número)', async () => {
    render(<Clientes />);

    await screen.findByText('Novo cliente');

    fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Camila Souza' } });
    fireEvent.change(screen.getByLabelText('Telefone (opcional)'), {
      target: { value: '11999990000' },
    });
    expect(screen.getByLabelText('Telefone (opcional)')).toHaveValue('(11) 99999-0000');

    fireEvent.click(screen.getByRole('button', { name: '+ Novo cliente' }));

    await screen.findByText('Camila Souza');
    expect(screen.getByText('(11) 99999-0000')).toBeInTheDocument();
  });

  it('mostra o saldo devedor calculado a partir das vendas a prazo pendentes', async () => {
    await localDb.clients.put({
      id: 'client-1',
      userId: user.id,
      name: 'Fernanda Lima',
      updatedAt: new Date().toISOString(),
    });
    await localDb.creditSales.put({
      id: 'sale-1',
      userId: user.id,
      clientId: 'client-1',
      status: 'pendente',
      value: 65,
      updatedAt: new Date().toISOString(),
    });

    render(<Clientes />);

    await screen.findByText('Fernanda Lima');
    expect(await screen.findByText('Deve R$ 65,00')).toBeInTheDocument();
  });

  it('bloqueia exclusão de cliente com venda a prazo vinculada', async () => {
    await localDb.clients.put({
      id: 'client-2',
      userId: user.id,
      name: 'Ana Paula',
      updatedAt: new Date().toISOString(),
    });
    await localDb.creditSales.put({
      id: 'sale-2',
      userId: user.id,
      clientId: 'client-2',
      status: 'paga',
      value: 40,
      updatedAt: new Date().toISOString(),
    });

    render(<Clientes />);

    await screen.findByText('Ana Paula');
    fireEvent.click(screen.getByRole('button', { name: 'Excluir Ana Paula' }));

    await screen.findByText(/Não é possível excluir/);
    expect(await localDb.clients.get('client-2')).toBeTruthy();
  });

  it('exclui um cliente sem vínculos', async () => {
    await localDb.clients.put({
      id: 'client-3',
      userId: user.id,
      name: 'Bia Nunes',
      updatedAt: new Date().toISOString(),
    });

    render(<Clientes />);

    await screen.findByText('Bia Nunes');
    fireEvent.click(screen.getByRole('button', { name: 'Excluir Bia Nunes' }));

    await waitFor(() => {
      expect(screen.queryByText('Bia Nunes')).not.toBeInTheDocument();
    });
  });
});
