import { useEffect } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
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
      <Head>
        <title>Petalle — controle de caixa para estética</title>
      </Head>
      <LandingHeader />
      <Hero />
      <FeatureCards />
    </div>
  );
}
