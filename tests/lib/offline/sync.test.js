import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import localDb from '@/lib/offline/localDb';

const hasSession = vi.fn(() => true);
vi.mock('@/lib/session', () => ({
  hasSession: (...args) => hasSession(...args),
}));

const { flushQueue, pullChanges, pendingMutationsCount, triggerSync } = await import(
  '@/lib/offline/sync'
);

function jsonResponse(body, ok = true, status = ok ? 200 : 500) {
  return { ok, status, json: async () => body };
}

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn());
  hasSession.mockReturnValue(true);
});

afterEach(async () => {
  vi.unstubAllGlobals();
  await Promise.all([
    localDb.clients.clear(),
    localDb.creditSales.clear(),
    localDb.cashEntries.clear(),
    localDb.categories.clear(),
    localDb.mutationQueue.clear(),
    localDb.syncMeta.clear(),
  ]);
});

describe('flushQueue', () => {
  it('envia uma mutação de criação e remapeia o id temporário para o id real', async () => {
    const tempId = 'temp-client-1';
    await localDb.clients.put({ id: tempId, name: 'Camila Souza' });
    await localDb.mutationQueue.add({
      entity: 'clients',
      op: 'create',
      recordId: tempId,
      payload: { id: tempId, name: 'Camila Souza' },
      createdAt: 1,
      status: 'pending',
    });

    fetch.mockResolvedValueOnce(jsonResponse({ item: { id: 'real-client-1', name: 'Camila Souza' } }));

    await flushQueue();

    expect(fetch).toHaveBeenCalledWith(
      '/api/clients',
      expect.objectContaining({ method: 'POST' })
    );
    expect(await localDb.clients.get(tempId)).toBeUndefined();
    expect(await localDb.clients.get('real-client-1')).toMatchObject({ name: 'Camila Souza' });
    expect(await pendingMutationsCount()).toBe(0);
  });

  it('anuncia o remapeamento via evento petalle:id-remapped no window', async () => {
    const tempId = 'temp-client-9';
    await localDb.clients.put({ id: tempId, name: 'Ana' });
    await localDb.mutationQueue.add({
      entity: 'clients',
      op: 'create',
      recordId: tempId,
      payload: { id: tempId, name: 'Ana' },
      createdAt: 1,
      status: 'pending',
    });

    fetch.mockResolvedValueOnce(jsonResponse({ item: { id: 'real-client-9', name: 'Ana' } }));

    const events = [];
    const listener = (event) => events.push(event.detail);
    window.addEventListener('petalle:id-remapped', listener);
    try {
      await flushQueue();
    } finally {
      window.removeEventListener('petalle:id-remapped', listener);
    }

    expect(events).toContainEqual({ entity: 'clients', tempId, realId: 'real-client-9' });
  });

  it('propaga o id remapeado para uma mutação dependente ainda na fila', async () => {
    const tempClientId = 'temp-client-2';
    const tempSaleId = 'temp-sale-1';

    await localDb.clients.put({ id: tempClientId, name: 'Fernanda Lima' });
    await localDb.creditSales.put({
      id: tempSaleId,
      clientId: tempClientId,
      description: 'Design de sobrancelha',
      value: 65,
    });

    await localDb.mutationQueue.add({
      entity: 'clients',
      op: 'create',
      recordId: tempClientId,
      payload: { id: tempClientId, name: 'Fernanda Lima' },
      createdAt: 1,
      status: 'pending',
    });
    await localDb.mutationQueue.add({
      entity: 'creditSales',
      op: 'create',
      recordId: tempSaleId,
      payload: { id: tempSaleId, clientId: tempClientId, description: 'Design de sobrancelha', value: 65 },
      createdAt: 2,
      status: 'pending',
    });

    fetch
      .mockResolvedValueOnce(jsonResponse({ item: { id: 'real-client-2', name: 'Fernanda Lima' } }))
      .mockResolvedValueOnce(jsonResponse({ item: { id: 'real-sale-1', clientId: 'real-client-2' } }));

    await flushQueue();

    const [, secondCallArgs] = fetch.mock.calls[1];
    const sentBody = JSON.parse(secondCallArgs.body);
    expect(sentBody.clientId).toBe('real-client-2');

    const localSale = await localDb.creditSales.get('real-sale-1');
    expect(localSale.clientId).toBe('real-client-2');
  });

  it('remapeia também o categoryId de uma venda a prazo criada offline com uma categoria também criada offline', async () => {
    const tempCategoryId = 'temp-cat-1';
    const tempSaleId = 'temp-sale-2';

    await localDb.categories.put({ id: tempCategoryId, name: 'Manicure', type: 'entrada' });
    await localDb.creditSales.put({
      id: tempSaleId,
      clientId: 'client-1',
      categoryId: tempCategoryId,
      description: 'Manicure',
      value: 45,
    });

    await localDb.mutationQueue.add({
      entity: 'categories',
      op: 'create',
      recordId: tempCategoryId,
      payload: { id: tempCategoryId, name: 'Manicure', type: 'entrada' },
      createdAt: 1,
      status: 'pending',
    });
    await localDb.mutationQueue.add({
      entity: 'creditSales',
      op: 'create',
      recordId: tempSaleId,
      payload: {
        id: tempSaleId,
        clientId: 'client-1',
        categoryId: tempCategoryId,
        description: 'Manicure',
        value: 45,
      },
      createdAt: 2,
      status: 'pending',
    });

    fetch
      .mockResolvedValueOnce(jsonResponse({ item: { id: 'real-cat-1', name: 'Manicure', type: 'entrada' } }))
      .mockResolvedValueOnce(jsonResponse({ item: { id: 'real-sale-2', categoryId: 'real-cat-1' } }));

    await flushQueue();

    const [, secondCallArgs] = fetch.mock.calls[1];
    const sentBody = JSON.parse(secondCallArgs.body);
    expect(sentBody.categoryId).toBe('real-cat-1');

    const localSale = await localDb.creditSales.get('real-sale-2');
    expect(localSale.categoryId).toBe('real-cat-1');
  });

  it('mantém a mutação na fila em caso de 401 (sessão expirada), em vez de descartar', async () => {
    await localDb.mutationQueue.add({
      entity: 'clients',
      op: 'create',
      recordId: 'temp-x',
      payload: { id: 'temp-x', name: 'Ana' },
      createdAt: 1,
      status: 'pending',
    });

    fetch.mockResolvedValueOnce(jsonResponse({ error: 'Não autenticado' }, false, 401));

    await flushQueue();

    expect(await pendingMutationsCount()).toBe(1);
  });

  it('para de processar e mantém os itens na fila quando o servidor falha (5xx) — pode ser transitório', async () => {
    await localDb.mutationQueue.add({
      entity: 'clients',
      op: 'create',
      recordId: 'temp-x',
      payload: { id: 'temp-x', name: 'Ana' },
      createdAt: 1,
      status: 'pending',
    });
    await localDb.mutationQueue.add({
      entity: 'clients',
      op: 'create',
      recordId: 'temp-y',
      payload: { id: 'temp-y', name: 'Bia' },
      createdAt: 2,
      status: 'pending',
    });

    fetch.mockResolvedValueOnce(jsonResponse({}, false, 500));

    await flushQueue();

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(await pendingMutationsCount()).toBe(2);
  });

  it('descarta uma mutação rejeitada em definitivo (4xx) em vez de travar a fila para sempre', async () => {
    await localDb.clients.put({ id: 'temp-y', name: 'Bia' });
    await localDb.mutationQueue.add({
      entity: 'clients',
      op: 'create',
      recordId: 'temp-x',
      payload: { id: 'temp-x', name: 'Ana' },
      createdAt: 1,
      status: 'pending',
    });
    await localDb.mutationQueue.add({
      entity: 'clients',
      op: 'create',
      recordId: 'temp-y',
      payload: { id: 'temp-y', name: 'Bia' },
      createdAt: 2,
      status: 'pending',
    });

    fetch
      .mockResolvedValueOnce(jsonResponse({ error: 'Nome inválido' }, false, 400))
      .mockResolvedValueOnce(jsonResponse({ item: { id: 'real-y', name: 'Bia' } }));

    await flushQueue();

    expect(fetch).toHaveBeenCalledTimes(2);
    expect(await pendingMutationsCount()).toBe(0);
    expect(await localDb.clients.get('real-y')).toMatchObject({ name: 'Bia' });
  });

  it('restaura localmente um registro cuja exclusão foi rejeitada em definitivo (409) pelo servidor', async () => {
    // O guard local (ex.: pages/caixa.js) pode deixar passar uma exclusão
    // que o servidor rejeita — cenário multi-dispositivo em que o vínculo
    // ainda não chegou via pullChanges. deleteRecord já apagou o registro
    // do Dexie antes de enfileirar; o payload guarda o registro original
    // para que ele possa ser restaurado se a exclusão não vingar.
    const entry = {
      id: 'entry-1',
      userId: 'user-1',
      type: 'entrada',
      value: 65,
      description: 'Design de sobrancelha',
    };
    await localDb.mutationQueue.add({
      entity: 'cashEntries',
      op: 'delete',
      recordId: 'entry-1',
      payload: entry,
      createdAt: 1,
      status: 'pending',
    });

    fetch.mockResolvedValueOnce(
      jsonResponse({ error: 'Não é possível excluir...' }, false, 409)
    );

    await flushQueue();

    expect(await pendingMutationsCount()).toBe(0);
    expect(await localDb.cashEntries.get('entry-1')).toMatchObject(entry);
  });
});

