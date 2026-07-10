// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import db from '@/lib/db';
import { signSessionToken, SESSION_COOKIE_NAME } from '@/lib/auth';
import handler from '@/pages/api/clients/[id]';
import { mockReq, mockRes } from '../../../helpers/mockReqRes';

let user;
let client;

beforeEach(async () => {
  user = await db.user.create({
    data: { businessName: 'Studio', email: `u-${Math.random()}@example.com`, passwordHash: 'x' },
  });
  client = await db.client.create({ data: { userId: user.id, name: 'Camila Souza' } });
});

afterEach(async () => {
  await db.creditSale.deleteMany();
  await db.cashEntry.deleteMany();
  await db.client.deleteMany();
  await db.user.deleteMany();
});

function authedReq(overrides) {
  return mockReq({
    cookies: { [SESSION_COOKIE_NAME]: signSessionToken(user) },
    query: { id: client.id },
    ...overrides,
  });
}

describe('PUT /api/clients/[id]', () => {
  it('atualiza o telefone do cliente', async () => {
    const res = mockRes();
    await handler(authedReq({ method: 'PUT', body: { phone: '11888887777' } }), res);

    expect(res.statusCode).toBe(200);
    expect(res.body.item.phone).toBe('11888887777');
  });
});

describe('DELETE /api/clients/[id]', () => {
  it('exclui um cliente sem vínculos', async () => {
    const res = mockRes();
    await handler(authedReq({ method: 'DELETE' }), res);

    expect(res.statusCode).toBe(200);
  });

  it('bloqueia exclusão de cliente com vendas a prazo vinculadas', async () => {
    await db.creditSale.create({
      data: {
        userId: user.id,
        clientId: client.id,
        description: 'Pacote unhas',
        value: 100,
        dueDate: new Date(),
      },
    });

    const res = mockRes();
    await handler(authedReq({ method: 'DELETE' }), res);

    expect(res.statusCode).toBe(409);
    expect(await db.client.findUnique({ where: { id: client.id } })).not.toBeNull();
  });
});
