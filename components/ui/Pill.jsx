import styles from './Pill.module.css';

export default function Pill({ tone = 'neutral', children }) {
  return <span className={`${styles.pill} ${styles[tone]}`}>{children}</span>;
}