describe('flushQueue — pagamento de venda a prazo', () => {
  it('envia a mutação "pay" com amount e remapeia o id temporário do cashEntry criado offline', async () => {
    const tempCashEntryId = 'temp-cash-1';

    await localDb.creditSales.put({
      id: 'sale-1',
      clientId: 'client-1',
      value: 65,
      paidValue: 40,
      status: 'pendente',
    });
    await localDb.cashEntries.put({
      id: tempCashEntryId,
      type: 'entrada',
      value: 40,
      creditSaleId: 'sale-1',
    });

    await localDb.mutationQueue.add({
      entity: 'creditSales',
      op: 'pay',
      recordId: 'sale-1',
      payload: {
        cashEntry: { id: tempCashEntryId, type: 'entrada', value: 40, creditSaleId: 'sale-1' },
        paymentMethod: 'Pix',
        paidAt: '2026-07-10',
        amount: 40,
      },
      createdAt: 1,
      status: 'pending',
    });

    fetch.mockResolvedValueOnce(
      jsonResponse({
        creditSale: { id: 'sale-1', status: 'pendente', value: 65, paidValue: 40 },
        cashEntry: { id: 'real-cash-1', type: 'entrada', value: 40, creditSaleId: 'sale-1' },
      })
    );

    await flushQueue();

    expect(fetch).toHaveBeenCalledWith(
      '/api/credit-sales/sale-1/pay',
      expect.objectContaining({ method: 'POST' })
    );
    const [, callArgs] = fetch.mock.calls[0];
    expect(JSON.parse(callArgs.body)).toMatchObject({ paymentMethod: 'Pix', amount: 40 });

    expect(await localDb.cashEntries.get(tempCashEntryId)).toBeUndefined();
    expect(await localDb.cashEntries.get('real-cash-1')).toMatchObject({ value: 40 });

    const localSale = await localDb.creditSales.get('sale-1');
    expect(localSale.paidValue).toBe(40);
    expect(await pendingMutationsCount()).toBe(0);
  });

  it('usa o valor do cashEntry como amount em mutações antigas (enfileiradas sem amount)', async () => {
    await localDb.creditSales.put({ id: 'sale-1', value: 65, status: 'paga', paidValue: 65 });

    await localDb.mutationQueue.add({
      entity: 'creditSales',
      op: 'pay',
      recordId: 'sale-1',
      payload: {
        cashEntry: { id: 'temp-cash-1', type: 'entrada', value: 65 },
        paymentMethod: 'Pix',
        paidAt: '2026-07-10',
      },
      createdAt: 1,
      status: 'pending',
    });

    fetch.mockResolvedValueOnce(
      jsonResponse({
        creditSale: { id: 'sale-1', status: 'paga', value: 65, paidValue: 65 },
        cashEntry: { id: 'real-cash-1', type: 'entrada', value: 65 },
      })
    );

    await flushQueue();

    const [, callArgs] = fetch.mock.calls[0];
    expect(JSON.parse(callArgs.body)).toMatchObject({ amount: 65 });
  });

  it('desfaz o recebimento otimista quando o servidor rejeita o pagamento em definitivo (400)', async () => {
    // Cenário: outro dispositivo quitou a venda primeiro; o amount local
    // agora excede o restante e o servidor responde 400. Sem rollback, o
    // cashEntry otimista e o paidValue inflado ficariam para sempre — o
    // updatedAt da venda não mudou no servidor, então nenhum pull corrige.
    await localDb.creditSales.put({
      id: 'sale-1',
      clientId: 'client-1',
      value: 65,
      paidValue: 65,
      status: 'paga',
      paidAt: '2026-07-10',
    });
    await localDb.cashEntries.put({
      id: 'temp-cash-2',
      type: 'entrada',
      value: 65,
      creditSaleId: 'sale-1',
    });

    await localDb.mutationQueue.add({
      entity: 'creditSales',
      op: 'pay',
      recordId: 'sale-1',
      payload: {
        cashEntry: { id: 'temp-cash-2', type: 'entrada', value: 65, creditSaleId: 'sale-1' },
        paymentMethod: 'Pix',
        paidAt: '2026-07-10',
        amount: 65,
      },
      createdAt: 1,
      status: 'pending',
    });

    fetch.mockResolvedValueOnce(
      jsonResponse({ error: 'Valor de recebimento inválido' }, false, 400)
    );

    await flushQueue();

    expect(await pendingMutationsCount()).toBe(0);
    expect(await localDb.cashEntries.get('temp-cash-2')).toBeUndefined();

    const sale = await localDb.creditSales.get('sale-1');
    expect(sale.paidValue).toBe(0);
    expect(sale.status).toBe('pendente');
    expect(sale.paidAt).toBeUndefined();
  });

  it('remapeia o creditSaleId dos lançamentos quando a venda criada offline ganha id real', async () => {
    const tempSaleId = 'temp-sale-3';

    await localDb.creditSales.put({
      id: tempSaleId,
      clientId: 'client-1',
      description: 'Pacote unhas',
      value: 100,
      paidValue: 30,
      status: 'pendente',
    });
    await localDb.cashEntries.put({
      id: 'cash-parcial-1',
      type: 'entrada',
      value: 30,
      creditSaleId: tempSaleId,
    });

    await localDb.mutationQueue.add({
      entity: 'creditSales',
      op: 'create',
      recordId: tempSaleId,
      payload: { id: tempSaleId, clientId: 'client-1', description: 'Pacote unhas', value: 100 },
      createdAt: 1,
      status: 'pending',
    });

    fetch.mockResolvedValueOnce(
      jsonResponse({ item: { id: 'real-sale-3', clientId: 'client-1', value: 100 } })
    );

    await flushQueue();

    const entry = await localDb.cashEntries.get('cash-parcial-1');
    expect(entry.creditSaleId).toBe('real-sale-3');
  });
});

