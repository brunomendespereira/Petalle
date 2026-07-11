import { useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import AuthLayout from '@/components/layout/AuthLayout';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import SEO from '@/components/seo/SEO';
import { saveSession } from '@/lib/session';
import { triggerSync } from '@/lib/offline/sync';
import styles from '@/components/layout/AuthLayout.module.css';

export default function Cadastro() {
  const router = useRouter();
  const [form, setForm] = useState({ businessName: '', email: '', password: '' });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    let response;
    try {
      response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
    } catch {
      setError('Sem conexão. Verifique sua internet e tente novamente.');
      setLoading(false);
      return;
    }

    try {
      const data = await response.json();

      if (!response.ok) {
        setError(data.error ?? 'Não foi possível criar a conta.');
        return;
      }

      saveSession(data.user);
      triggerSync();
      router.push('/bem-vindo');
    } catch {
      // A conexão funcionou (fetch não rejeitou); o problema foi processar
      // a resposta (ex.: erro 500 do servidor sem corpo JSON) — não é uma
      // falha de rede, então não usamos a mensagem "Sem conexão" aqui.
      setError('Não foi possível criar a conta. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout>
      <SEO title="Petalle — Criar conta" path="/cadastro" noindex />
      <h1>Criar conta</h1>
      {error && <p className={styles.error}>{error}</p>}
      <form onSubmit={handleSubmit}>
        <Input
          label="Nome do negócio"
          name="businessName"
          placeholder="Ex: Juliana Estética"
          value={form.businessName}
          onChange={handleChange}
          required
        />
        <Input
          label="E-mail"
          type="email"
          name="email"
          value={form.email}
          onChange={handleChange}
          required
        />
        <Input
          label="Senha"
          type="password"
          name="password"
          minLength={8}
          value={form.password}
          onChange={handleChange}
          required
        />
        <Button type="submit" fullWidth disabled={loading}>
          {loading ? 'Criando conta...' : 'Criar minha conta grátis'}
        </Button>
      </form>
      <p className={styles.footer}>
        Já tem conta? <Link href="/login">Entrar</Link>
      </p>
    </AuthLayout>
  );
}
