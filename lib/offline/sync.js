import localDb from '@/lib/offline/localDb';
import { hasSession } from '@/lib/session';
import { toCents } from '@/lib/creditSaleCalculations';

const ENTITY_ENDPOINTS = {
  categories: '/api/categories',
  clients: '/api/clients',
  cashEntries: '/api/cash-entries',
  creditSales: '/api/credit-sales',
};

// Campos de cada entidade que referenciam o id de outra — usados para
// remapear ids temporários (criados offline) para os ids reais do servidor.
const FOREIGN_KEYS = {
  categories: [],
  clients: [],
  cashEntries: ['categoryId', 'clientId', 'creditSaleId'],
  creditSales: ['clientId', 'categoryId'],
};

const SYNC_CURSOR_KEY = 'lastSyncedAt';

export async function pendingMutationsCount() {
  return localDb.mutationQueue.count();
}

async function remapLocalRecord(entity, tempId, realId) {
  const record = await localDb[entity].get(tempId);
  if (record) {
    await localDb[entity].delete(tempId);
    await localDb[entity].put({ ...record, id: realId });
  }

  // Anuncia o remapeamento para a UI: um componente pode estar segurando o
  // id temporário em estado local (ex.: cliente recém-criado inline no
  // EntryForm, selecionado antes do sync devolver o id real do servidor).
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('petalle:id-remapped', { detail: { entity, tempId, realId } })
    );
  }

  await Promise.all(
    Object.entries(FOREIGN_KEYS).map(async ([otherEntity, fkFields]) => {
      await Promise.all(
        fkFields.map(async (field) => {
          const affected = await localDb[otherEntity].where(field).equals(tempId).toArray();
          await Promise.all(
            affected.map((item) => localDb[otherEntity].put({ ...item, [field]: realId }))
          );
        })
      );
    })
  );
}

async function remapQueueReferences(tempId, realId) {
  const items = await localDb.mutationQueue.toArray();

  await Promise.all(
    items.map((item) => {
      let changed = false;
      const next = { ...item };

      if (next.recordId === tempId) {
        next.recordId = realId;
        changed = true;
      }

      if (next.payload) {
        const payload = { ...next.payload };
        if (payload.id === tempId) {
          payload.id = realId;
          changed = true;
        }
        (FOREIGN_KEYS[next.entity] ?? []).forEach((field) => {
          if (payload[field] === tempId) {
            payload[field] = realId;
            changed = true;
          }
        });
        next.payload = payload;
      }

      return changed ? localDb.mutationQueue.put(next) : null;
    })
  );
}

// Desfaz localmente um recebimento otimista de venda a prazo cuja mutação
// 'pay' foi rejeitada em definitivo pelo servidor (ex.: outro dispositivo
// quitou a venda primeiro e o amount local excede o restante). Sem isso, o
// cashEntry otimista e o paidValue inflado ficariam para sempre: o updatedAt
// da venda não mudou no servidor, então nenhum pullChanges incremental
// corrigiria o estado local.
async function rollbackLocalPayment(item) {
  const { cashEntry, amount } = item.payload ?? {};
  const received = amount ?? cashEntry?.value ?? 0;

  if (cashEntry?.id) {
    await localDb.cashEntries.delete(cashEntry.id);
  }

  const sale = await localDb.creditSales.get(item.recordId);
  if (!sale) return;

  const paidValue = Math.max(0, toCents(sale.paidValue ?? 0) - toCents(received)) / 100;
  const reverted = { ...sale, paidValue, updatedAt: new Date().toISOString() };
  if (sale.status === 'paga' && toCents(paidValue) < toCents(sale.value)) {
    reverted.status = 'pendente';
    delete reverted.paidAt;
  }
  await localDb.creditSales.put(reverted);
}

