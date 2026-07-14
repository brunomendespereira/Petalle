import { useState, useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import ProtectedPage from '@/components/layout/ProtectedPage';
import Card from '@/components/ui/Card';
import ErrorBanner from '@/components/ui/ErrorBanner';
import MonthNav from '@/components/caixa/MonthNav';
import TodayCard from '@/components/caixa/TodayCard';
import SummaryCards from '@/components/caixa/SummaryCards';
import EntryForm from '@/components/caixa/EntryForm';
import MonthlyChart from '@/components/caixa/MonthlyChart';
import EntryList from '@/components/caixa/EntryList';
import SEO from '@/components/seo/SEO';
import localDb from '@/lib/offline/localDb';
import { createRecord, deleteRecord } from '@/lib/offline/mutations';
import {
  filterEntriesByMonth,
  sumByType,
  getLastSixMonths,
  buildMonthlyTotals,
} from '@/lib/caixaCalculations';
import { isSameLocalDay } from '@/lib/dates';

const GENERATED_BY_SALE_ERROR =
  'Não é possível excluir um lançamento gerado pelo pagamento de uma venda a prazo.';

function CaixaContent({ user }) {
  const [month, setMonth] = useState(() => new Date());
  const [hidden, setHidden] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [error, setError] = useState(null);

  const entries = useLiveQuery(
    () => localDb.cashEntries.where('userId').equals(user.id).toArray(),
    [user.id],
    []
  );
  const categories = useLiveQuery(
    () => localDb.categories.where('userId').equals(user.id).toArray(),
    [user.id],
    []
  );
  const clients = useLiveQuery(
    () => localDb.clients.where('userId').equals(user.id).toArray(),
    [user.id],
    []
  );

  const monthEntries = useMemo(() => filterEntriesByMonth(entries, month), [entries, month]);
  const filteredEntries = useMemo(
    () =>
      categoryFilter ? monthEntries.filter((entry) => entry.categoryId === categoryFilter) : monthEntries,
    [monthEntries, categoryFilter]
  );
  const sortedEntries = useMemo(
    () => [...filteredEntries].sort((a, b) => new Date(b.date) - new Date(a.date)),
    [filteredEntries]
  );

  const totalEntradas = sumByType(monthEntries, 'entrada');
  const totalSaidas = sumByType(monthEntries, 'saida');
  const todayTotal = sumByType(
    entries.filter((entry) => isSameLocalDay(entry.date, new Date())),
    'entrada'
  );

  const sixMonths = useMemo(() => getLastSixMonths(month), [month]);
  const chartData = useMemo(() => buildMonthlyTotals(entries, sixMonths), [entries, sixMonths]);

  function changeMonth(offset) {
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1));
  }

  async function handleAddEntry(data) {
    setError(null);
    await createRecord('cashEntries', { ...data, userId: user.id });
  }

  async function handleAddClient(data) {
    return createRecord('clients', { ...data, userId: user.id });
  }

  async function handleAddCreditSale(data) {
    setError(null);
    await createRecord('creditSales', { ...data, userId: user.id, status: 'pendente' });
  }

  async function handleDeleteEntry(id) {
    setError(null);
    const generatedBySale = await localDb.creditSales.where('cashEntryId').equals(id).count();
    if (generatedBySale > 0) {
      setError(GENERATED_BY_SALE_ERROR);
      return;
    }
    await deleteRecord('cashEntries', id);
  }

  return (
    <>
      <ErrorBanner>{error}</ErrorBanner>
      <MonthNav
        month={month}
        onPrev={() => changeMonth(-1)}
        onNext={() => changeMonth(1)}
        hidden={hidden}
        onToggleHidden={() => setHidden((value) => !value)}
      />
      <TodayCard value={todayTotal} hidden={hidden} />
      <SummaryCards
        entradas={totalEntradas}
        saidas={totalSaidas}
        saldo={totalEntradas - totalSaidas}
        hidden={hidden}
      />
      <Card title="Novo lançamento">
        <EntryForm
          categories={categories}
          clients={clients}
          onSubmit={handleAddEntry}
          onSubmitCreditSale={handleAddCreditSale}
          onAddClient={handleAddClient}
        />
      </Card>
      <Card title="Entradas x Saídas (6 meses)">
        <MonthlyChart data={chartData} />
      </Card>
      <Card>
        <EntryList
          entries={sortedEntries}
          categoryFilter={categoryFilter}
          categories={categories}
          onFilterChange={setCategoryFilter}
          onDelete={handleDeleteEntry}
          hidden={hidden}
        />
      </Card>
    </>
  );
}

export default function Caixa() {
  return (
    <>
      <SEO title="Caixa — Petalle" path="/caixa" noindex />
      <ProtectedPage>{(user) => <CaixaContent user={user} />}</ProtectedPage>
    </>
  );
}
