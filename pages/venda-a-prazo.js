import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import ProtectedPage from '@/components/layout/ProtectedPage';
import Card from '@/components/ui/Card';
import SaleList from '@/components/vendaPrazo/SaleList';
import NewSaleForm from '@/components/vendaPrazo/NewSaleForm';
import localDb from '@/lib/offline/localDb';
import { createRecord, payCreditSale } from '@/lib/offline/mutations';
import { getSessionUser } from '@/lib/session';
import SEO from '@/components/seo/SEO';

function VendaPrazoContent() {
  const user = getSessionUser();

  const sales = useLiveQuery(
    () => localDb.creditSales.where('userId').equals(user.id).toArray(),
    [user.id],
    []
  );
  const clients = useLiveQuery(
    () => localDb.clients.where('userId').equals(user.id).toArray(),
    [user.id],
    []
  );

  const sortedSales = useMemo(
    () =>
      [...sales].sort((a, b) => {
        if (a.status !== b.status) return a.status === 'pendente' ? -1 : 1;
        return new Date(a.dueDate) - new Date(b.dueDate);
      }),
    [sales]
  );

  async function handleAdd(data) {
    await createRecord('creditSales', { ...data, userId: user.id, status: 'pendente' });
  }

  async function handlePay(id, data) {
    await payCreditSale(id, data);
  }

  return (
    <>
      <Card title="Vendas a prazo">
        <SaleList sales={sortedSales} clients={clients} onPay={handlePay} />
      </Card>
      <Card title="Nova venda a prazo">
        <NewSaleForm clients={clients} onAdd={handleAdd} />
      </Card>
    </>
  );
}

export default function VendaAPrazo() {
  return (
    <>
      <SEO title="Venda a prazo — Petalle" path="/venda-a-prazo" noindex />
      <ProtectedPage>
        <VendaPrazoContent />
      </ProtectedPage>
    </>
  );
}
