// @vitest-environment node
import { describe, it, expect } from 'vitest';
import handler from '@/pages/api/auth/logout';
import { mockReq, mockRes } from '../../../helpers/mockReqRes';

describe('POST /api/auth/logout', () => {
  it('expira o cookie de sessão', async () => {
    const res = mockRes();
    await handler(mockReq({}), res);

    expect(res.statusCode).toBe(200);
    expect(res.getHeader('Set-Cookie')).toContain('Max-Age=0');
  });
});
