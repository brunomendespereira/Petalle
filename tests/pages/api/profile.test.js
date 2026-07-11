// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import db from '@/lib/db';
import { signSessionToken, SESSION_COOKIE_NAME, verifyPassword } from '@/lib/auth';
import handler from '@/pages/api/profile';
import { mockReq, mockRes } from '../../helpers/mockReqRes';

let user;

beforeEach(async () => {
  user = await db.user.create({
    data: {
      businessName: 'Studio',
      email: `u-${Math.random()}@example.com`,
      passwordHash: 'x',
    },
  });
});

afterEach(async () => {
  await db.user.deleteMany();
});

function authedReq(overrides) {
  return mockReq({ cookies: { [SESSION_COOKIE_NAME]: signSessionToken(user) }, ...overrides });
}

describe('PUT /api/profile', () => {
  it('atualiza o nome do negócio', async () => {
    const res = mockRes();
    await handler(authedReq({ method: 'PUT', body: { businessName: 'Juliana Estética' } }), res);

    expect(res.statusCode).toBe(200);
    expect(res.body.user.businessName).toBe('Juliana Estética');
  });

  it('atualiza a senha quando informada', async () => {
    const res = mockRes();
    await handler(authedReq({ method: 'PUT', body: { password: 'novaSenha123' } }), res);

    expect(res.statusCode).toBe(200);
    const updated = await db.user.findUnique({ where: { id: user.id } });
    await expect(verifyPassword('novaSenha123', updated.passwordHash)).resolves.toBe(true);
  });

  it('rejeita e-mail já usado por outra conta', async () => {
    const other = await db.user.create({
      data: { businessName: 'Outro', email: `outro-${Math.random()}@example.com`, passwordHash: 'x' },
    });

    const res = mockRes();
    await handler(authedReq({ method: 'PUT', body: { email: other.email } }), res);

    expect(res.statusCode).toBe(409);
  });

  it('nunca retorna o passwordHash', async () => {
    const res = mockRes();
    await handler(authedReq({ method: 'PUT', body: { businessName: 'X' } }), res);

    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('rejeita quando não autenticado', async () => {
    const res = mockRes();
    await handler(mockReq({ method: 'PUT', cookies: {}, body: {} }), res);
    expect(res.statusCode).toBe(401);
  });
});
