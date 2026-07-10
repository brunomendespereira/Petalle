import TopBar from './TopBar';
import styles from './AppShell.module.css';

export default function AppShell({ businessName, children }) {
  return (
    <div className={styles.app}>
      <TopBar businessName={businessName} />
      <main className={styles.body}>{children}</main>
    </div>
  );
}
