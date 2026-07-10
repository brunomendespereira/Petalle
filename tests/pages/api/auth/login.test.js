// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import db from '@/lib/db';
import { hashPassword, verifySessionToken, SESSION_COOKIE_NAME } from '@/lib/auth';
import handler from '@/pages/api/auth/login';
import { mockReq, mockRes } from '../../../helpers/mockReqRes';

let user;

beforeEach(async () => {
  user = await db.user.create({
    data: {
      businessName: 'Juliana Estética',
      email: 'juliana@example.com',
      passwordHash: await hashPassword('senhaSegura123'),
    },
  });
});

afterEach(async () => {
  await db.user.deleteMany();
});

describe('POST /api/auth/login', () => {
  it('autentica com credenciais corretas e define o cookie de sessão', async () => {
    const res = mockRes();
    await handler(
      mockReq({ body: { email: 'juliana@example.com', password: 'senhaSegura123' } }),
      res
    );

    expect(res.statusCode).toBe(200);
    expect(res.body.user.email).toBe('juliana@example.com');

    const cookie = res.getHeader('Set-Cookie');
    const token = cookie.split(`${SESSION_COOKIE_NAME}=`)[1].split(';')[0];
    expect(verifySessionToken(token).sub).toBe(user.id);
  });

  it('rejeita senha incorreta com mensagem genérica', async () => {
    const res = mockRes();
    await handler(
      mockReq({ body: { email: 'juliana@example.com', password: 'senhaErrada' } }),
      res
    );

    expect(res.statusCode).toBe(401);
    expect(res.body.error).toBe('E-mail ou senha inválidos');
  });

  it('rejeita e-mail inexistente com a mesma mensagem genérica', async () => {
    const res = mockRes();
    await handler(
      mockReq({ body: { email: 'nao-existe@example.com', password: 'qualquer' } }),
      res
    );

    expect(res.statusCode).toBe(401);
    expect(res.body.error).toBe('E-mail ou senha inválidos');
  });
});
