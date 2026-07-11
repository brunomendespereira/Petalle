import Link from 'next/link';
import MiniAppPreview from './MiniAppPreview';
import styles from './Landing.module.css';

export default function Hero() {
  return (
    <section className={styles.hero}>
      <div>
        <h1>Controle o caixa do seu espaço de estética</h1>
        <p>Simples de usar e totalmente grátis.</p>
        <p>Entradas, saídas, clientes e vendas a prazo em um só lugar, sem planilha e sem caderninho.</p>
        <Link href="/cadastro" className={`${styles.solid} ${styles.cta}`}>
          Criar minha conta grátis
        </Link>
      </div>
      <MiniAppPreview />
    </section>
  );
}
