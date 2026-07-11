import db from '@/lib/db';
import { requireUserId } from '@/lib/apiAuth';
import { hashPassword } from '@/lib/auth';

export default async function handler(req, res) {
  const userId = requireUserId(req, res);
  if (!userId) return;

  if (req.method !== 'PUT') {
    res.status(405).json({ error: 'Método não permitido' });
    return;
  }

  const { businessName, email, password } = req.body ?? {};

  if (email) {
    const existing = await db.user.findUnique({ where: { email } });
    if (existing && existing.id !== userId) {
      res.status(409).json({ error: 'Já existe uma conta com esse e-mail' });
      return;
    }
  }

  const user = await db.user.update({
    where: { id: userId },
    data: {
      ...(businessName ? { businessName } : {}),
      ...(email ? { email } : {}),
      ...(password ? { passwordHash: await hashPassword(password) } : {}),
    },
  });

  res.status(200).json({
    user: { id: user.id, businessName: user.businessName, email: user.email },
  });
}
