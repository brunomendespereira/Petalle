import { formatMonthLabel } from '@/lib/caixaCalculations';
import styles from './MonthNav.module.css';

export default function MonthNav({ month, onPrev, onNext, hidden, onToggleHidden }) {
  return (
    <div className={styles.toprow}>
      <div className={styles.monthnav}>
        <button type="button" onClick={onPrev} aria-label="Mês anterior">
          ‹
        </button>
        <span>{formatMonthLabel(month)}</span>
        <button type="button" onClick={onNext} aria-label="Próximo mês">
          ›
        </button>
      </div>
      <button
        type="button"
        className={styles.eyebtn}
        onClick={onToggleHidden}
        aria-label={hidden ? 'Mostrar valores' : 'Ocultar valores'}
      >
        {hidden ? '🙈' : '👁'}
      </button>
    </div>
  );
}
