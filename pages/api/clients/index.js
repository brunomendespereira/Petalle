import db from '@/lib/db';
import { requireUserId } from '@/lib/apiAuth';

export default async function handler(req, res) {
  const userId = requireUserId(req, res);
  if (!userId) return;

  if (req.method === 'GET') {
    const { since } = req.query ?? {};
    const items = await db.client.findMany({
      where: { userId, ...(since ? { updatedAt: { gt: new Date(since) } } : {}) },
      orderBy: { updatedAt: 'asc' },
    });
    res.status(200).json({ items });
    return;
  }

  if (req.method === 'POST') {
    const { name, phone } = req.body ?? {};
    if (!name) {
      res.status(400).json({ error: 'Nome é obrigatório' });
      return;
    }

    const item = await db.client.create({ data: { userId, name, phone: phone || null } });
    res.status(201).json({ item });
    return;
  }

  res.status(405).json({ error: 'Método não permitido' });
}
