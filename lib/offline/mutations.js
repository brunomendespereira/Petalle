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

// Regra central do app (ver CLAUDE.md): marcar uma venda a prazo como paga
// cria automaticamente um lançamento de entrada vinculado. Espelha
// localmente o que lib/creditSales.js faz no servidor, para que o Caixa
// reflita o pagamento mesmo offline.
export async function payCreditSale(saleId, { paymentMethod, paidAt }) {
  const sale = await localDb.creditSales.get(saleId);
  const now = new Date().toISOString();
  const cashEntryId = crypto.randomUUID();

  const cashEntry = {
    id: cashEntryId,
    type: 'entrada',
    date: paidAt,
    value: sale.value,
    categoryId: sale.categoryId ?? null,
    clientId: sale.clientId,
    paymentMethod,
    description: sale.description,
    updatedAt: now,
  };
  const updatedSale = {
    ...sale,
    status: 'paga',
    paidAt,
    paymentMethod,
    cashEntryId,
    updatedAt: now,
  };

  await localDb.cashEntries.put(cashEntry);
  await localDb.creditSales.put(updatedSale);
  await enqueue('creditSales', 'pay', saleId, { cashEntry, paymentMethod, paidAt });

  return updatedSale;
}

export async function deleteRecord(entity, id) {
  // Guarda o registro no payload da mutação: se o servidor rejeitar a
  // exclusão em definitivo (ex.: vínculo criado em outro dispositivo que
  // ainda não chegou aqui), o sync engine usa esse payload para restaurar
  // o registro localmente em vez de deixá-lo sumir da UI silenciosamente.
  const record = await localDb[entity].get(id);
  await localDb[entity].delete(id);
  await enqueue(entity, 'delete', id, record ?? null);
}
