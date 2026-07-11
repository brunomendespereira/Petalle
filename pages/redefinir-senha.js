import { useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import AuthLayout from '@/components/layout/AuthLayout';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import SEO from '@/components/seo/SEO';
import styles from '@/components/layout/AuthLayout.module.css';

export default function RedefinirSenha() {
  const router = useRouter();
  const { token } = router.query;
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.error ?? 'Não foi possível redefinir a senha.');
        return;
      }

      setDone(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout>
      <SEO title="Petalle — Definir nova senha" path="/redefinir-senha" noindex />
      <h1>Definir nova senha</h1>
      {error && <p className={styles.error}>{error}</p>}
      {done ? (
        <>
          <p className={styles.success}>Senha atualizada. Você já pode entrar.</p>
          <Link href="/login">
            <Button fullWidth>Ir para o login</Button>
          </Link>
        </>
      ) : (
        <form onSubmit={handleSubmit}>
          <Input
            label="Nova senha"
            type="password"
            name="password"
            minLength={8}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          <Button type="submit" fullWidth disabled={loading || !token}>
            {loading ? 'Salvando...' : 'Salvar nova senha'}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
