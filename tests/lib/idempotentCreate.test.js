import { describe, it, expect, vi } from 'vitest';
import { createIdempotent } from '@/lib/idempotentCreate';

function fakeModel({ createImpl, findUniqueImpl }) {
  return {
    create: vi.fn(createImpl),
    findUnique: vi.fn(findUniqueImpl ?? (async () => null)),
  };
}

describe('createIdempotent', () => {
  it('sem clientGeneratedId, cria direto e nunca consulta existência', async () => {
    const model = fakeModel({ createImpl: async ({ data }) => ({ id: 'r1', ...data }) });

    const result = await createIdempotent(model, {
      userId: 'u1',
      clientGeneratedId: undefined,
      data: { name: 'Camila' },
    });

    expect(result).toEqual({ item: { id: 'r1', name: 'Camila' }, created: true });
    expect(model.findUnique).not.toHaveBeenCalled();
  });

  it('com clientGeneratedId, cria e retorna created: true no caminho comum (sem conflito)', async () => {
    const model = fakeModel({
      createImpl: async ({ data }) => ({ id: 'r1', ...data }),
    });

    const result = await createIdempotent(model, {
      userId: 'u1',
      clientGeneratedId: 'temp-1',
      data: { name: 'Camila' },
    });

    expect(result).toEqual({
      item: { id: 'r1', name: 'Camila', clientGeneratedId: 'temp-1' },
      created: true,
    });
    expect(model.create).toHaveBeenCalledWith({
      data: { name: 'Camila', clientGeneratedId: 'temp-1' },
    });
  });

  it('quando create() falha e já existe um registro com esse clientGeneratedId, retorna o existente sem criar duplicata', async () => {
    const existing = { id: 'real-1', name: 'Camila', clientGeneratedId: 'temp-1' };
    const model = fakeModel({
      createImpl: async () => {
        throw new Error('Unique constraint failed on the fields: (`userId`,`clientGeneratedId`)');
      },
      findUniqueImpl: async () => existing,
    });

    const result = await createIdempotent(model, {
      userId: 'u1',
      clientGeneratedId: 'temp-1',
      data: { name: 'Camila' },
    });

    expect(result).toEqual({ item: existing, created: false });
  });

  it('quando create() falha por outro motivo, propaga o erro original', async () => {
    const model = fakeModel({
      createImpl: async () => {
        throw new Error('Falha de conexão com o banco');
      },
      findUniqueImpl: async () => null,
    });

    await expect(
      createIdempotent(model, { userId: 'u1', clientGeneratedId: 'temp-1', data: { name: 'Camila' } })
    ).rejects.toThrow('Falha de conexão com o banco');
  });
});
