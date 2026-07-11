import db from '@/lib/db';
import { requireUserId } from '@/lib/apiAuth';
import { parseLocalDate } from '@/lib/dates';
import { findExistingByClientGeneratedId } from '@/lib/idempotentCreate';

export default async function handler(req, res) {
  const userId = requireUserId(req, res);
  if (!userId) return;

  if (req.method === 'GET') {
    const { since } = req.query ?? {};
    const items = await db.creditSale.findMany({
      where: { userId, ...(since ? { updatedAt: { gt: new Date(since) } } : {}) },
      orderBy: { updatedAt: 'asc' },
    });
    res.status(200).json({ items });
    return;
  }

  if (req.method === 'POST') {
    const { clientId, description, value, dueDate, clientGeneratedId } = req.body ?? {};

    if (!clientId || !description || typeof value !== 'number' || !dueDate) {
      res.status(400).json({ error: 'Cliente, descrição, valor e vencimento são obrigatórios' });
      return;
    }

    const client = await db.client.findUnique({ where: { id: clientId } });
    if (!client || client.userId !== userId) {
      res.status(400).json({ error: 'Cliente inválido' });
      return;
    }

    const existing = await findExistingByClientGeneratedId(db.creditSale, userId, clientGeneratedId);
    if (existing) {
      res.status(200).json({ item: existing });
      return;
    }

    const item = await db.creditSale.create({
      data: {
        userId,
        clientId,
        description,
        value,
        dueDate: parseLocalDate(dueDate),
        clientGeneratedId: clientGeneratedId || null,
      },
    });
    res.status(201).json({ item });
    return;
  }

  res.status(405).json({ error: 'Método não permitido' });
}
