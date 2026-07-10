import db from '@/lib/db';
import { verifyPassword, signSessionToken, setSessionCookie } from '@/lib/auth';

const INVALID_CREDENTIALS_MESSAGE = 'E-mail ou senha inválidos';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Método não permitido' });
    return;
  }

  const { email, password } = req.body ?? {};

  if (!email || !password) {
    res.status(400).json({ error: INVALID_CREDENTIALS_MESSAGE });
    return;
  }

  const user = await db.user.findUnique({ where: { email } });
  const passwordMatches = user ? await verifyPassword(password, user.passwordHash) : false;

  if (!user || !passwordMatches) {
    res.status(401).json({ error: INVALID_CREDENTIALS_MESSAGE });
    return;
  }

  setSessionCookie(res, signSessionToken(user));

  res.status(200).json({
    user: { id: user.id, businessName: user.businessName, email: user.email },
  });
}
