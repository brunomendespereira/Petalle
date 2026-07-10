import styles from './AuthLayout.module.css';

export default function AuthLayout({ children }) {
  return (
    <div className={styles.wrapper}>
      <div className={styles.box}>
        <div className={styles.logo}>
          <span className={styles.brand}>Petalle</span>
        </div>
        <div className={styles.card}>{children}</div>
      </div>
    </div>
  );
}
