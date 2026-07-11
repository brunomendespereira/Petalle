import styles from './SuccessBanner.module.css';

export default function SuccessBanner({ children }) {
  if (!children) return null;
  return <p className={styles.banner}>{children}</p>;
}
