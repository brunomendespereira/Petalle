# Petalle

Controle de caixa simples e gratuito para pequenos negócios de estética (MEI): entradas, saídas, clientes e vendas a prazo em um só lugar — mobile-first e funciona offline.

## Stack

| Camada | Escolha |
|---|---|
| Frontend + backend | Next.js 14 (Pages Router) — páginas e `/pages/api` no mesmo projeto |
| Banco de dados | SQLite via Prisma |
| Autenticação | bcrypt + JWT em cookie httpOnly |
| E-mail | Resend (recuperação de senha) |
| Offline | IndexedDB (Dexie) + fila de sincronização própria — ver `CLAUDE.md` |
| PWA | `next-pwa` (service worker) + manifest e ícones gerados via `pwa-asset-generator` |
| Testes | Vitest + Testing Library + `fake-indexeddb` |
| Deploy | Docker, GitHub → Coolify (deploy automático a cada push em `main`) |

Para detalhes de arquitetura, convenções de git e a estratégia offline-first, ver **[`CLAUDE.md`](./CLAUDE.md)**. Para tokens visuais, ver **[`.claude/design-system.md`](./.claude/design-system.md)**.

## Rodando localmente

Pré-requisitos: Node.js 20+, npm.

```bash
npm install
cp .env.example .env        # preencher JWT_SECRET (string aleatória) e demais valores
npx prisma migrate dev      # cria o SQLite local (prisma/dev.db) e aplica as migrations
npm run dev                 # http://localhost:3000
```

### Testes

```bash
npm test          # roda toda a suíte Vitest uma vez
npm run test:watch
npm run lint
npm run build      # valida o build de produção
```

## Docker (validação local antes do deploy)

```bash
cp .env.example .env   # se ainda não tiver feito
docker compose build
docker compose up
```

Isso builda a imagem de produção (multi-stage, `node:20-alpine`) e sobe o container com um volume persistente (`petalle_data`) para o arquivo SQLite. No boot, o container roda `prisma migrate deploy` antes de iniciar o servidor — idempotente, seguro em todo restart.

Em produção (Coolify), o deploy é feito direto a partir deste `Dockerfile` a cada push em `main`; o `docker-compose.yml` é só para validação local.

## Estrutura

```
pages/            telas (Pages Router) e rotas de API (pages/api/**)
components/       UI organizada por tela (caixa/, categorias/, clientes/, vendaPrazo/,
                   layout/, install/, seo/) + primitivos compartilhados (ui/)
lib/              lógica de negócio, autenticação, e-mail, e infraestrutura offline
                   (lib/offline/) — nunca lógica de negócio dentro de pages/api/**
hooks/            hooks React reutilizáveis (usePlatform, useOnlineStatus)
prisma/           schema e migrations
tests/            espelha a estrutura de pages/ e lib/
scripts/          scripts de setup de uso único (geração dos ícones/splash do PWA)
```

## Variáveis de ambiente

Ver `.env.example`. `NEXT_PUBLIC_APP_URL` é embutida no bundle do cliente **no momento do build** — em Docker, precisa ser passada como build arg (`docker-compose.yml` já faz isso), não só como variável de runtime.

## Antes de implementar qualquer feature

Invoque a skill `/dev-workflow` — cobre TDD, checklist pré-push e o fluxo de git (branch única `main`, deploy automático a cada push). Ver `.claude/skills/dev-workflow/SKILL.md`.

## Pendências conhecidas antes de produção

- `public/robots.txt`, `public/llms.txt` e `public/sitemap.xml` usam `petalle.com.br` como domínio placeholder — atualizar para o domínio real.
- `NEXT_PUBLIC_APP_URL` e `APP_URL` (usada nos links do e-mail de recuperação de senha) precisam apontar para o domínio de produção no Coolify.
- Ícones e splash screens do PWA são um placeholder simples (fundo rosa + "Petalle") gerado por `npm run generate:pwa-assets` — trocar por uma logo definitiva quando houver uma.