describe('pullChanges', () => {
  it('mescla registros do servidor no Dexie, ignorando ids com mutação pendente', async () => {
    await localDb.mutationQueue.add({
      entity: 'clients',
      op: 'update',
      recordId: 'client-pendente',
      payload: { id: 'client-pendente', name: 'Versão local (não sincronizada)' },
      createdAt: 1,
      status: 'pending',
    });
    await localDb.clients.put({ id: 'client-pendente', name: 'Versão local (não sincronizada)' });

    fetch.mockImplementation((url) => {
      if (url.startsWith('/api/clients')) {
        return Promise.resolve(
          jsonResponse({
            items: [
              { id: 'client-pendente', name: 'Versão do servidor (desatualizada)' },
              { id: 'client-novo', name: 'Cliente vindo de outro dispositivo' },
            ],
          })
        );
      }
      return Promise.resolve(jsonResponse({ items: [] }));
    });

    await pullChanges();

    const pendente = await localDb.clients.get('client-pendente');
    expect(pendente.name).toBe('Versão local (não sincronizada)');

    const novo = await localDb.clients.get('client-novo');
    expect(novo.name).toBe('Cliente vindo de outro dispositivo');
  });
});

describe('triggerSync', () => {
  it('não faz nada quando não há sessão', () => {
    hasSession.mockReturnValue(false);

    triggerSync();

    expect(fetch).not.toHaveBeenCalled();
  });

  it('dispara flushQueue e pullChanges imediatamente quando há sessão', async () => {
    fetch.mockResolvedValue(jsonResponse({ items: [] }));

    triggerSync();
    // flushQueue/pullChanges são fire-and-forget dentro de triggerSync;
    // dá um instante pro microtask rodar antes de checar.
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(fetch).toHaveBeenCalled();
  });
});
