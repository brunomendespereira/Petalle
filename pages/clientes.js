import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import ProtectedPage from '@/components/layout/ProtectedPage';
import Card from '@/components/ui/Card';
import ErrorBanner from '@/components/ui/ErrorBanner';
import ClientList from '@/components/clientes/ClientList';
import NewClientForm from '@/components/clientes/NewClientForm';
import localDb from '@/lib/offline/localDb';
import { createRecord, updateRecord, deleteRecord } from '@/lib/offline/mutations';
import { getSessionUser } from '@/lib/session';
import { computeClientBalance } from '@/lib/creditSaleCalculations';
import SEO from '@/components/seo/SEO';

const IN_USE_ERROR =
  'Não é possível excluir um cliente com lançamentos ou vendas a prazo vinculados.';

function ClientesContent() {
  const user = getSessionUser();
  const [error, setError] = useState(null);

  const clients = useLiveQuery(
    () => localDb.clients.where('userId').equals(user.id).toArray(),
    [user.id],
    []
  );
  const creditSales = useLiveQuery(
    () => localDb.creditSales.where('userId').equals(user.id).toArray(),
    [user.id],
    []
  );

  const balances = useMemo(() => {
    const map = {};
    clients.forEach((client) => {
      map[client.id] = computeClientBalance(creditSales, client.id);
    });
    return map;
  }, [clients, creditSales]);

  async function handleAdd(data) {
    setError(null);
    await createRecord('clients', { ...data, userId: user.id });
  }

  async function handleEdit(id, data) {
    setError(null);
    await updateRecord('clients', id, data);
  }

  async function handleDelete(id) {
    setError(null);
    const [salesCount, entriesCount] = await Promise.all([
      localDb.creditSales.where('clientId').equals(id).count(),
      localDb.cashEntries.where('clientId').equals(id).count(),
    ]);
    if (salesCount > 0 || entriesCount > 0) {
      setError(IN_USE_ERROR);
      return;
    }
    await deleteRecord('clients', id);
  }

  return (
    <>
      <ErrorBanner>{error}</ErrorBanner>
      <Card title="Clientes cadastrados">
        <ClientList clients={clients} balances={balances} onEdit={handleEdit} onDelete={handleDelete} />
      </Card>
      <Card title="Novo cliente">
        <NewClientForm onAdd={handleAdd} />
      </Card>
    </>
  );
}

export default function Clientes() {
  return (
    <>
      <SEO title="Clientes — Petalle" path="/clientes" noindex />
      <ProtectedPage>
        <ClientesContent />
      </ProtectedPage>
    </>
  );
}
