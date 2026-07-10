import { formatMoney } from '@/lib/money';
import styles from './TodayCard.module.css';

export default function TodayCard({ value, hidden }) {
  return (
    <div className={styles.card}>
      <div>
        <div className={styles.label}>Faturamento de hoje</div>
        <div className={styles.value}>{hidden ? 'R$ ••••' : formatMoney(value)}</div>
      </div>
      <span aria-hidden="true">☀</span>
    </div>
  );
}
