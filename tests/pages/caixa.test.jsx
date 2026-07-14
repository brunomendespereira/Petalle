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
    localDb.creditSales.clear(),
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

  it('cadastra um cliente novo direto no formulário de lançamento e já o seleciona', async () => {
    render(<Caixa />);

    await screen.findByText('Novo lançamento');

    fireEvent.click(screen.getByRole('button', { name: '+ Novo cliente' }));

    fireEvent.change(screen.getByLabelText('Nome do cliente'), {
      target: { value: 'Camila Souza' },
    });
    fireEvent.change(screen.getByLabelText('Telefone (opcional)'), {
      target: { value: '11999990000' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar cliente' }));

    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'Camila Souza' }).selected).toBe(true);
    });

    const clients = await localDb.clients.toArray();
    expect(clients).toHaveLength(1);
    expect(clients[0]).toMatchObject({ name: 'Camila Souza', phone: '(11) 99999-0000' });
  });

  it('exibe a data correta mesmo quando o lançamento já veio do servidor (ISO UTC)', async () => {
    // Formato real de entry.date depois do pull do sync — a regressão real
    // do bug relatado é essa data "voltar um dia" ao exibir.
    await localDb.cashEntries.put({
      id: 'entry-sync-1',
      userId: user.id,
      type: 'entrada',
      date: '2026-07-11T00:00:00.000Z',
      value: 45,
      paymentMethod: 'Pix',
      description: 'Manicure pós-sync',
      updatedAt: new Date().toISOString(),
    });

    render(<Caixa />);

    await screen.findByText('Manicure pós-sync');
    expect(screen.getByText(/11\/07\/2026/)).toBeInTheDocument();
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

  it('mantém o cliente inline selecionado depois do sync remapear o id (online)', async () => {
    // Online, o create do cliente é enviado na hora e o sync troca o id
    // temporário pelo id real do servidor — a seleção do formulário precisa
    // acompanhar (bug: caía para "Nenhum").
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url, options) => {
        if (url === '/api/clients' && options?.method === 'POST') {
          const body = JSON.parse(options.body);
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => ({ item: { id: 'real-client-1', name: body.name, phone: body.phone } }),
          });
        }
        return Promise.reject(new Error(`sem rede para ${url}`));
      })
    );

    render(<Caixa />);

    await screen.findByText('Novo lançamento');

    fireEvent.click(screen.getByRole('button', { name: '+ Novo cliente' }));
    fireEvent.change(screen.getByLabelText('Nome do cliente'), {
      target: { value: 'Camila Souza' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar cliente' }));

    await waitFor(async () => {
      expect(await localDb.clients.get('real-client-1')).toBeTruthy();
    });

    await waitFor(() => {
      const option = screen.getByRole('option', { name: 'Camila Souza' });
      expect(option.value).toBe('real-client-1');
      expect(option.selected).toBe(true);
    });
  });

  it('mostra a opção "Venda a prazo" no pagamento apenas para entradas', async () => {
    render(<Caixa />);

    await screen.findByText('Novo lançamento');

    const paymentSelect = screen.getByLabelText('Pagamento');
    expect(
      within(paymentSelect).getByRole('option', { name: 'Venda a prazo' })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '↓ Saída' }));

    expect(
      within(paymentSelect).queryByRole('option', { name: 'Venda a prazo' })
    ).not.toBeInTheDocument();
  });

  it('cria uma venda a prazo pendente pelo formulário, sem gerar lançamento no caixa', async () => {
    await localDb.clients.put({
      id: 'client-1',
      userId: user.id,
      name: 'Camila Souza',
      updatedAt: new Date().toISOString(),
    });
    await localDb.categories.put({
      id: 'cat-1',
      userId: user.id,
      name: 'Manicure',
      type: 'entrada',
      updatedAt: new Date().toISOString(),
    });

    render(<Caixa />);

    await screen.findByText('Novo lançamento');

    fireEvent.change(screen.getByLabelText('Pagamento'), {
      target: { value: 'venda-a-prazo' },
    });

    // No modo venda a prazo a data do caixa dá lugar ao vencimento.
    const dueDateField = await screen.findByLabelText('Vencimento');
    expect(screen.queryByLabelText('Data')).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Valor (R$)'), { target: { value: '80' } });
    fireEvent.change(dueDateField, { target: { value: '2026-08-01' } });
    fireEvent.change(screen.getByLabelText('Categoria'), { target: { value: 'cat-1' } });
    fireEvent.change(screen.getByLabelText('Cliente'), { target: { value: 'client-1' } });
    fireEvent.change(screen.getByLabelText('Descrição'), {
      target: { value: 'Pacote de unhas' },
    });
    fireEvent.click(screen.getByRole('button', { name: '+ Nova venda a prazo' }));

    await waitFor(async () => {
      expect(await localDb.creditSales.count()).toBe(1);
    });

    const [sale] = await localDb.creditSales.toArray();
    expect(sale).toMatchObject({
      userId: user.id,
      clientId: 'client-1',
      categoryId: 'cat-1',
      description: 'Pacote de unhas',
      value: 80,
      dueDate: '2026-08-01',
      status: 'pendente',
    });
    expect(await localDb.cashEntries.count()).toBe(0);
  });

  it('não cria a venda a prazo sem cliente e descrição', async () => {
    render(<Caixa />);

    await screen.findByText('Novo lançamento');

    fireEvent.change(screen.getByLabelText('Pagamento'), {
      target: { value: 'venda-a-prazo' },
    });
    fireEvent.change(screen.getByLabelText('Valor (R$)'), { target: { value: '80' } });
    fireEvent.change(await screen.findByLabelText('Vencimento'), {
      target: { value: '2026-08-01' },
    });
    fireEvent.click(screen.getByRole('button', { name: '+ Nova venda a prazo' }));

    await waitFor(async () => {
      expect(await localDb.creditSales.count()).toBe(0);
      expect(await localDb.cashEntries.count()).toBe(0);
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
      creditSaleId: 'sale-1',
      updatedAt: new Date().toISOString(),
    });
    await localDb.creditSales.put({
      id: 'sale-1',
      userId: user.id,
      clientId: 'client-1',
      description: 'Design de sobrancelha',
      value: 65,
      paidValue: 65,
      status: 'paga',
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
