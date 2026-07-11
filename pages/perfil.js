import { useState } from 'react';
import ProtectedPage from '@/components/layout/ProtectedPage';
import Card from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import ErrorBanner from '@/components/ui/ErrorBanner';
import SuccessBanner from '@/components/ui/SuccessBanner';
import { getSessionUser, saveSession } from '@/lib/session';
import SEO from '@/components/seo/SEO';

function PerfilContent() {
  const sessionUser = getSessionUser();
  const [businessName, setBusinessName] = useState(sessionUser.businessName);
  const [email, setEmail] = useState(sessionUser.email);
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);
    setSuccess(false);
    setLoading(true);

    try {
      const response = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ businessName, email, ...(password ? { password } : {}) }),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.error ?? 'Não foi possível salvar as alterações.');
        return;
      }

      saveSession(data.user);
      setPassword('');
      setSuccess(true);
    } catch {
      setError('Sem conexão — a edição de perfil precisa de internet. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card title="Meus dados">
      <ErrorBanner>{error}</ErrorBanner>
      <SuccessBanner>{success ? 'Alterações salvas.' : null}</SuccessBanner>
      <form onSubmit={handleSubmit}>
        <Input
          label="Nome do negócio"
          name="businessName"
          value={businessName}
          onChange={(event) => setBusinessName(event.target.value)}
          required
        />
        <Input
          label="E-mail"
          type="email"
          name="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <Input
          label="Nova senha"
          type="password"
          name="password"
          placeholder="Deixe em branco para manter"
          minLength={8}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Button type="submit" fullWidth disabled={loading}>
          {loading ? 'Salvando...' : 'Salvar alterações'}
        </Button>
      </form>
    </Card>
  );
}

export default function Perfil() {
  return (
    <>
      <SEO title="Perfil — Petalle" path="/perfil" noindex />
      <ProtectedPage>
        <PerfilContent />
      </ProtectedPage>
    </>
  );
}
