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

  // `user` é passado para os filhos via render-prop (em vez de cada tela
  // chamar getSessionUser() sozinha) para ficar estável durante toda a
  // vida do componente. Se uma tela lesse a sessão a cada render, o
  // logout (que limpa o Dexie e o localStorage) dispararia um re-render
  // reativo do useLiveQuery com getSessionUser() já retornando null,
  // lançando uma exceção em loop até estourar a memória da aba.
  return <AppShell businessName={user.businessName}>{children(user)}</AppShell>;
}
