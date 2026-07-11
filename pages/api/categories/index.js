import db from '@/lib/db';
import { requireUserId } from '@/lib/apiAuth';
import { createIdempotent } from '@/lib/idempotentCreate';

export default async function handler(req, res) {
  const userId = requireUserId(req, res);
  if (!userId) return;

  if (req.method === 'GET') {
    const { since } = req.query ?? {};
    const items = await db.category.findMany({
      where: { userId, ...(since ? { updatedAt: { gt: new Date(since) } } : {}) },
      orderBy: { updatedAt: 'asc' },
    });
    res.status(200).json({ items });
    return;
  }

  if (req.method === 'POST') {
    const { name, type, clientGeneratedId } = req.body ?? {};
    if (!name || !['entrada', 'saida'].includes(type)) {
      res.status(400).json({ error: 'Nome e tipo (entrada/saida) são obrigatórios' });
      return;
    }

    const { item, created } = await createIdempotent(db.category, {
      userId,
      clientGeneratedId,
      data: { userId, name, type },
    });
    res.status(created ? 201 : 200).json({ item });
    return;
  }

  res.status(405).json({ error: 'Método não permitido' });
}
