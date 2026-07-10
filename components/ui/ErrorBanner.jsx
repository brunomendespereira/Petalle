import styles from './ErrorBanner.module.css';

export default function ErrorBanner({ children }) {
  if (!children) return null;
  return <p className={styles.banner}>{children}</p>;
}
