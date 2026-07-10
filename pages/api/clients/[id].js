import db from '@/lib/db';
import { requireUserId } from '@/lib/apiAuth';

async function findOwnedClient(userId, id) {
  const client = await db.client.findUnique({ where: { id } });
  return client && client.userId === userId ? client : null;
}

export default async function handler(req, res) {
  const userId = requireUserId(req, res);
  if (!userId) return;

  const { id } = req.query;
  const client = await findOwnedClient(userId, id);
  if (!client) {
    res.status(404).json({ error: 'Cliente não encontrado' });
    return;
  }

  if (req.method === 'PUT') {
    const { name, phone } = req.body ?? {};
    const item = await db.client.update({
      where: { id },
      data: { ...(name ? { name } : {}), ...(phone !== undefined ? { phone: phone || null } : {}) },
    });
    res.status(200).json({ item });
    return;
  }

  if (req.method === 'DELETE') {
    try {
      await db.client.delete({ where: { id } });
      res.status(200).json({ ok: true });
    } catch {
      res.status(409).json({
        error: 'Não é possível excluir um cliente com lançamentos ou vendas a prazo vinculados',
      });
    }
    return;
  }

  res.status(405).json({ error: 'Método não permitido' });
}
