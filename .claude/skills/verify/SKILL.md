---
name: verify
description: Como subir e dirigir o Petalle localmente para verificar mudanças de runtime (browser em localhost:3000).
---

# Verificação de runtime do Petalle

## Subir

```bash
npm run dev   # http://localhost:3000, pronto em ~4s (aguarde curl 200 em /)
```

Sem Docker; SQLite local em `prisma/dev.db` (migrações: `npx prisma migrate deploy`).

## Sessão de teste

Não há usuário de teste com senha conhecida no dev.db. Crie uma conta descartável
em `/cadastro` (nome do negócio + e-mail fake `@test.local` + senha) — o cadastro
já loga, semeia categorias padrão e redireciona para `/bem-vindo` (tutorial de
instalação; ignore e navegue direto para `/caixa`).

## Fluxos que valem dirigir

- **Caixa** (`/caixa`): formulário "Novo lançamento" — toggle Entrada/Saída muda
  categorias e opções de pagamento; "Venda a prazo" no select de Pagamento só
  aparece em Entrada e troca Data→Vencimento, tornando cliente/descrição
  obrigatórios. Exclusão de lançamento gerado por recebimento mostra banner de
  erro no topo da página (role para cima para vê-lo).
- **Venda a prazo** (`/venda-a-prazo`): só gestão (criação é pelo Caixa).
  "Registrar recebimento" abre form inline com valor pré-preenchido com o
  restante; parcial vira Pill "Parcial" com "Recebido X de Y · falta Z".
- **Estado do servidor sem UI**: com a sessão no browser,
  `fetch('/api/credit-sales')` / `fetch('/api/cash-entries')` via console/JS
  devolvem os registros do usuário logado (cookie httpOnly).

## Gotchas

- A UI lê do Dexie (IndexedDB), não da API — dados aparecem após o pull do sync
  (imediato online). Estado limpo: logout limpa o IndexedDB; ou use conta nova.
- Selects/inputs React: dispare `change` com o setter nativo se for setar valor
  via JS puro (`Object.getOwnPropertyDescriptor(HTML...Element.prototype,'value').set`).
- O banner de erro do Caixa fica no topo da página, fora do viewport se o clique
  aconteceu na lista de lançamentos.
