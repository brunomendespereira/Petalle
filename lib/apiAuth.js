import { getUserIdFromRequest } from '@/lib/auth';

export function requireUserId(req, res) {
  const userId = getUserIdFromRequest(req);
  if (!userId) {
    res.status(401).json({ error: 'Não autenticado' });
    return null;
  }
  return userId;
}
