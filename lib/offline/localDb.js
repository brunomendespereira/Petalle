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
