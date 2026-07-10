// @vitest-environment node
import { describe, it, expect, afterEach } from 'vitest';
import db from '@/lib/db';
import { DEFAULT_CATEGORIES, seedDefaultCategories } from '@/lib/categories';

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
  await db.category.deleteMany();
  await db.user.deleteMany();
});

describe('seedDefaultCategories', () => {
  it('cria as categorias padrão de entrada e saída para o usuário', async () => {
    const user = await createUser();

    await seedDefaultCategories(user.id);

    const categories = await db.category.findMany({ where: { userId: user.id } });
    expect(categories).toHaveLength(
      DEFAULT_CATEGORIES.entrada.length + DEFAULT_CATEGORIES.saida.length
    );

    const entradaNames = categories.filter((c) => c.type === 'entrada').map((c) => c.name);
    expect(entradaNames).toEqual(expect.arrayContaining(DEFAULT_CATEGORIES.entrada));

    const saidaNames = categories.filter((c) => c.type === 'saida').map((c) => c.name);
    expect(saidaNames).toEqual(expect.arrayContaining(DEFAULT_CATEGORIES.saida));
  });
});
