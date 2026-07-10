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

export default localDb;
