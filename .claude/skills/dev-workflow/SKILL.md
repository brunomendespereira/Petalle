---
name: dev-workflow
description: Guia de desenvolvimento no Petalle. Use ao iniciar uma nova feature ou bug fix — cobre pesquisa de contexto, TDD, qualidade de código e checklist pré-push.
---

O usuário quer iniciar o desenvolvimento de uma feature ou correção no Petalle. Siga as fases abaixo em ordem. Ao começar, crie (ou atualize) o arquivo `tasks.md` na raiz do repositório, usando o template em `.claude/skills/dev-workflow/tasks.md`. Esse arquivo é o rastreador vivo do desenvolvimento — edite-o a cada etapa concluída. Ele **não é versionado** (está no `.gitignore`), é um artefato local de trabalho.

---

## Contexto do repositório

O Petalle é **um único repositório**, sem submodules — frontend, backend (`pages/api`) e dados (Prisma/SQLite) vivem juntos. Não há branch `dev`: existe só a `main`, e **todo push para `main` dispara deploy automático em produção via Coolify**. Isso muda o equilíbrio de risco em relação a projetos com branch de staging — não há rede de segurança entre "funciona no meu terminal" e "está no ar para o usuário real".

---

## Regras Fundamentais

Estas regras não têm exceções:

1. **Teste SEMPRE antes do código** — nenhuma linha de implementação é escrita sem um teste falhando primeiro (TDD, Red → Green → Refactor).
2. **Funções pequenas e focadas** — cada função tem uma única responsabilidade. Se uma operação precisar de muitos recursos, crie uma função orquestradora que chama funções utilitárias menores.
3. **Sem overengineering** — implemente a solução mais simples que resolve o problema. Não antecipe requisitos futuros.
4. **Responsabilidade por arquivo** — cada arquivo tem um único propósito. Rotas em `pages/api/**` são handlers finos; a lógica de negócio mora em `lib/`.
5. **Commits em etapas pequenas** — cada etapa do plano vira um commit semântico próprio (`feat:`, `fix:`, `refactor:`, `docs:`, `chore:`). Isso é o que dá rastreabilidade num fluxo de branch única.
6. **Nunca commitar `.env`, credenciais ou o arquivo SQLite** (`prisma/dev.db`).

---

## Fluxo de Desenvolvimento

### Fase 1 — Levantar a Feature

1. Descreva o objetivo em **uma frase clara**: o que será implementado e por quê.
2. Crie o `tasks.md` na raiz (copie o template de `.claude/skills/dev-workflow/tasks.md`).
3. Preencha a seção **Objetivo**.

### Fase 2 — Pesquisa de Contexto

Antes de escrever qualquer código:

- Explore quais arquivos/módulos serão afetados (`lib/`, `pages/api/`, `components/`).
- Identifique funções/utilitários já existentes que podem ser reaproveitados — evite reescrever o que já existe (ex.: helpers de `lib/auth.js`, `lib/offline/`).
- Se a feature toca dados offline, releia a seção de arquitetura offline-first no `CLAUDE.md` antes de desenhar a solução — não crie um mecanismo de sync paralelo.
- Consulte `.claude/design-system.md` para qualquer coisa visual.

Documente os achados na seção **Contexto Pesquisado** do `tasks.md`.

### Fase 3 — Plano de Implementação

1. Quebre a feature em **etapas pequenas e sequenciais**, cada uma implementável de forma independente.
2. Liste cada etapa no `tasks.md` como `[ ] Etapa N: ...`.
3. Para cada etapa, já defina qual teste cobrirá aquele comportamento.

> Etapas devem ser pequenas o suficiente para que cada uma seja concluída com 1–2 testes e uma função simples.

### Fase 4 — Implementação por Etapa (TDD)

Para **cada etapa** do plano:

```
1. RED      → Escrever o teste (deve falhar)
2. RED      → Rodar o teste e confirmar a falha
3. GREEN    → Escrever o mínimo de código para passar
4. GREEN    → Rodar o teste e confirmar sucesso
5. REFACTOR → Melhorar o código sem quebrar o teste
6. ✅       → Marcar a etapa como [x] no tasks.md e fazer o commit da etapa
7. →        → Passar para a próxima etapa
```

**Comandos** (Node/npm rodam direto no host, sem Docker):

```bash
npm test                       # roda toda a suíte Vitest
npx vitest run <caminho>       # roda um arquivo específico
npx vitest                     # modo watch durante o TDD
npm run dev                    # servidor Next.js local
```

**Princípios durante a implementação:**
- Escreva o teste primeiro, sempre.
- Implemente apenas o suficiente para o teste passar.
- Se uma função começar a crescer, extraia responsabilidades para funções auxiliares em `lib/`.
- Rotas de API (`pages/api/**`) só validam entrada e chamam `lib/`; nunca colocam lógica de negócio inline.
- Mutações que afetam dados do Caixa (lançamentos, vendas a prazo) precisam considerar o caminho offline: grava no Dexie primeiro, enfileira, tenta sincronizar — nunca assuma que a chamada de API vai suceder na hora.

### Fase 5 — Checklist Pré-Push

Antes de `git push origin main` (que já é deploy em produção), preencha e valide no `tasks.md`:

- [ ] Todos os testes passando (`npm test`)
- [ ] `npm run build` sem erros
- [ ] Feature testada manualmente em `npm run dev` (incluindo cenário offline, se aplicável — DevTools → Network → Offline)
- [ ] Nenhum arquivo `.env` ou `prisma/dev.db` commitado
- [ ] Se o schema Prisma mudou: migration criada e aplicada (`npx prisma migrate dev --name <nome>`)
- [ ] Lint sem erros (`npm run lint`)
- [ ] Commits semânticos, um por etapa concluída

> ⚠️ **Aprovação humana obrigatória antes do push**
> Mesmo com todos os testes passando e o build ok, **não execute** `git push origin main` sem confirmação explícita do usuário de que testou manualmente e está satisfeito. Como não existe branch `dev` de amortecimento aqui, cada push vai direto para o Coolify e para os usuários reais.

---

## Referência Rápida

```bash
npm install                          # instalar dependências
npm run dev                          # servidor local (http://localhost:3000)
npm test                             # suíte de testes
npm run build && npm run start       # valida o build de produção localmente
npx prisma studio                    # inspecionar o SQLite local
npx prisma migrate dev --name <n>    # nova migration
npx prisma generate                  # regenerar o Prisma Client
```

### Validar a imagem Docker antes do deploy

```bash
docker build -t petalle .
docker run --rm -p 3000:3000 --env-file .env -v petalle_data:/app/data petalle
```
