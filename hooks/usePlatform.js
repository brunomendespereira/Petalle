import { useEffect, useState } from 'react';
import { detectPlatform } from '@/lib/platform';

export function usePlatform() {
  const [platform, setPlatform] = useState({ os: 'desktop', isStandalone: false });
  const [deferredPrompt, setDeferredPrompt] = useState(null);

  useEffect(() => {
    setPlatform(
      detectPlatform({
        userAgent: navigator.userAgent,
        platform: navigator.platform,
        maxTouchPoints: navigator.maxTouchPoints,
        matchesStandaloneDisplayMode: window.matchMedia('(display-mode: standalone)').matches,
        navigatorStandalone: navigator.standalone === true,
      })
    );

    function handleBeforeInstallPrompt(event) {
      event.preventDefault();
      setDeferredPrompt(event);
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  }, []);

  async function promptInstall() {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  }

  return { ...platform, canPromptInstall: Boolean(deferredPrompt), promptInstall };
}
