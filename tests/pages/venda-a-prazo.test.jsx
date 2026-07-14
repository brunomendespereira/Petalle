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

  it('exibe o vencimento correto mesmo quando a venda já veio do servidor (ISO UTC)', async () => {
    await localDb.clients.put({
      id: 'client-utc-1',
      userId: user.id,
      name: 'Ana Paula',
      updatedAt: new Date().toISOString(),
    });
    await localDb.creditSales.put({
      id: 'sale-utc-1',
      userId: user.id,
      clientId: 'client-utc-1',
      description: 'Alongamento',
      value: 90,
      dueDate: '2026-08-01T00:00:00.000Z',
      status: 'pendente',
      updatedAt: new Date().toISOString(),
    });

    render(<VendaAPrazo />);

    await screen.findByText(/Alongamento/);
    expect(screen.getByText(/01\/08\/2026/)).toBeInTheDocument();
  });

  it('quita a venda pelo valor pré-preenchido e cria o lançamento no Caixa', async () => {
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
    fireEvent.click(screen.getByRole('button', { name: 'Registrar recebimento' }));

    // O campo de valor vem pré-preenchido com o restante da dívida.
    expect(screen.getByLabelText('Valor recebido (R$)').value).toBe('65,00');

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar recebimento' }));

    await waitFor(async () => {
      expect(screen.getByText('Paga')).toBeInTheDocument();
    });

    const cashEntries = await localDb.cashEntries.toArray();
    expect(cashEntries).toHaveLength(1);
    expect(cashEntries[0]).toMatchObject({
      type: 'entrada',
      value: 65,
      clientId: 'client-2',
      creditSaleId: 'sale-1',
    });
  });

  it('recebe um valor parcial: venda vira "Parcial" mostrando quanto falta', async () => {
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
    fireEvent.click(screen.getByRole('button', { name: 'Registrar recebimento' }));

    fireEvent.change(screen.getByLabelText('Valor recebido (R$)'), { target: { value: '25' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar recebimento' }));

    await screen.findByText('Parcial');
    expect(screen.getByText(/falta R\$\s40,00/)).toBeInTheDocument();
    expect(screen.getByText(/Recebido R\$\s25,00/)).toBeInTheDocument();

    const cashEntries = await localDb.cashEntries.toArray();
    expect(cashEntries).toHaveLength(1);
    expect(cashEntries[0]).toMatchObject({ value: 25, creditSaleId: 'sale-1' });
  });

  it('quita a venda em dois recebimentos parciais', async () => {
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
    fireEvent.click(screen.getByRole('button', { name: 'Registrar recebimento' }));
    fireEvent.change(screen.getByLabelText('Valor recebido (R$)'), { target: { value: '40' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar recebimento' }));

    await screen.findByText('Parcial');

    fireEvent.click(screen.getByRole('button', { name: 'Registrar recebimento' }));
    // Restante pré-preenchido (65 - 40 = 25); confirma sem editar.
    expect(screen.getByLabelText('Valor recebido (R$)').value).toBe('25,00');
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar recebimento' }));

    await screen.findByText('Paga');

    const cashEntries = await localDb.cashEntries.toArray();
    expect(cashEntries).toHaveLength(2);
    expect(cashEntries.map((entry) => entry.value).sort((a, b) => a - b)).toEqual([25, 40]);
  });

  it('não envia um recebimento acima do restante', async () => {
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
    fireEvent.click(screen.getByRole('button', { name: 'Registrar recebimento' }));
    fireEvent.change(screen.getByLabelText('Valor recebido (R$)'), { target: { value: '100' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar recebimento' }));

    await screen.findByText(/não pode ser maior que o restante/);
    expect(await localDb.cashEntries.count()).toBe(0);
    expect(screen.getByText('Pendente')).toBeInTheDocument();
  });

  it('mostra erro para valor inválido e limpa a mensagem ao digitar de novo', async () => {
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
    fireEvent.click(screen.getByRole('button', { name: 'Registrar recebimento' }));

    fireEvent.change(screen.getByLabelText('Valor recebido (R$)'), { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar recebimento' }));

    await screen.findByText('Informe um valor válido');
    expect(await localDb.cashEntries.count()).toBe(0);

    fireEvent.change(screen.getByLabelText('Valor recebido (R$)'), { target: { value: '10' } });
    expect(screen.queryByText('Informe um valor válido')).not.toBeInTheDocument();
  });
});
