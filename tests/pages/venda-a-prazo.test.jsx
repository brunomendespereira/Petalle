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
  // A criação de venda a prazo agora acontece pelo formulário do Caixa
  // (ver tests/pages/caixa.test.jsx); esta página é só gestão.
  it('não exibe mais o formulário de criação de venda a prazo', async () => {
    render(<VendaAPrazo />);

    await screen.findByText('Vendas a prazo');

    expect(screen.queryByText('Nova venda a prazo')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: '+ Nova venda a prazo' })
    ).not.toBeInTheDocument();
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
