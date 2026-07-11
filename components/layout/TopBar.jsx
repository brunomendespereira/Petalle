import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { clearSession } from '@/lib/session';
import SyncBadge from './SyncBadge';
import styles from './TopBar.module.css';

const MENU_ITEMS = [
  { href: '/caixa', label: 'Caixa' },
  { href: '/categorias', label: 'Categorias' },
  { href: '/clientes', label: 'Clientes' },
  { href: '/venda-a-prazo', label: 'Venda a prazo' },
  { href: '/perfil', label: 'Perfil' },
];

export default function TopBar({ businessName }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  async function handleLogout() {
    // Navega primeiro e só então limpa a sessão/Dexie: limpar antes faria
    // a tela atual (ainda montada) reagir ao useLiveQuery com dados vazios
    // e a sessão já nula — ver ProtectedPage.jsx.
    router.push('/login');
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      await clearSession();
    }
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.topbar}>
        <span className={styles.logo}>{businessName}</span>
        <div className={styles.right}>
          <SyncBadge />
          <button
            type="button"
            className={styles.hamb}
            onClick={() => setOpen((value) => !value)}
            aria-label="Menu"
          >
            ☰
          </button>
        </div>
      </div>

      {open && (
        <nav className={styles.dropdown}>
          {MENU_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`${styles.dropitem} ${router.pathname === item.href ? styles.active : ''}`}
              onClick={() => setOpen(false)}
            >
              {item.label}
            </Link>
          ))}
          <button type="button" className={styles.dropitem} onClick={handleLogout}>
            Sair
          </button>
        </nav>
      )}
    </div>
  );
}
