// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import db from '@/lib/db';
import { signSessionToken, SESSION_COOKIE_NAME } from '@/lib/auth';
import handler from '@/pages/api/credit-sales/index';
import { mockReq, mockRes } from '../../../helpers/mockReqRes';

let user;
let client;
let category;

beforeEach(async () => {
  user = await db.user.create({
    data: { businessName: 'Studio', email: `u-${Math.random()}@example.com`, passwordHash: 'x' },
  });
  client = await db.client.create({ data: { userId: user.id, name: 'Camila Souza' } });
  category = await db.category.create({ data: { userId: user.id, name: 'Manicure', type: 'entrada' } });
});

afterEach(async () => {
  await db.creditSale.deleteMany();
  await db.category.deleteMany();
  await db.client.deleteMany();
  await db.user.deleteMany();
});

function authedReq(overrides) {
  return mockReq({ cookies: { [SESSION_COOKIE_NAME]: signSessionToken(user) }, ...overrides });
}

describe('GET /api/credit-sales', () => {
  it('lista as vendas a prazo do usuário autenticado', async () => {
    await db.creditSale.create({
      data: { userId: user.id, clientId: client.id, description: 'Unhas', value: 80, dueDate: new Date() },
    });

    const res = mockRes();
    await handler(authedReq({ method: 'GET' }), res);

    expect(res.body.items).toHaveLength(1);
  });
});

describe('POST /api/credit-sales', () => {
  it('cria uma venda a prazo pendente', async () => {
    const res = mockRes();
    await handler(
      authedReq({
        method: 'POST',
        body: { clientId: client.id, description: 'Design de sobrancelha', value: 65, dueDate: '2026-07-20' },
      }),
      res
    );

    expect(res.statusCode).toBe(201);
    expect(res.body.item).toMatchObject({ status: 'pendente', value: 65 });
    // Regressão do bug relatado: o vencimento persistido precisa ser sempre
    // o mesmo instante UTC para a data enviada, não importa o fuso da
    // máquina que roda o servidor — senão o dia se perde ao reconstruir a
    // data no cliente (ver lib/dates.js).
    expect(res.body.item.dueDate.toISOString()).toBe('2026-07-20T00:00:00.000Z');
  });

  it('cria uma venda a prazo vinculada a uma categoria de entrada do próprio usuário', async () => {
    const res = mockRes();
    await handler(
      authedReq({
        method: 'POST',
        body: {
          clientId: client.id,
          categoryId: category.id,
          description: 'Design de sobrancelha',
          value: 65,
          dueDate: '2026-07-20',
        },
      }),
      res
    );

    expect(res.statusCode).toBe(201);
    expect(res.body.item.categoryId).toBe(category.id);
  });

  it('rejeita categoria de outro usuário', async () => {
    const otherUser = await db.user.create({
      data: { businessName: 'Outro', email: `u-${Math.random()}@example.com`, passwordHash: 'x' },
    });
    const otherCategory = await db.category.create({
      data: { userId: otherUser.id, name: 'Aluguel', type: 'entrada' },
    });

    const res = mockRes();
    await handler(
      authedReq({
        method: 'POST',
        body: {
          clientId: client.id,
          categoryId: otherCategory.id,
          description: 'X',
          value: 10,
          dueDate: '2026-07-20',
        },
      }),
      res
    );

    expect(res.statusCode).toBe(400);
  });

  it('rejeita categoria do tipo saída (venda a prazo é sempre receita)', async () => {
    const saidaCategory = await db.category.create({
      data: { userId: user.id, name: 'Aluguel', type: 'saida' },
    });

    const res = mockRes();
    await handler(
      authedReq({
        method: 'POST',
        body: {
          clientId: client.id,
          categoryId: saidaCategory.id,
          description: 'X',
          value: 10,
          dueDate: '2026-07-20',
        },
      }),
      res
    );

    expect(res.statusCode).toBe(400);
  });

  it('rejeita cliente de outro usuário', async () => {
    const otherUser = await db.user.create({
      data: { businessName: 'Outro', email: `u-${Math.random()}@example.com`, passwordHash: 'x' },
    });
    const otherClient = await db.client.create({ data: { userId: otherUser.id, name: 'X' } });

    const res = mockRes();
    await handler(
      authedReq({
        method: 'POST',
        body: { clientId: otherClient.id, description: 'X', value: 10, dueDate: '2026-07-20' },
      }),
      res
    );

    expect(res.statusCode).toBe(400);
  });

  it('é idempotente para o mesmo clientGeneratedId (retry após resposta perdida)', async () => {
    const body = {
      clientId: client.id,
      description: 'Design de sobrancelha',
      value: 65,
      dueDate: '2026-07-20',
      clientGeneratedId: 'temp-uuid-1',
    };

    const first = mockRes();
    await handler(authedReq({ method: 'POST', body }), first);

    const second = mockRes();
    await handler(authedReq({ method: 'POST', body }), second);

    expect(second.body.item.id).toBe(first.body.item.id);
    expect(await db.creditSale.count({ where: { userId: user.id } })).toBe(1);
  });
});
