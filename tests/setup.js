import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';

// O Node 22+ expõe um `localStorage` global experimental que exige
// `--localstorage-file` para funcionar; sem isso ele fica "presente" mas
// quebrado (sem os métodos de Storage) e sobrepõe o localStorage real do
// jsdom. Substituímos por uma implementação simples em memória nos testes.
class MemoryStorage {
  #store = new Map();

  getItem(key) {
    return this.#store.has(key) ? this.#store.get(key) : null;
  }

  setItem(key, value) {
    this.#store.set(key, String(value));
  }

  removeItem(key) {
    this.#store.delete(key);
  }

  clear() {
    this.#store.clear();
  }
}

Object.defineProperty(globalThis, 'localStorage', {
  value: new MemoryStorage(),
  configurable: true,
});
