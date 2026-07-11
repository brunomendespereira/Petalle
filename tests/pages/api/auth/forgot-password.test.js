// @vitest-environment node
import { describe, it, expect, afterEach, vi } from 'vitest';
import db from '@/lib/db';

const sendPasswordResetEmail = vi.fn().mockResolvedValue({});
vi.mock('@/lib/email', () => ({
  sendPasswordResetEmail: (...args) => sendPasswordResetEmail(...args),
}));

const { default: handler, FORGOT_PASSWORD_LIMIT } = await import(
  '@/pages/api/auth/forgot-password'
);
const { mockReq, mockRes } = await import('../../../helpers/mockReqRes');

const GENERIC_MESSAGE = 'Se esse e-mail existir, enviaremos instruções de recuperação.';

afterEach(async () => {
  sendPasswordResetEmail.mockClear();
  await db.passwordReset.deleteMany();
  await db.user.deleteMany();
});

describe('POST /api/auth/forgot-password', () => {
  it('para e-mail existente, cria o token e envia o e-mail — mas responde de forma genérica', async () => {
    const user = await db.user.create({
      data: { businessName: 'Studio', email: 'existe@example.com', passwordHash: 'x' },
    });

    const res = mockRes();
    await handler(mockReq({ body: { email: 'existe@example.com' } }), res);

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe(GENERIC_MESSAGE);

    const resets = await db.passwordReset.findMany({ where: { userId: user.id } });
    expect(resets).toHaveLength(1);
    expect(sendPasswordResetEmail).toHaveBeenCalledTimes(1);
    expect(sendPasswordResetEmail.mock.calls[0][0].to).toBe('existe@example.com');
  });

  it('para e-mail inexistente, responde igual mas não cria token nem envia e-mail', async () => {
    const res = mockRes();
    await handler(mockReq({ body: { email: 'nao-existe@example.com' } }), res);

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe(GENERIC_MESSAGE);
    expect(sendPasswordResetEmail).not.toHaveBeenCalled();
  });

  it('responde 200 genérico mesmo quando o envio de e-mail falha (ex.: RESEND_API_KEY ausente)', async () => {
    const user = await db.user.create({
      data: { businessName: 'Studio', email: 'falha-envio@example.com', passwordHash: 'x' },
    });
    sendPasswordResetEmail.mockRejectedValueOnce(new Error('Missing API key'));

    const res = mockRes();
    await handler(mockReq({ body: { email: 'falha-envio@example.com' } }), res);

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe(GENERIC_MESSAGE);

    const resets = await db.passwordReset.findMany({ where: { userId: user.id } });
    expect(resets).toHaveLength(1);
  });

  it('rejeita quando o e-mail não é enviado no corpo', async () => {
    const res = mockRes();
    await handler(mockReq({ body: {} }), res);

    expect(res.statusCode).toBe(400);
  });

  it('aplica rate limit por e-mail, sem deixar de responder genericamente', async () => {
    await db.user.create({
      data: { businessName: 'Studio', email: 'limite@example.com', passwordHash: 'x' },
    });

    for (let i = 0; i < FORGOT_PASSWORD_LIMIT.limit; i += 1) {
      const res = mockRes();
      // eslint-disable-next-line no-await-in-loop
      await handler(mockReq({ body: { email: 'limite@example.com' } }), res);
      expect(res.statusCode).toBe(200);
    }

    expect(sendPasswordResetEmail).toHaveBeenCalledTimes(FORGOT_PASSWORD_LIMIT.limit);

    const res = mockRes();
    await handler(mockReq({ body: { email: 'limite@example.com' } }), res);

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe(GENERIC_MESSAGE);
    expect(sendPasswordResetEmail).toHaveBeenCalledTimes(FORGOT_PASSWORD_LIMIT.limit);
  });
});
