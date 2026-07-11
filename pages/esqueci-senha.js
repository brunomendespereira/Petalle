import { useState } from 'react';
import Link from 'next/link';
import AuthLayout from '@/components/layout/AuthLayout';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import SEO from '@/components/seo/SEO';
import styles from '@/components/layout/AuthLayout.module.css';

export default function EsqueciSenha() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      setSent(true);
    } catch {
      setError('Sem conexão. Verifique sua internet e tente novamente.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout>
      <SEO title="Petalle — Esqueci minha senha" path="/esqueci-senha" noindex />
      <h1>Esqueci minha senha</h1>
      {error && <p className={styles.error}>{error}</p>}
      {sent ? (
        <p className={styles.success}>
          Se esse e-mail existir, enviamos instruções de recuperação. Confira sua caixa de
          entrada.
        </p>
      ) : (
        <form onSubmit={handleSubmit}>
          <Input
            label="E-mail"
            type="email"
            name="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <Button type="submit" fullWidth disabled={loading}>
            {loading ? 'Enviando...' : 'Enviar link de recuperação'}
          </Button>
        </form>
      )}
      <p className={styles.footer}>
        <Link href="/login">Voltar para o login</Link>
      </p>
    </AuthLayout>
  );
}
