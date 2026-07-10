// @vitest-environment node
import { describe, it, expect, afterEach } from 'vitest';
import db from '@/lib/db';
import { verifyPassword } from '@/lib/auth';
import { createPasswordResetToken } from '@/lib/passwordReset';
import handler from '@/pages/api/auth/reset-password';
import { mockReq, mockRes } from '../../../helpers/mockReqRes';

afterEach(async () => {
  await db.passwordReset.deleteMany();
  await db.user.deleteMany();
});

describe('POST /api/auth/reset-password', () => {
  it('atualiza a senha com um token válido e o marca como usado', async () => {
    const user = await db.user.create({
      data: { businessName: 'Studio', email: 'reset@example.com', passwordHash: 'antiga' },
    });
    const { token } = await createPasswordResetToken(user.id);

    const res = mockRes();
    await handler(mockReq({ body: { token, password: 'novaSenha123' } }), res);

    expect(res.statusCode).toBe(200);

    const updated = await db.user.findUnique({ where: { id: user.id } });
    await expect(verifyPassword('novaSenha123', updated.passwordHash)).resolves.toBe(true);
  });

  it('rejeita token inválido', async () => {
    const res = mockRes();
    await handler(mockReq({ body: { token: 'invalido', password: 'novaSenha123' } }), res);

    expect(res.statusCode).toBe(400);
  });

  it('rejeita quando faltam campos', async () => {
    const res = mockRes();
    await handler(mockReq({ body: { token: 'algo' } }), res);

    expect(res.statusCode).toBe(400);
  });

  it('token usado uma vez não funciona de novo', async () => {
    const user = await db.user.create({
      data: { businessName: 'Studio', email: 'reset2@example.com', passwordHash: 'antiga' },
    });
    const { token } = await createPasswordResetToken(user.id);

    await handler(mockReq({ body: { token, password: 'novaSenha123' } }), mockRes());

    const res = mockRes();
    await handler(mockReq({ body: { token, password: 'outraSenha456' } }), res);

    expect(res.statusCode).toBe(400);
  });
});
