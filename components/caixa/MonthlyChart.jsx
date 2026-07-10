import { formatMonthLabel } from '@/lib/caixaCalculations';
import styles from './MonthlyChart.module.css';

export default function MonthlyChart({ data }) {
  const max = Math.max(1, ...data.flatMap((item) => [item.entrada, item.saida]));

  return (
    <div className={styles.bars}>
      {data.map((item) => (
        <div key={item.month.toISOString()} className={styles.group} title={formatMonthLabel(item.month)}>
          <div className={styles.barsRow}>
            <div className={styles.barEntrada} style={{ height: `${(item.entrada / max) * 100}%` }} />
            <div className={styles.barSaida} style={{ height: `${(item.saida / max) * 100}%` }} />
          </div>
          <span className={styles.monthLabel}>
            {item.month.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}
          </span>
        </div>
      ))}
    </div>
  );
}
