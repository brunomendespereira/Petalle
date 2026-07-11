import Link from 'next/link';
import styles from './Landing.module.css';

export default function LandingHeader() {
  return (
    <header className={styles.header}>
      <span className={styles.logo}>Petalle</span>
      <nav className={styles.navBtns}>
        <Link href="/login" className={styles.ghost}>
          Entrar
        </Link>
        <Link href="/cadastro" className={styles.solid}>
          Criar conta
        </Link>
      </nav>
    </header>
  );
}
