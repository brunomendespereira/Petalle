import { formatMoney } from '@/lib/money';
import styles from './SummaryCards.module.css';

export default function SummaryCards({ entradas, saidas, saldo, hidden }) {
  const fmt = (value) => (hidden ? 'R$ ••••' : formatMoney(value));

  return (
    <div className={styles.cards}>
      <div className={styles.card}>
        <span className={styles.label}>Entradas do mês</span>
        <span className={styles.entrada}>{fmt(entradas)}</span>
      </div>
      <div className={styles.card}>
        <span className={styles.label}>Saídas do mês</span>
        <span className={styles.saida}>{fmt(saidas)}</span>
      </div>
      <div className={styles.card}>
        <span className={styles.label}>Saldo do mês</span>
        <span className={styles.value}>{fmt(saldo)}</span>
      </div>
    </div>
  );
}
