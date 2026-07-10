import { clearSessionCookie } from '@/lib/auth';

export default function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Método não permitido' });
    return;
  }

  clearSessionCookie(res);
  res.status(200).json({ ok: true });
}
