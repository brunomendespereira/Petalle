import { useEffect } from 'react';
import Head from 'next/head';
import '@/styles/globals.css';
import { startSyncEngine } from '@/lib/offline/sync';

export default function App({ Component, pageProps }) {
  useEffect(() => {
    const stop = startSyncEngine();
    return () => stop?.();
  }, []);

  return (
    <>
      <Head>
        {/* maximum-scale=1 + user-scalable=no desabilitam o pinch-zoom no PWA
            instalado (iOS só respeita em modo standalone, que é o caso). */}
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover"
        />
      </Head>
      <Component {...pageProps} />
    </>
  );
}
