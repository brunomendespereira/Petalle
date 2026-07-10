import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import localDb from '@/lib/offline/localDb';

const flushQueue = vi.fn().mockResolvedValue();
vi.mock('@/lib/offline/sync', () => ({
  flushQueue: (...args) => flushQueue(...args),
}));

const { createRecord, updateRecord, deleteRecord } = await import('@/lib/offline/mutations');

function setOnline(value) {
  Object.defineProperty(navigator, 'onLine', { value, configurable: true });
}

beforeEach(() => {
  setOnline(true);
});

afterEach(async () => {
  flushQueue.mockClear();
  await localDb.clients.clear();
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

describe('deleteRecord', () => {
  it('remove o registro do Dexie e enfileira uma mutação de exclusão', async () => {
    const record = await createRecord('clients', { name: 'Camila Souza' });
    flushQueue.mockClear();

    await deleteRecord('clients', record.id);

    expect(await localDb.clients.get(record.id)).toBeUndefined();

    const queued = await localDb.mutationQueue.where({ op: 'delete' }).toArray();
    expect(queued).toHaveLength(1);
    expect(queued[0].payload).toBeNull();
  });
});
