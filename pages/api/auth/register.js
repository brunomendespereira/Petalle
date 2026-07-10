import db from '@/lib/db';
import { hashPassword, signSessionToken, setSessionCookie } from '@/lib/auth';
import { seedDefaultCategories } from '@/lib/categories';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Método não permitido' });
    return;
  }

  const { businessName, email, password } = req.body ?? {};

  if (!businessName || !email || !password) {
    res.status(400).json({ error: 'Nome do negócio, e-mail e senha são obrigatórios' });
    return;
  }

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    res.status(409).json({ error: 'Já existe uma conta com esse e-mail' });
    return;
  }

  const passwordHash = await hashPassword(password);
  const user = await db.user.create({
    data: { businessName, email, passwordHash },
  });

  await seedDefaultCategories(user.id);

  setSessionCookie(res, signSessionToken(user));

  res.status(201).json({
    user: { id: user.id, businessName: user.businessName, email: user.email },
  });
}
