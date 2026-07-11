import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import InstallTutorial from '@/components/install/InstallTutorial';
import { usePlatform } from '@/hooks/usePlatform';
import { hasSession, hasSeenInstallTutorial, markInstallTutorialSeen } from '@/lib/session';

export default function BemVindo() {
  const router = useRouter();
  const { os, isStandalone, canPromptInstall, promptInstall } = usePlatform();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!hasSession()) {
      router.replace('/login');
      return;
    }
    if (isStandalone || hasSeenInstallTutorial()) {
      router.replace('/caixa');
      return;
    }
    setReady(true);
  }, [isStandalone, router]);

  function handleContinue() {
    markInstallTutorialSeen();
    router.push('/caixa');
  }

  if (!ready) return null;

  return (
    <InstallTutorial
      os={os}
      canPromptInstall={canPromptInstall}
      promptInstall={async () => {
        await promptInstall();
        handleContinue();
      }}
      onSkip={handleContinue}
    />
  );
}
