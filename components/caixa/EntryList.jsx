import { formatMoney } from '@/lib/money';
import { parseLocalDate } from '@/lib/dates';
import styles from './EntryList.module.css';

export default function EntryList({
  entries,
  categoryFilter,
  categories,
  onFilterChange,
  onDelete,
  hidden,
}) {
  function categoryName(id) {
    return categories.find((category) => category.id === id)?.name;
  }

  return (
    <div>
      <div className={styles.listhead}>
        <h2>Lançamentos do mês</h2>
        <select
          className={styles.filter}
          value={categoryFilter}
          onChange={(event) => onFilterChange(event.target.value)}
        >
          <option value="">Todas</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </div>

      {entries.length === 0 && <p className={styles.empty}>Nenhum lançamento neste mês.</p>}

      {entries.map((entry) => (
        <div key={entry.id} className={styles.entry}>
          <span
            className={`${styles.dot} ${entry.type === 'entrada' ? styles.dotEntrada : styles.dotSaida}`}
          />
          <div className={styles.info}>
            <div className={styles.desc}>
              {entry.description ||
                categoryName(entry.categoryId) ||
                (entry.type === 'entrada' ? 'Entrada' : 'Saída')}
            </div>
            <div className={styles.meta}>
              {parseLocalDate(entry.date).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
              {' · '}
              {categoryName(entry.categoryId) || '—'}
              {' · '}
              {entry.paymentMethod}
            </div>
          </div>
          <span
            className={`${styles.value} ${entry.type === 'entrada' ? styles.valueEntrada : styles.valueSaida}`}
          >
            {entry.type === 'entrada' ? '+ ' : '- '}
            {hidden ? 'R$ ••••' : formatMoney(entry.value)}
          </span>
          <button
            type="button"
            className={styles.del}
            onClick={() => onDelete(entry.id)}
            aria-label="Excluir lançamento"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
