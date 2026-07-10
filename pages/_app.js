import { useEffect } from 'react';
import '@/styles/globals.css';
import { startSyncEngine } from '@/lib/offline/sync';

export default function App({ Component, pageProps }) {
  useEffect(() => {
    const stop = startSyncEngine();
    return () => stop?.();
  }, []);

  return <Component {...pageProps} />;
}
