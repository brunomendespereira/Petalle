import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import localDb from '@/lib/offline/localDb';

const flushQueue = vi.fn().mockResolvedValue();
vi.mock('@/lib/offline/sync', () => ({
  flushQueue: (...args) => flushQueue(...args),
}));

const { createRecord, updateRecord, deleteRecord, payCreditSale } = await import(
  '@/lib/offline/mutations'
);

function setOnline(value) {
  Object.defineProperty(navigator, 'onLine', { value, configurable: true });
}

beforeEach(() => {
  setOnline(true);
});

afterEach(async () => {
  flushQueue.mockClear();
  await localDb.clients.clear();
  await localDb.creditSales.clear();
  await localDb.cashEntries.clear();
  await localDb.mutationQueue.clear();
});

describe('createRecord', () => {
  it('grava o registro no Dexie e enfileira uma mutação de criação', async () => {
    const record = await createRecord('clients', { name: 'Camila Souza', phone: '11999990000' });

    expect(record.id).toBeTruthy();
    const stored = await localDb.clients.get(record.id);
    expect(stored.name).toBe('Camila Souza');

    const queued = await localDb.mutationQueue.toArray();
    expect(queued).toHaveLength(1);
    expect(queued[0]).toMatchObject({ entity: 'clients', op: 'create', recordId: record.id });
  });

  it('dispara flushQueue quando está online', async () => {
    await createRecord('clients', { name: 'Camila Souza' });
    expect(flushQueue).toHaveBeenCalledTimes(1);
  });

  it('não dispara flushQueue quando está offline', async () => {
    setOnline(false);
    await createRecord('clients', { name: 'Camila Souza' });
    expect(flushQueue).not.toHaveBeenCalled();
  });
});

describe('updateRecord', () => {
  it('mescla as alterações no registro existente e enfileira uma mutação de atualização', async () => {
    const record = await createRecord('clients', { name: 'Camila Souza', phone: '111' });
    flushQueue.mockClear();

    const updated = await updateRecord('clients', record.id, { phone: '222' });

    expect(updated.name).toBe('Camila Souza');
    expect(updated.phone).toBe('222');

    const stored = await localDb.clients.get(record.id);
    expect(stored.phone).toBe('222');

    const queued = await localDb.mutationQueue.where({ op: 'update' }).toArray();
    expect(queued).toHaveLength(1);
  });
});

describe('payCreditSale', () => {
  beforeEach(async () => {
    await localDb.creditSales.put({
      id: 'sale-1',
      userId: 'user-1',
      clientId: 'client-1',
      categoryId: 'cat-1',
      description: 'Design de sobrancelha',
      value: 65,
      status: 'pendente',
    });
    flushQueue.mockClear();
  });

  it('sem amount, quita a venda e cria o lançamento vinculado', async () => {
    const updated = await payCreditSale('sale-1', {
      paymentMethod: 'Pix',
      paidAt: '2026-07-10',
    });

    expect(updated.status).toBe('paga');
    expect(updated.paidValue).toBe(65);
    expect(updated.paidAt).toBe('2026-07-10');

    const localSale = await localDb.creditSales.get('sale-1');
    expect(localSale.status).toBe('paga');

    const entries = await localDb.cashEntries.toArray();
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      type: 'entrada',
      value: 65,
      userId: 'user-1',
      clientId: 'client-1',
      categoryId: 'cat-1',
      paymentMethod: 'Pix',
      creditSaleId: 'sale-1',
    });

    const queued = await localDb.mutationQueue.where({ op: 'pay' }).toArray();
    expect(queued).toHaveLength(1);
    expect(queued[0].recordId).toBe('sale-1');
    expect(queued[0].payload).toMatchObject({ paymentMethod: 'Pix', amount: 65 });
    expect(queued[0].payload.cashEntry.id).toBe(entries[0].id);
    expect(flushQueue).toHaveBeenCalledTimes(1);
  });

  it('recebimento parcial mantém a venda pendente acumulando paidValue', async () => {
    const afterFirst = await payCreditSale('sale-1', {
      paymentMethod: 'Pix',
      paidAt: '2026-07-10',
      amount: 40,
    });

    expect(afterFirst.status).toBe('pendente');
    expect(afterFirst.paidValue).toBe(40);
    expect(afterFirst.paidAt).toBeUndefined();

    const afterSecond = await payCreditSale('sale-1', {
      paymentMethod: 'Dinheiro',
      paidAt: '2026-07-12',
      amount: 25,
    });

    expect(afterSecond.status).toBe('paga');
    expect(afterSecond.paidValue).toBe(65);

    const entries = await localDb.cashEntries.toArray();
    expect(entries).toHaveLength(2);
    expect(entries.map((entry) => entry.value).sort((a, b) => a - b)).toEqual([25, 40]);
    expect(entries.every((entry) => entry.creditSaleId === 'sale-1')).toBe(true);

    const queued = await localDb.mutationQueue.where({ op: 'pay' }).toArray();
    expect(queued.map((item) => item.payload.amount)).toEqual([40, 25]);
  });

  it('rejeita amount acima do restante sem gravar nada', async () => {
    await expect(
      payCreditSale('sale-1', { paymentMethod: 'Pix', paidAt: '2026-07-10', amount: 70 })
    ).rejects.toThrow();

    expect(await localDb.cashEntries.count()).toBe(0);
    expect(await localDb.mutationQueue.count()).toBe(0);
    const sale = await localDb.creditSales.get('sale-1');
    expect(sale.status).toBe('pendente');
  });
});

describe('deleteRecord', () => {
  it('remove o registro do Dexie e enfileira uma mutação de exclusão', async () => {
    const record = await createRecord('clients', { name: 'Camila Souza' });
    flushQueue.mockClear();

    await deleteRecord('clients', record.id);

    expect(await localDb.clients.get(record.id)).toBeUndefined();

    const queued = await localDb.mutationQueue.where({ op: 'delete' }).toArray();
    expect(queued).toHaveLength(1);
    // O registro apagado vai no payload da mutação — se o servidor rejeitar
    // a exclusão em definitivo (ex.: vínculo criado em outro dispositivo,
    // ainda não sincronizado localmente quando o guard checou), o sync
    // engine precisa desse payload para restaurar o registro localmente
    // em vez de deixá-lo sumir da UI para sempre.
    expect(queued[0].payload).toMatchObject({ id: record.id, name: 'Camila Souza' });
  });
});
