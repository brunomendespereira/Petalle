# CLAUDE.md

Este arquivo fornece orientações ao Claude Code ao trabalhar com o código deste repositório.

## O que é o Petalle

Petalle é um **app de controle de caixa para pequenos negócios de estética (MEI)** — entradas, saídas, clientes e vendas a prazo, pensado para uso majoritariamente pelo celular. Um usuário por conta, sem multiusuário. A especificação funcional completa está em `spec.md`; a referência visual das telas está em `petalle-design-internas.html` (abra no navegador).

## Stack

| Camada | Escolha |
|---|---|
| Frontend + backend | Next.js (Pages Router) — páginas e `/pages/api` no mesmo projeto |
| Banco de dados | SQLite via Prisma — arquivo único, volume persistente em produção |
| Autenticação | bcrypt (hash de senha) + JWT em cookie httpOnly |
| E-mail (recuperação de senha) | Resend |
| Offline | IndexedDB (Dexie) + fila de mutações + Service Worker de app shell (ver seção dedicada abaixo) |
| Testes | Vitest + Testing Library |
| Deploy | Docker, 1 container, volume persistente para o SQLite — GitHub → Coolify, deploy automático a cada push em `main` |

## Visão Geral do Projeto

Repositório **único**, sem submodules: frontend, API (`pages/api`) e dados vivem juntos. Não há branch `dev` — só existe `main`. **Todo push para `main` dispara deploy automático em produção.** Isso é diferente de projetos com staging: não há rede de segurança entre "passou no meu terminal" e "está no ar". Por isso o rigor de teste antes do push é mais importante aqui, não menos.

Node.js, npm e Docker rodam **direto no host** (confirmado disponível) — não é necessário `docker exec` para desenvolvimento. Docker é usado só para validar a imagem de produção antes do deploy (ver `.claude/skills/dev-workflow/SKILL.md`).

## ⚠️ Obrigatório: Antes de Implementar Qualquer Feature ou Fix

Antes de escrever qualquer código, você **deve** invocar a skill `/dev-workflow`. Isso garante TDD (Red → Green → Refactor), checklist pré-push e commits em etapas rastreáveis. Não pule esta etapa, mesmo para mudanças pequenas — como não há branch `dev`, cada commit em `main` é potencialmente uma etapa a caminho de produção.

## Convenções de Git

- Branch única: `main`. Sem `dev`, sem `feature/*` — o fluxo é simples de propósito.
- Commits pequenos e semânticos (`feat:`, `fix:`, `refactor:`, `docs:`, `chore:`), um por etapa concluída do plano em `tasks.md` — é o que dá rastreabilidade sem branches.
- `tasks.md` na raiz é um artefato de trabalho local, **não versionado** (está no `.gitignore`). O template fica em `.claude/skills/dev-workflow/tasks.md`.
- **Nunca** commitar `.env`, credenciais, ou `prisma/dev.db`.
- `git push origin main` só acontece com aprovação humana explícita — ver checklist na skill `/dev-workflow`.

## Arquitetura

### Camadas

- `pages/api/**` — handlers finos: validam entrada, chamam `lib/`, formatam resposta. Nenhuma lógica de negócio inline.
- `lib/` — lógica de negócio, acesso ao Prisma, autenticação, e-mail, e toda a infraestrutura offline (`lib/offline/`).
- `components/` — organizados por tela (`caixa/`, `categorias/`, `clientes/`, `vendaPrazo/`, `perfil/`, `layout/`, `install/`) + `ui/` para primitivos compartilhados (Button, Input, Card, Pill).
- `pages/*.js` — telas, majoritariamente client-rendered (ver motivo na seção offline abaixo).

### Regra de negócio central: Caixa x Venda a prazo

- `cash_entries` (lançamentos) = dinheiro que já entrou/saiu de verdade, conta no saldo do mês imediatamente.
- `credit_sales` (vendas a prazo) = serviço já prestado, ainda não pago; não aparece no caixa enquanto `pendente`.
- Ao marcar uma venda a prazo como `paga`, o sistema cria **automaticamente** um `cash_entry` de entrada na data do pagamento — isso nunca é feito manualmente pelo usuário. Ver `lib/creditSales.js` (a implementar) para essa transição.

## Arquitetura Offline-First

O app precisa funcionar com internet instável ou ausente, **incluindo criar e editar dados** (não só ler). Desenho:

