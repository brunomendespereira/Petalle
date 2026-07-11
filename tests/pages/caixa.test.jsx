import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import localDb from '@/lib/offline/localDb';

vi.mock('next/router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), pathname: '/caixa' }),
}));

const user = { id: 'user-1', businessName: 'Juliana Estética' };
vi.mock('@/lib/session', () => ({
  hasSession: () => true,
  getSessionUser: () => user,
  clearSession: vi.fn(),
}));

const { default: Caixa } = await import('@/pages/caixa');

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline em teste')));
});

afterEach(async () => {
  vi.unstubAllGlobals();
  await Promise.all([
    localDb.categories.clear(),
    localDb.clients.clear(),
    localDb.cashEntries.clear(),
    localDb.mutationQueue.clear(),
  ]);
});

describe('Caixa', () => {
  it('lança uma entrada pelo formulário e reflete nos cards e na lista', async () => {
    await localDb.categories.put({
      id: 'cat-1',
      userId: user.id,
      name: 'Manicure',
      type: 'entrada',
      updatedAt: new Date().toISOString(),
    });

    render(<Caixa />);

    await screen.findByText('Novo lançamento');

    fireEvent.change(screen.getByLabelText('Valor (R$)'), { target: { value: '45' } });
    fireEvent.click(screen.getByRole('button', { name: '+ Adicionar lançamento' }));

    await waitFor(() => {
      const entradasCard = screen.getByText('Entradas do mês').closest('div');
      expect(within(entradasCard).getByText('R$ 45,00')).toBeInTheDocument();
    });
  });

  it('exclui um lançamento existente da lista', async () => {
    await localDb.cashEntries.put({
      id: 'entry-1',
      userId: user.id,
      type: 'entrada',
      date: new Date().toISOString().slice(0, 10),
      value: 30,
      paymentMethod: 'Pix',
      description: 'Sobrancelha',
      updatedAt: new Date().toISOString(),
    });

    render(<Caixa />);

    await screen.findByText('Sobrancelha');

    fireEvent.click(screen.getByRole('button', { name: 'Excluir lançamento' }));

    await waitFor(() => {
      expect(screen.queryByText('Sobrancelha')).not.toBeInTheDocument();
    });
  });

  it('bloqueia a exclusão de um lançamento gerado pelo pagamento de uma venda a prazo', async () => {
    await localDb.cashEntries.put({
      id: 'entry-pago-1',
      userId: user.id,
      type: 'entrada',
      date: new Date().toISOString().slice(0, 10),
      value: 65,
      paymentMethod: 'Pix',
      description: 'Design de sobrancelha',
      updatedAt: new Date().toISOString(),
    });
    await localDb.creditSales.put({
      id: 'sale-1',
      userId: user.id,
      clientId: 'client-1',
      description: 'Design de sobrancelha',
      value: 65,
      status: 'paga',
      cashEntryId: 'entry-pago-1',
      updatedAt: new Date().toISOString(),
    });

    render(<Caixa />);

    await screen.findByText('Design de sobrancelha');

    fireEvent.click(screen.getByRole('button', { name: 'Excluir lançamento' }));

    await screen.findByText(
      'Não é possível excluir um lançamento gerado pelo pagamento de uma venda a prazo.'
    );
    expect(screen.getByText('Design de sobrancelha')).toBeInTheDocument();
    expect(await localDb.cashEntries.get('entry-pago-1')).toBeTruthy();
  });
});
