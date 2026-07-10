import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { hasSession, getSessionUser } from '@/lib/session';
import AppShell from './AppShell';

export default function ProtectedPage({ children }) {
  const router = useRouter();
  const [user, setUser] = useState(null);

  useEffect(() => {
    if (!hasSession()) {
      router.replace('/login');
      return;
    }
    setUser(getSessionUser());
  }, [router]);

  if (!user) return null;

  return <AppShell businessName={user.businessName}>{children}</AppShell>;
}