1. **IndexedDB (Dexie) é a fonte da verdade da UI** (`lib/offline/localDb.js`) — tabelas espelhando os modelos Prisma (`cashEntries`, `categories`, `clients`, `creditSales`) + uma tabela `mutationQueue`.
2. **Leitura**: as telas leem do Dexie via hooks (`useLiveQuery` do `dexie-react-hooks`), nunca direto da API. O Dexie é populado por um pull inicial no login e re-sync oportunista (reconexão, intervalo, `visibilitychange`).
3. **Escrita**: toda mutação grava no Dexie imediatamente (otimista) e entra na `mutationQueue`. Se online, tenta enviar na hora; se offline ou a chamada falhar, fica marcada `needsSync: true`. Registros criados offline recebem um ID temporário (`crypto.randomUUID()`), remapeado para o ID do servidor após sincronizar — importante para relações criadas offline (ex.: cliente novo + venda a prazo desse cliente, ambos sem internet).
4. **Sync engine** (`lib/offline/sync.js`, iniciado em `pages/_app.js`): ouve os eventos `online`/`offline` do browser e drena a `mutationQueue` em ordem FIFO por entidade (ex.: categoria sincroniza antes de um lançamento que a referencia). Conflitos são resolvidos por **last-write-wins** via `updatedAt` — suficiente porque não há edição concorrente real (um usuário por conta).
5. **Por que não usar a Background Sync API do Service Worker**: iOS Safari não implementa Background Sync, e o iPhone via PWA instalado é um alvo de primeira classe aqui. A sincronização roda em JS de primeiro plano (eventos `online`/`offline` + polling leve), funcionando igual em iOS e Android.
6. **Service Worker** (`next-pwa`, configurado em `next.config.js`) cuida só do **app shell** — precache dos assets estáticos para o app abrir offline. Respostas de `/api/**` nunca passam pelo cache do SW (`NetworkOnly` explícito) — os dados offline são responsabilidade exclusiva do Dexie/fila de sync. Não duplique esse mecanismo dentro do SW.
7. **Auth offline**: o JWT real fica em cookie httpOnly (não legível por JS — é a fronteira de segurança de verdade, validada pelo servidor em toda chamada de API). Para o app abrir offline sem round-trip ao servidor, as páginas autenticadas evitam `getServerSideProps` e usam um guard client-side baseado numa flag não sensível (`localStorage.petalle_session`), setada no login e limpa no logout — ela só controla UX (evita mostrar a tela de login por engano), não é mecanismo de autenticação.
8. **Indicador de sync**: badge discreto na `TopBar` (`components/layout/TopBar.jsx`) mostrando sincronizado / N alterações pendentes / offline.

Ao tocar em qualquer fluxo de escrita de dados (Caixa, Categorias, Clientes, Venda a prazo), sempre passe pelo caminho Dexie → fila → sync — nunca chame a API diretamente de um componente de tela.

## Design System

Antes de criar ou modificar qualquer tela, consulte:

- **`.claude/design-system.md`** — tokens de cor, tipografia, espaçamento e padrões de componente.
- **`petalle-design-internas.html`** — referência visual completa das telas (abrir no navegador).

Paleta: creme `#FBF6F2`, blush `#F3DDD9`, rosa `#B8546E`, rosa escuro `#8C3A50` (cor de marca), carvão `#3A3234`, verde `#5C8A6B` (entradas), linha `#E8D9D2`. Títulos em Georgia itálico; corpo em sans-serif do sistema.

## PWA e Instalação

- Ícones e splash screens gerados a partir de um SVG-fonte simples via `pwa-asset-generator` (ver `scripts/generate-pwa-assets.mjs`).
- `pages/bem-vindo.js` é o tutorial de instalação mostrado logo após o primeiro login (detecta iOS/Android/desktop e mostra o passo a passo correto), com opção de pular. Login redireciona para lá na primeira vez; depois vai direto para `/caixa`.

## SEO

- Componente `components/seo/SEO.jsx` centraliza title/description/canonical/Open Graph via `next/head` — usar em toda página pública, principalmente a landing (`pages/index.js`).
- `public/robots.txt` permite crawlers gerais e allowlist explícita de crawlers de IA (GPTBot, ChatGPT-User, ClaudeBot, anthropic-ai, Google-Extended, PerplexityBot).
- `public/llms.txt` descreve o produto para consumo por LLMs.
- `public/sitemap.xml` lista só páginas públicas (a landing) — telas autenticadas não devem ser indexadas.

## Itens conhecidos como "em aberto" (decisão registrada, não pendente de escolha)

- Exclusão de categoria em uso: bloqueada com mensagem de erro se houver lançamentos vinculados (sem reatribuição).
- Paginação de lançamentos/clientes: não implementada no MVP (volume baixo esperado).
- Exportação de dados (CSV/backup): não implementada no MVP.
- Páginas de Política de Privacidade/Termos de Uso: não estão no escopo do `spec.md` — considerar antes de habilitar envio de e-mail em produção (LGPD), mas não assumir a criação sem pedido explícito.

## Variáveis de Ambiente

Ver `.env.example` — `DATABASE_URL`, `JWT_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM`, `APP_URL`.
