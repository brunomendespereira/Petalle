import localDb from '@/lib/offline/localDb';
import { flushQueue } from '@/lib/offline/sync';

function triggerSyncIfOnline() {
  if (typeof navigator !== 'undefined' && navigator.onLine) {
    flushQueue().catch(() => {});
  }
}

async function enqueue(entity, op, recordId, payload) {
  await localDb.mutationQueue.add({
    entity,
    op,
    recordId,
    payload,
    createdAt: Date.now(),
    status: 'pending',
  });
  triggerSyncIfOnline();
}

export async function createRecord(entity, data) {
  const id = data.id ?? crypto.randomUUID();
  const record = { ...data, id, updatedAt: new Date().toISOString() };

  await localDb[entity].put(record);
  await enqueue(entity, 'create', id, record);

  return record;
}

export async function updateRecord(entity, id, changes) {
  const existing = await localDb[entity].get(id);
  const record = { ...existing, ...changes, id, updatedAt: new Date().toISOString() };

  await localDb[entity].put(record);
  await enqueue(entity, 'update', id, record);

  return record;
}

export async function deleteRecord(entity, id) {
  await localDb[entity].delete(id);
  await enqueue(entity, 'delete', id, null);
}