async function sendMutation(item) {
  const endpoint = ENTITY_ENDPOINTS[item.entity];

  if (item.op === 'create') {
    return fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...item.payload, clientGeneratedId: item.recordId }),
    });
  }

  if (item.op === 'update') {
    return fetch(`${endpoint}/${item.recordId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item.payload),
    });
  }

  if (item.op === 'pay') {
    return fetch(`${endpoint}/${item.recordId}/pay`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        paymentMethod: item.payload.paymentMethod,
        paidAt: item.payload.paidAt,
        // Fallback para itens enfileirados por versões antigas do app, que
        // não gravavam amount: o cashEntry otimista carrega o valor recebido.
        amount: item.payload.amount ?? item.payload.cashEntry?.value,
      }),
    });
  }

  return fetch(`${endpoint}/${item.recordId}`, { method: 'DELETE' });
}

// Processa um item da fila. Retorna true se a fila pode seguir para o
// próximo item (sincronizou com sucesso, ou foi descartado em definitivo),
// ou false se deve parar por agora (falha transitória — rede ou erro do
// servidor). Erros 4xx (validação, conflito, etc.) nunca vão se resolver
// tentando de novo; se ficassem na fila travariam TODA sincronização
// futura para sempre, já que flushQueue sempre processa em FIFO a partir
// do início. Por isso são descartados (e logados) em vez de bloquear.
async function processQueueItem(item) {
  try {
    const response = await sendMutation(item);

    if (!response.ok) {
      // 401/403 ficam de fora do descarte: a sessão pode simplesmente ter
      // expirado, e a mutação ainda é válida assim que o usuário logar de
      // novo — descartar aqui perderia dados à toa.
      const isPermanentClientError =
        response.status >= 400 && response.status < 500 && ![401, 403].includes(response.status);

      if (isPermanentClientError) {
        console.error(
          `[sync] mutação descartada (HTTP ${response.status}), não é possível sincronizar:`,
          item
        );
        // Uma exclusão rejeitada em definitivo (ex.: o guard local deixou
        // passar porque um vínculo criado em outro dispositivo ainda não
        // tinha chegado via pullChanges) não pode só ser descartada: o
        // registro já foi apagado localmente de forma otimista e, como seu
        // updatedAt nunca mudou no servidor, o próximo pullChanges
        // incremental não o traria de volta. Restaura a partir do payload
        // guardado por deleteRecord.
        if (item.op === 'delete' && item.payload) {
          await localDb[item.entity].put(item.payload);
        }
        // Mesmo raciocínio para um pagamento rejeitado: o estado otimista
        // (cashEntry + paidValue) precisa ser revertido, não abandonado.
        if (item.op === 'pay') {
          await rollbackLocalPayment(item);
        }
        await localDb.mutationQueue.delete(item.queueId);
        return true;
      }
      return false;
    }

    if (item.op === 'create') {
      const { item: serverRecord } = await response.json();
      if (serverRecord.id !== item.recordId) {
        await remapLocalRecord(item.entity, item.recordId, serverRecord.id);
        await remapQueueReferences(item.recordId, serverRecord.id);
      }
    }

    if (item.op === 'pay') {
      const { creditSale: serverSale, cashEntry: serverCashEntry } = await response.json();
      const tempCashEntryId = item.payload.cashEntry.id;
      if (serverCashEntry.id !== tempCashEntryId) {
        await remapLocalRecord('cashEntries', tempCashEntryId, serverCashEntry.id);
        await remapQueueReferences(tempCashEntryId, serverCashEntry.id);
      }
      await localDb.creditSales.put(serverSale);
    }

    await localDb.mutationQueue.delete(item.queueId);
    return true;
  } catch {
    return false;
  }
}

export async function flushQueue() {
  // Reconsulta o próximo item a cada iteração (em vez de carregar tudo de
  // uma vez): o processamento do item anterior pode ter remapeado o
  // conteúdo do próximo.
  for (;;) {
    // eslint-disable-next-line no-await-in-loop
    const [item] = await localDb.mutationQueue.orderBy('queueId').limit(1).toArray();
    if (!item) break;

    // eslint-disable-next-line no-await-in-loop
    const succeeded = await processQueueItem(item);
    if (!succeeded) break;
  }
}

export async function pullChanges() {
  const cursor = await localDb.syncMeta.get(SYNC_CURSOR_KEY);
  const since = cursor?.value;

  const pendingIds = new Set(
    (await localDb.mutationQueue.toArray()).map((item) => item.recordId)
  );

  await Promise.all(
    Object.entries(ENTITY_ENDPOINTS).map(async ([entity, endpoint]) => {
      try {
        const url = since ? `${endpoint}?since=${encodeURIComponent(since)}` : endpoint;
        const response = await fetch(url);
        if (!response.ok) return;

        const { items } = await response.json();
        await Promise.all(
          items
            .filter((record) => !pendingIds.has(record.id))
            .map((record) => localDb[entity].put(record))
        );
      } catch {
        // mantém os dados locais como estão; tenta de novo na próxima sincronização
      }
    })
  );

  await localDb.syncMeta.put({ key: SYNC_CURSOR_KEY, value: new Date().toISOString() });
}

// Dispara flushQueue/pullChanges imediatamente. Sem sessão (telas de
// login/cadastro, ou logo após o logout), não faz nada — qualquer chamada
// às rotas autenticadas retornaria 401 à toa. Exportada para ser chamada
// assim que uma sessão é criada (login/cadastro bem-sucedidos): sem isso,
// depois de uma navegação client-side (SPA) o único gatilho seria o
// próximo tick do intervalo de 30s do startSyncEngine — na prática, dados
// recém-criados no servidor (ex.: categorias padrão do cadastro) somem da
// tela por até 30s até a fila de sync os puxar.
export function triggerSync() {
  if (!hasSession()) return;
  flushQueue().catch(() => {});
  pullChanges().catch(() => {});
}

let stopListening;

export function startSyncEngine() {
  if (stopListening || typeof window === 'undefined') return () => {};

  const handleOnline = () => triggerSync();
  const handleVisibility = () => {
    if (document.visibilityState === 'visible') triggerSync();
  };

  window.addEventListener('online', handleOnline);
  document.addEventListener('visibilitychange', handleVisibility);
  const intervalId = setInterval(() => {
    if (navigator.onLine) triggerSync();
  }, 30_000);

  if (navigator.onLine) triggerSync();

  stopListening = () => {
    window.removeEventListener('online', handleOnline);
    document.removeEventListener('visibilitychange', handleVisibility);
    clearInterval(intervalId);
    stopListening = undefined;
  };

  return stopListening;
}
