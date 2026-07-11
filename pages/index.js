import { useEffect } from 'react';
import { useRouter } from 'next/router';
import SEO from '@/components/seo/SEO';
import LandingHeader from '@/components/landing/LandingHeader';
import Hero from '@/components/landing/Hero';
import FeatureCards from '@/components/landing/FeatureCards';
import { hasSession } from '@/lib/session';
import styles from '@/components/landing/Landing.module.css';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    if (hasSession()) {
      router.replace('/caixa');
    }
  }, [router]);

  return (
    <div className={styles.page}>
      <SEO
        title="Petalle — controle de caixa para estética"
        description="Controle entradas, saídas, clientes e vendas a prazo do seu espaço de estética. Simples, grátis e funciona offline."
        path="/"
      />
      <LandingHeader />
      <Hero />
      <FeatureCards />
    </div>
  );
}
