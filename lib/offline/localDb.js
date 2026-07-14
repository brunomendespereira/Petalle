import Dexie from 'dexie';

// IndexedDB é a fonte da verdade da UI (ver seção "Arquitetura Offline-First"
// no CLAUDE.md). As telas leem daqui, nunca direto da API.
const localDb = new Dexie('PetalleDB');

localDb.version(1).stores({
  categories: 'id, userId, type, updatedAt',
  clients: 'id, userId, updatedAt',
  cashEntries: 'id, userId, date, categoryId, clientId, updatedAt',
  creditSales: 'id, userId, clientId, cashEntryId, status, updatedAt',
  // Fila de mutações pendentes de sincronização, processada em ordem de
  // criação (FIFO) por lib/offline/sync.js.
  mutationQueue: '++queueId, createdAt, entity, op',
  // Guarda o cursor de sincronização (lastSyncedAt) por usuário.
  syncMeta: 'key',
});

// v2: indexa categoryId em creditSales — necessário para o guard de
// "categoria em uso" (pages/categorias.js) e para o remapeamento de FK
// offline (lib/offline/sync.js) conseguirem usar .where('categoryId').
localDb.version(2).stores({
  creditSales: 'id, userId, clientId, categoryId, cashEntryId, status, updatedAt',
});

// v3 (pagamento parcial): a FK muda de lado — cashEntries ganha o índice
// creditSaleId (guard de exclusão + remap offline) e creditSales dropa o
// cashEntryId. O upgrade limpa o cursor de sync para forçar um full pull:
// os registros locais existentes não têm paidValue/creditSaleId e, como o
// updatedAt deles não mudou no servidor, o pull incremental nunca os
// re-traria.
localDb
  .version(3)
  .stores({
    cashEntries: 'id, userId, date, categoryId, clientId, creditSaleId, updatedAt',
    creditSales: 'id, userId, clientId, categoryId, status, updatedAt',
  })
  .upgrade((tx) => tx.table('syncMeta').clear());

// Chamado no logout: evita que dados financeiros de uma conta fiquem
// visíveis para outra pessoa que entre depois no mesmo dispositivo.
export async function clearLocalData() {
  await Promise.all([
    localDb.categories.clear(),
    localDb.clients.clear(),
    localDb.cashEntries.clear(),
    localDb.creditSales.clear(),
    localDb.mutationQueue.clear(),
    localDb.syncMeta.clear(),
  ]);
}

export default localDb;
