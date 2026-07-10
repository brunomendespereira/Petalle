# Tasks — [Nome da Feature]

> **Como usar:** Copie este arquivo para a raiz do repositório (`tasks.md`). Preencha cada seção conforme o desenvolvimento avança. Marque `[x]` a cada etapa concluída. Este arquivo não é versionado (está no `.gitignore`).

---

## Objetivo

> Uma frase descrevendo o que será implementado e por quê.

---

## Contexto Pesquisado

- **Arquivos/módulos afetados:**
  -
- **Bibliotecas relevantes já instaladas:**
  -
- **Funções/utilitários existentes a reutilizar:**
  -
- **Toca dados offline (Dexie/sync)?** Sim/Não — se sim, releia a seção de arquitetura offline-first do `CLAUDE.md`.
- **Pesquisa externa (links/notas):**
  -

---

## Plano de Implementação

> Cada etapa deve ser pequena o suficiente para ser coberta por 1–2 testes e implementada em uma função simples.

- [ ] **Etapa 1:** ...
  - Teste: `describe('...', () => { it('...') })`
  - Status: `RED` → `GREEN`

- [ ] **Etapa 2:** ...
  - Teste: `...`
  - Status: `RED` → `GREEN`

- [ ] **Etapa 3:** ...
  - Teste: `...`
  - Status: `RED` → `GREEN`

<!-- Adicione etapas conforme necessário -->

---

## Checklist Pré-Push

Preencha antes de `git push origin main` (deploy automático em produção via Coolify):

- [ ] Todos os testes passando (`npm test`)
- [ ] `npm run build` sem erros
- [ ] Feature testada manualmente em `npm run dev` (incluindo cenário offline, se aplicável)
- [ ] Nenhum arquivo `.env` ou `prisma/dev.db` foi commitado
- [ ] Se schema Prisma foi alterado: migration criada e aplicada
- [ ] Lint sem erros (`npm run lint`)
- [ ] Commit(s) com mensagem semântica (`feat:`, `fix:`, `refactor:`, `docs:`, `chore:`), um por etapa
- [ ] Aprovação humana explícita recebida antes do push
