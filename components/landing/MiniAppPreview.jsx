import { formatMoney } from '@/lib/money';
import styles from './Landing.module.css';

const SAMPLE_ENTRIES = [
  { desc: 'Manicure - Camila Souza', type: 'entrada', value: 45 },
  { desc: 'Produtos e Insumos', type: 'saida', value: 120 },
  { desc: 'Design de Sobrancelha - Fernanda', type: 'entrada', value: 35 },
];

export default function MiniAppPreview() {
  return (
    <div className={styles.preview} aria-hidden="true">
      <div className={styles.previewTop}>
        <span className={styles.logo}>Juliana Estética</span>
        <span>☰</span>
      </div>
      <div className={styles.previewBody}>
        <div className={styles.previewCards}>
          <div className={styles.previewCard}>
            <div className={styles.lbl}>Entradas</div>
            <div className={styles.val} style={{ color: 'var(--green)' }}>
              {formatMoney(2340)}
            </div>
          </div>
          <div className={styles.previewCard}>
            <div className={styles.lbl}>Saídas</div>
            <div className={styles.val} style={{ color: 'var(--rose-dark)' }}>
              {formatMoney(610)}
            </div>
          </div>
          <div className={styles.previewCard}>
            <div className={styles.lbl}>Saldo</div>
            <div className={styles.val}>{formatMoney(1730)}</div>
          </div>
        </div>
        {SAMPLE_ENTRIES.map((entry) => (
          <div key={entry.desc} className={styles.previewEntry}>
            <span
              className={styles.previewDot}
              style={{ background: entry.type === 'entrada' ? 'var(--green)' : 'var(--rose-dark)' }}
            />
            <span style={{ flex: 1 }}>{entry.desc}</span>
            <span style={{ fontWeight: 700, color: entry.type === 'entrada' ? 'var(--green)' : 'var(--rose-dark)' }}>
              {entry.type === 'entrada' ? '+ ' : '- '}
              {formatMoney(entry.value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
