// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import db from '@/lib/db';
import { signSessionToken, SESSION_COOKIE_NAME } from '@/lib/auth';
import handler from '@/pages/api/categories/index';
import { mockReq, mockRes } from '../../../helpers/mockReqRes';

let user;
let otherUser;

beforeEach(async () => {
  user = await db.user.create({
    data: { businessName: 'Studio', email: `u-${Math.random()}@example.com`, passwordHash: 'x' },
  });
  otherUser = await db.user.create({
    data: { businessName: 'Outro', email: `u-${Math.random()}@example.com`, passwordHash: 'x' },
  });
});

afterEach(async () => {
  await db.category.deleteMany();
  await db.user.deleteMany();
});

function authedReq(overrides) {
  return mockReq({
    cookies: { [SESSION_COOKIE_NAME]: signSessionToken(user) },
    ...overrides,
  });
}

describe('GET /api/categories', () => {
  it('rejeita quando não autenticado', async () => {
    const res = mockRes();
    await handler(mockReq({ method: 'GET' }), res);
    expect(res.statusCode).toBe(401);
  });

  it('lista só as categorias do usuário autenticado', async () => {
    await db.category.create({ data: { userId: user.id, name: 'Manicure', type: 'entrada' } });
    await db.category.create({ data: { userId: otherUser.id, name: 'Aluguel', type: 'saida' } });

    const res = mockRes();
    await handler(authedReq({ method: 'GET' }), res);

    expect(res.statusCode).toBe(200);
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0].name).toBe('Manicure');
  });

  it('filtra por updatedAt quando "since" é informado', async () => {
    const old = await db.category.create({
      data: { userId: user.id, name: 'Antiga', type: 'entrada' },
    });
    await new Promise((resolve) => {
      setTimeout(resolve, 5);
    });
    const cursor = new Date().toISOString();
    await new Promise((resolve) => {
      setTimeout(resolve, 5);
    });
    await db.category.create({ data: { userId: user.id, name: 'Nova', type: 'entrada' } });

    const res = mockRes();
    await handler(authedReq({ method: 'GET', query: { since: cursor } }), res);

    const names = res.body.items.map((item) => item.name);
    expect(names).toContain('Nova');
    expect(names).not.toContain('Antiga');
    expect(old).toBeTruthy();
  });
});

describe('POST /api/categories', () => {
  it('cria uma categoria para o usuário autenticado', async () => {
    const res = mockRes();
    await handler(authedReq({ method: 'POST', body: { name: 'Massagem', type: 'entrada' } }), res);

    expect(res.statusCode).toBe(201);
    expect(res.body.item).toMatchObject({ name: 'Massagem', type: 'entrada', userId: user.id });
  });

  it('rejeita tipo inválido', async () => {
    const res = mockRes();
    await handler(authedReq({ method: 'POST', body: { name: 'X', type: 'invalido' } }), res);
    expect(res.statusCode).toBe(400);
  });

  it('é idempotente para o mesmo clientGeneratedId (retry após resposta perdida)', async () => {
    const body = { name: 'Massagem', type: 'entrada', clientGeneratedId: 'temp-uuid-1' };

    const first = mockRes();
    await handler(authedReq({ method: 'POST', body }), first);

    const second = mockRes();
    await handler(authedReq({ method: 'POST', body }), second);

    expect(second.body.item.id).toBe(first.body.item.id);
    expect(await db.category.count({ where: { userId: user.id } })).toBe(1);
  });
});
