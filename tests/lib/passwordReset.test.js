// @vitest-environment node
import { describe, it, expect, afterEach } from 'vitest';
import db from '@/lib/db';
import { hashToken } from '@/lib/auth';
import { createPasswordResetToken, consumePasswordResetToken } from '@/lib/passwordReset';

async function createUser() {
  return db.user.create({
    data: {
      businessName: 'Studio Teste',
      email: `user-${Math.random()}@example.com`,
      passwordHash: 'hash',
    },
  });
}

afterEach(async () => {
  await db.passwordReset.deleteMany();
  await db.user.deleteMany();
});

describe('createPasswordResetToken', () => {
  it('salva só o hash do token no banco, nunca o token puro', async () => {
    const user = await createUser();
    const { token } = await createPasswordResetToken(user.id);

    const record = await db.passwordReset.findFirst({ where: { userId: user.id } });
    expect(record.tokenHash).toBe(hashToken(token));
    expect(record.tokenHash).not.toBe(token);
    expect(record.used).toBe(false);
  });

  it('invalida tokens pendentes anteriores do mesmo usuário', async () => {
    const user = await createUser();
    const first = await createPasswordResetToken(user.id);
    await createPasswordResetToken(user.id);

    const firstRecord = await db.passwordReset.findFirst({
      where: { tokenHash: hashToken(first.token) },
    });
    expect(firstRecord.used).toBe(true);
  });
});

describe('consumePasswordResetToken', () => {
  it('retorna o userId para um token válido e marca como usado', async () => {
    const user = await createUser();
    const { token } = await createPasswordResetToken(user.id);

    const userId = await consumePasswordResetToken(token);
    expect(userId).toBe(user.id);

    const record = await db.passwordReset.findFirst({ where: { userId: user.id } });
    expect(record.used).toBe(true);
  });

  it('retorna null para token inexistente', async () => {
    expect(await consumePasswordResetToken('token-que-nao-existe')).toBeNull();
  });

  it('retorna null para token já usado', async () => {
    const user = await createUser();
    const { token } = await createPasswordResetToken(user.id);
    await consumePasswordResetToken(token);

    expect(await consumePasswordResetToken(token)).toBeNull();
  });

  it('retorna null para token expirado', async () => {
    const user = await createUser();
    const { token } = await createPasswordResetToken(user.id);
    await db.passwordReset.update({
      where: { tokenHash: hashToken(token) },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });

    expect(await consumePasswordResetToken(token)).toBeNull();
  });
});
