import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import ProtectedPage from '@/components/layout/ProtectedPage';
import CategoryList from '@/components/categorias/CategoryList';
import localDb from '@/lib/offline/localDb';
import { createRecord, updateRecord, deleteRecord } from '@/lib/offline/mutations';
import { getSessionUser } from '@/lib/session';
import ErrorBanner from '@/components/ui/ErrorBanner';
import SEO from '@/components/seo/SEO';

const IN_USE_ERROR = 'Categoria em uso por lançamentos existentes — remova-os antes de excluir.';

function CategoriasContent() {
  const user = getSessionUser();
  const [error, setError] = useState(null);

  const categories = useLiveQuery(
    () => localDb.categories.where('userId').equals(user.id).toArray(),
    [user.id],
    []
  );

  const entradas = categories.filter((category) => category.type === 'entrada');
  const saidas = categories.filter((category) => category.type === 'saida');

  async function handleAdd(type, name) {
    setError(null);
    await createRecord('categories', { name, type, userId: user.id });
  }

  async function handleEdit(id, name) {
    setError(null);
    await updateRecord('categories', id, { name });
  }

  async function handleDelete(id) {
    setError(null);
    const inUse = await localDb.cashEntries.where('categoryId').equals(id).count();
    if (inUse > 0) {
      setError(IN_USE_ERROR);
      return;
    }
    await deleteRecord('categories', id);
  }

  return (
    <>
      <ErrorBanner>{error}</ErrorBanner>
      <CategoryList
        title="Categorias de entrada"
        categories={entradas}
        onAdd={(name) => handleAdd('entrada', name)}
        onEdit={handleEdit}
        onDelete={handleDelete}
        error={error}
      />
      <CategoryList
        title="Categorias de saída"
        categories={saidas}
        onAdd={(name) => handleAdd('saida', name)}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />
    </>
  );
}

export default function Categorias() {
  return (
    <>
      <SEO title="Categorias — Petalle" path="/categorias" noindex />
      <ProtectedPage>
        <CategoriasContent />
      </ProtectedPage>
    </>
  );
}
