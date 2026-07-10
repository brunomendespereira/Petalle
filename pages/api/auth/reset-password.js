import db from '@/lib/db';
import { hashPassword } from '@/lib/auth';
import { consumePasswordResetToken } from '@/lib/passwordReset';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Método não permitido' });
    return;
  }

  const { token, password } = req.body ?? {};

  if (!token || !password) {
    res.status(400).json({ error: 'Token e nova senha são obrigatórios' });
    return;
  }

  const userId = await consumePasswordResetToken(token);

  if (!userId) {
    res.status(400).json({ error: 'Link inválido ou expirado' });
    return;
  }

  await db.user.update({
    where: { id: userId },
    data: { passwordHash: await hashPassword(password) },
  });

  res.status(200).json({ ok: true });
}
