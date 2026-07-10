import db from '@/lib/db';

export const DEFAULT_CATEGORIES = {
  entrada: [
    'Manicure',
    'Pedicure',
    'Depilação',
    'Design de Sobrancelha',
    'Limpeza de Pele',
    'Maquiagem',
    'Pacote/Combo',
    'Outros',
  ],
  saida: [
    'Produtos e Insumos',
    'Aluguel',
    'Energia/Água',
    'Internet/Telefone',
    'Manutenção',
    'Marketing',
    'Impostos/MEI',
    'Outros',
  ],
};

export async function seedDefaultCategories(userId) {
  const data = [
    ...DEFAULT_CATEGORIES.entrada.map((name) => ({ userId, name, type: 'entrada' })),
    ...DEFAULT_CATEGORIES.saida.map((name) => ({ userId, name, type: 'saida' })),
  ];

  await db.category.createMany({ data });
}
