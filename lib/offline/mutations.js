import localDb from '@/lib/offline/localDb';
import { flushQueue } from '@/lib/offline/sync';
import { toCents, remainingValue } from '@/lib/creditSaleCalculations';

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

// Regra central do app (ver CLAUDE.md): registrar um recebimento de venda a
// prazo cria automaticamente um lançamento de entrada vinculado. Espelha
// localmente o que lib/creditSales.js faz no servidor, para que o Caixa
// reflita o recebimento mesmo offline. A venda aceita vários recebimentos
// parciais e só vira `paga` quando o acumulado alcança o valor.
export async function payCreditSale(saleId, { paymentMethod, paidAt, amount }) {
  const sale = await localDb.creditSales.get(saleId);
  const remaining = remainingValue(sale);
  // amount ausente = quitação do restante (mesma regra do servidor).
  const received = amount ?? remaining;
  if (
    typeof received !== 'number' ||
    !Number.isFinite(received) ||
    received <= 0 ||
    toCents(received) > toCents(remaining)
  ) {
    throw new Error('Valor de recebimento inválido');
  }

  const now = new Date().toISOString();
  const paidValue = (toCents(sale.paidValue ?? 0) + toCents(received)) / 100;
  const settled = toCents(paidValue) >= toCents(sale.value);

  const cashEntry = {
    id: crypto.randomUUID(),
    userId: sale.userId,
    type: 'entrada',
    date: paidAt,
    value: received,
    categoryId: sale.categoryId ?? null,
    clientId: sale.clientId,
    paymentMethod,
    description: sale.description,
    creditSaleId: saleId,
    updatedAt: now,
  };
  const updatedSale = {
    ...sale,
    paidValue,
    ...(settled ? { status: 'paga', paidAt } : {}),
    updatedAt: now,
  };

  await localDb.cashEntries.put(cashEntry);
  await localDb.creditSales.put(updatedSale);
  await enqueue('creditSales', 'pay', saleId, { cashEntry, paymentMethod, paidAt, amount: received });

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
