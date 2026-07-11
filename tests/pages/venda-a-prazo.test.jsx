import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import localDb from '@/lib/offline/localDb';

vi.mock('next/router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), pathname: '/venda-a-prazo' }),
}));

const user = { id: 'user-1', businessName: 'Juliana Estética' };
vi.mock('@/lib/session', () => ({
  hasSession: () => true,
  getSessionUser: () => user,
  clearSession: vi.fn(),
}));

const { default: VendaAPrazo } = await import('@/pages/venda-a-prazo');

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline em teste')));
});

afterEach(async () => {
  vi.unstubAllGlobals();
  await Promise.all([
    localDb.clients.clear(),
    localDb.categories.clear(),
    localDb.creditSales.clear(),
    localDb.cashEntries.clear(),
    localDb.mutationQueue.clear(),
  ]);
});

describe('Venda a prazo', () => {
  it('cadastra uma nova venda a prazo pendente para um cliente existente', async () => {
    await localDb.clients.put({
      id: 'client-1',
      userId: user.id,
      name: 'Camila Souza',
      updatedAt: new Date().toISOString(),
    });

    render(<VendaAPrazo />);

    await screen.findByRole('option', { name: 'Camila Souza' });

    fireEvent.change(screen.getByLabelText('Cliente'), { target: { value: 'client-1' } });
    fireEvent.change(screen.getByLabelText('Descrição'), {
      target: { value: 'Pacote unhas em gel' },
    });
    fireEvent.change(screen.getByLabelText('Valor (R$)'), { target: { value: '180' } });
    fireEvent.change(screen.getByLabelText('Vencimento'), { target: { value: '2026-07-20' } });
    fireEvent.click(screen.getByRole('button', { name: '+ Nova venda a prazo' }));

    await screen.findByText(/Pacote unhas em gel/);
    expect(screen.getByText('Pendente')).toBeInTheDocument();
  });

  it('cadastra uma venda com categoria e a categoria aparece na lista', async () => {
    await localDb.clients.put({
      id: 'client-3',
      userId: user.id,
      name: 'Fernanda Lima',
      updatedAt: new Date().toISOString(),
    });
    await localDb.categories.put({
      id: 'cat-1',
      userId: user.id,
      name: 'Design de Sobrancelha',
      type: 'entrada',
      updatedAt: new Date().toISOString(),
    });
    await localDb.categories.put({
      id: 'cat-2',
      userId: user.id,
      name: 'Aluguel',
      type: 'saida',
      updatedAt: new Date().toISOString(),
    });

    render(<VendaAPrazo />);

    await screen.findByRole('option', { name: 'Fernanda Lima' });
    expect(
      screen.queryByRole('option', { name: 'Aluguel' })
    ).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Cliente'), { target: { value: 'client-3' } });
    fireEvent.change(screen.getByLabelText('Categoria (opcional)'), {
      target: { value: 'cat-1' },
    });
    fireEvent.change(screen.getByLabelText('Descrição'), {
      target: { value: 'Design de sobrancelha' },
    });
    fireEvent.change(screen.getByLabelText('Valor (R$)'), { target: { value: '65' } });
    fireEvent.change(screen.getByLabelText('Vencimento'), { target: { value: '2026-07-20' } });
    fireEvent.click(screen.getByRole('button', { name: '+ Nova venda a prazo' }));

    await screen.findByText(/Design de Sobrancelha/);
  });

  it('marca uma venda como paga e cria o lançamento correspondente no Caixa', async () => {
    await localDb.clients.put({
      id: 'client-2',
      userId: user.id,
      name: 'Fernanda Lima',
      updatedAt: new Date().toISOString(),
    });
    await localDb.creditSales.put({
      id: 'sale-1',
      userId: user.id,
      clientId: 'client-2',
      description: 'Design de sobrancelha',
      value: 65,
      dueDate: '2026-07-12',
      status: 'pendente',
      updatedAt: new Date().toISOString(),
    });

    render(<VendaAPrazo />);

    await screen.findByText(/Design de sobrancelha/);
    fireEvent.click(screen.getByRole('button', { name: 'Marcar como paga' }));

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar pagamento' }));

    await waitFor(async () => {
      expect(screen.getByText('Paga')).toBeInTheDocument();
    });

    const cashEntries = await localDb.cashEntries.toArray();
    expect(cashEntries).toHaveLength(1);
    expect(cashEntries[0]).toMatchObject({ type: 'entrada', value: 65, clientId: 'client-2' });
  });
});
