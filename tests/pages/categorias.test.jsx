import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import localDb from '@/lib/offline/localDb';

vi.mock('next/router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), pathname: '/categorias' }),
}));

const user = { id: 'user-1', businessName: 'Juliana Estética' };
vi.mock('@/lib/session', () => ({
  hasSession: () => true,
  getSessionUser: () => user,
  clearSession: vi.fn(),
}));

const { default: Categorias } = await import('@/pages/categorias');

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline em teste')));
});

afterEach(async () => {
  vi.unstubAllGlobals();
  await Promise.all([
    localDb.categories.clear(),
    localDb.cashEntries.clear(),
    localDb.creditSales.clear(),
    localDb.mutationQueue.clear(),
  ]);
});

describe('Categorias', () => {
  it('adiciona uma nova categoria de entrada', async () => {
    render(<Categorias />);

    await screen.findByText('Categorias de entrada');

    fireEvent.change(screen.getByLabelText('Nova categoria em Categorias de entrada'), {
      target: { value: 'Alongamento de cílios' },
    });
    fireEvent.click(screen.getAllByRole('button', { name: '+' })[0]);

    await screen.findByText('Alongamento de cílios');
  });

  it('edita o nome de uma categoria existente', async () => {
    await localDb.categories.put({
      id: 'cat-1',
      userId: user.id,
      name: 'Manicure',
      type: 'entrada',
      updatedAt: new Date().toISOString(),
    });

    render(<Categorias />);

    await screen.findByText('Manicure');
    fireEvent.click(screen.getByRole('button', { name: 'Editar Manicure' }));

    const input = screen.getByLabelText('Editar nome de Manicure');
    fireEvent.change(input, { target: { value: 'Manicure Premium' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));

    await screen.findByText('Manicure Premium');
  });

  it('bloqueia exclusão de categoria em uso e mostra o aviso', async () => {
    await localDb.categories.put({
      id: 'cat-2',
      userId: user.id,
      name: 'Depilação',
      type: 'entrada',
      updatedAt: new Date().toISOString(),
    });
    await localDb.cashEntries.put({
      id: 'entry-1',
      userId: user.id,
      type: 'entrada',
      date: '2026-07-10',
      value: 50,
      categoryId: 'cat-2',
      paymentMethod: 'Pix',
      updatedAt: new Date().toISOString(),
    });

    render(<Categorias />);

    await screen.findByText('Depilação');
    fireEvent.click(screen.getByRole('button', { name: 'Excluir Depilação' }));

    await screen.findByText(/Categoria em uso/);
    expect(await localDb.categories.get('cat-2')).toBeTruthy();
  });

  it('bloqueia exclusão de categoria em uso por uma venda a prazo', async () => {
    await localDb.categories.put({
      id: 'cat-4',
      userId: user.id,
      name: 'Design de Sobrancelha',
      type: 'entrada',
      updatedAt: new Date().toISOString(),
    });
    await localDb.creditSales.put({
      id: 'sale-1',
      userId: user.id,
      clientId: 'client-1',
      categoryId: 'cat-4',
      description: 'Design de sobrancelha',
      value: 65,
      status: 'pendente',
      updatedAt: new Date().toISOString(),
    });

    render(<Categorias />);

    await screen.findByText('Design de Sobrancelha');
    fireEvent.click(screen.getByRole('button', { name: 'Excluir Design de Sobrancelha' }));

    await screen.findByText(/Categoria em uso/);
    expect(await localDb.categories.get('cat-4')).toBeTruthy();
  });

  it('exclui uma categoria sem vínculos', async () => {
    await localDb.categories.put({
      id: 'cat-3',
      userId: user.id,
      name: 'Pacote/Combo',
      type: 'saida',
      updatedAt: new Date().toISOString(),
    });

    render(<Categorias />);

    await screen.findByText('Pacote/Combo');
    fireEvent.click(screen.getByRole('button', { name: 'Excluir Pacote/Combo' }));

    await waitFor(() => {
      expect(screen.queryByText('Pacote/Combo')).not.toBeInTheDocument();
    });
  });
});
