import db from '@/lib/db';
import { requireUserId } from '@/lib/apiAuth';

async function findOwnedCategory(userId, id) {
  const category = await db.category.findUnique({ where: { id } });
  return category && category.userId === userId ? category : null;
}

export default async function handler(req, res) {
  const userId = requireUserId(req, res);
  if (!userId) return;

  const { id } = req.query;
  const category = await findOwnedCategory(userId, id);
  if (!category) {
    res.status(404).json({ error: 'Categoria não encontrada' });
    return;
  }

  if (req.method === 'PUT') {
    const { name, type } = req.body ?? {};
    const item = await db.category.update({
      where: { id },
      data: { ...(name ? { name } : {}), ...(type ? { type } : {}) },
    });
    res.status(200).json({ item });
    return;
  }

  if (req.method === 'DELETE') {
    const [cashEntryCount, creditSaleCount] = await Promise.all([
      db.cashEntry.count({ where: { categoryId: id } }),
      db.creditSale.count({ where: { categoryId: id } }),
    ]);
    if (cashEntryCount > 0 || creditSaleCount > 0) {
      res.status(409).json({ error: 'Categoria em uso por lançamentos existentes' });
      return;
    }

    await db.category.delete({ where: { id } });
    res.status(200).json({ ok: true });
    return;
  }

  res.status(405).json({ error: 'Método não permitido' });
}
