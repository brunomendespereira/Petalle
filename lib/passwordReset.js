import db from '@/lib/db';
import { generateResetToken, hashToken } from '@/lib/auth';

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hora

export async function createPasswordResetToken(userId) {
  await db.passwordReset.updateMany({
    where: { userId, used: false },
    data: { used: true },
  });

  const { token, tokenHash } = generateResetToken();

  await db.passwordReset.create({
    data: {
      userId,
      tokenHash,
      expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS),
    },
  });

  return { token };
}

export async function consumePasswordResetToken(token) {
  const record = await db.passwordReset.findUnique({
    where: { tokenHash: hashToken(token) },
  });

  if (!record || record.used || record.expiresAt < new Date()) {
    return null;
  }

  await db.passwordReset.update({
    where: { id: record.id },
    data: { used: true },
  });

  return record.userId;
}
