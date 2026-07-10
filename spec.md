# Petalle — controle de caixa para estética (MEI)

Brief de especificação para desenvolvimento (Cursor / Claude Code). O arquivo `petalle-design-internas.html` (anexo) mostra o layout visual das telas internas — abra ele no navegador como referência de design.

## 1. Objetivo

App web simples, acessível por URL, para um pequeno negócio de estética (MEI) controlar entradas, saídas, clientes e vendas a prazo. Uso majoritariamente pelo celular (mobile-first). Um usuário por conta, sem multiusuário por enquanto.

## 2. Stack

| Camada | Escolha |
|---|---|
| Frontend + backend | Next.js (Pages Router) — páginas e `/pages/api` no mesmo projeto |
| Banco de dados | SQLite via Prisma — arquivo único dentro do container |
| Autenticação | bcrypt (hash de senha) + JWT em cookie httpOnly |
| E-mail (recuperação de senha) | Resend (API HTTP) |
| Deploy | Docker, 1 container, volume persistente para o arquivo SQLite |

## 3. Conta de usuário

Campos: **nome do negócio**, e-mail, senha.

- Nome do negócio aparece no cabeçalho do app depois de logado (ex: "Juliana Estética"). "Petalle" é só o nome do produto, aparece na landing e no login/cadastro.
- Editável na tela de Perfil.

### Recuperação de senha

1. Usuário informa e-mail em "Esqueci minha senha".
2. Backend gera token aleatório (32 bytes), salva no banco só o **hash** do token, com expiração (30-60 min) e `used = false`.
3. Envia e-mail (Resend) com link contendo o token puro.
4. Ao abrir o link e definir nova senha, backend recalcula o hash do token recebido e valida contra o banco (não usado, não expirado).
5. Se válido: atualiza a senha, marca token como usado, invalida outros tokens pendentes do usuário.
6. Resposta do "esqueci minha senha" é sempre genérica (não confirma se o e-mail existe). Rate limit por e-mail/IP.

## 4. Lógica — Caixa x Venda a prazo

- `cash_entries` (lançamentos) = dinheiro que já entrou ou saiu de verdade. Conta no saldo do mês imediatamente.
- `credit_sales` (vendas a prazo) = serviço já prestado, ainda não pago. Não aparece no caixa enquanto `pendente`.
- Ao marcar uma venda a prazo como `paga` (informando forma de pagamento), o sistema cria automaticamente um `cash_entry` de entrada na data do pagamento, e a venda passa a referenciar esse lançamento.
- `cash_entries` nunca é criado manualmente para venda a prazo — só por esse fluxo automático, ou manualmente para vendas à vista normais.
- Formas de pagamento no lançamento manual: Pix, Dinheiro, Cartão de Débito, Cartão de Crédito. "Prazo" não é forma de pagamento, é o módulo separado.
- Cada venda a prazo tem um único valor (não é composta por múltiplos itens).

## 5. Telas

Todas as telas internas usam menu **hambúrguer** (não expandido fixo): Caixa, Categorias, Clientes, Venda a prazo, Perfil, Sair. Cabeçalho mostra o nome do negócio. Ver `petalle-design-internas.html` para o layout exato.

- **Landing**: header fixo (logo + Entrar/Criar conta), copy direta enfatizando simples e grátis, prévia visual do app, cards de destaque (Categorias, Clientes, Venda a prazo, Segurança).
- **Login/Cadastro**: cadastro pede nome do negócio, e-mail, senha. Login tem link de recuperação.
- **Caixa** (tela inicial após login): sem título/subheadline decorativo. Navegação por mês. Botão de olho pra ocultar/mostrar valores. Card de destaque com faturamento do dia. Três cards (entradas/saídas/saldo do mês). Formulário de novo lançamento (tipo, data, valor, categoria, pagamento, cliente opcional, descrição opcional). Gráfico de barras dos últimos 6 meses. Lista de lançamentos com filtro por categoria e exclusão.
- **Categorias**: duas listas editáveis (entrada/saída). Seed inicial — Entradas: Manicure, Pedicure, Depilação, Design de Sobrancelha, Limpeza de Pele, Maquiagem, Pacote/Combo, Outros. Saídas: Produtos e Insumos, Aluguel, Energia/Água, Internet/Telefone, Manutenção, Marketing, Impostos/MEI, Outros.
- **Clientes**: nome, telefone, saldo devedor (calculado das vendas a prazo pendentes).
- **Venda a prazo**: lista com cliente, descrição, valor, vencimento, status. Cadastrar nova. Marcar como paga.
- **Perfil**: editar nome do negócio, e-mail, senha.

## 6. Identidade visual

- Paleta: creme `#FBF6F2`, blush `#F3DDD9`, rosa `#B8546E`, rosa escuro `#8C3A50`, carvão `#3A3234`, verde (entradas) `#5C8A6B`, linha `#E8D9D2`.
- Tipografia: títulos em serifa (Georgia, itálico, peso 400), corpo em sans-serif do sistema.
- Cards com cantos arredondados (12-16px), bordas finas.
- Mobile-first, minimalismo de texto (evitar títulos/subtítulos que não agregam informação).

## 7. Schema do banco (Prisma / SQLite)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

model User {
  id           String   @id @default(cuid())
  businessName String
  email        String   @unique
  passwordHash String
  createdAt    DateTime @default(now())

  categories     Category[]
  clients        Client[]
  cashEntries    CashEntry[]
  creditSales    CreditSale[]
  passwordResets PasswordReset[]
}

model PasswordReset {
  id        String   @id @default(cuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  tokenHash String   @unique
  expiresAt DateTime
  used      Boolean  @default(false)
  createdAt DateTime @default(now())

  @@index([userId])
}

enum EntryType {
  entrada
  saida
}

model Category {
  id     String    @id @default(cuid())
  userId String
  user   User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  name   String
  type   EntryType

  cashEntries CashEntry[]

  @@index([userId])
}

model Client {
  id        String   @id @default(cuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  name      String
  phone     String?
  createdAt DateTime @default(now())

  cashEntries CashEntry[]
  creditSales CreditSale[]

  @@index([userId])
}

model CashEntry {
  id            String    @id @default(cuid())
  userId        String
  user          User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  type          EntryType
  date          DateTime
  value         Float
  categoryId    String?
  category      Category? @relation(fields: [categoryId], references: [id])
  clientId      String?
  client        Client?   @relation(fields: [clientId], references: [id])
  paymentMethod String
  description   String?
  createdAt     DateTime  @default(now())

  creditSale    CreditSale?

  @@index([userId, date])
}

enum CreditSaleStatus {
  pendente
  paga
}

model CreditSale {
  id            String           @id @default(cuid())
  userId        String
  user          User             @relation(fields: [userId], references: [id], onDelete: Cascade)
  clientId      String
  client        Client           @relation(fields: [clientId], references: [id])
  description   String
  value         Float
  dueDate       DateTime
  status        CreditSaleStatus @default(pendente)
  paidAt        DateTime?
  paymentMethod String?
  cashEntryId   String?          @unique
  cashEntry     CashEntry?       @relation(fields: [cashEntryId], references: [id])
  createdAt     DateTime         @default(now())

  @@index([userId, status])
}
```

## 8. Variáveis de ambiente

```
DATABASE_URL="file:./dev.db"
JWT_SECRET="string aleatória longa"
RESEND_API_KEY=""
EMAIL_FROM="Petalle <naoresponda@seudominio.com>"
APP_URL="http://localhost:3000"
```

## 9. Estrutura de pastas sugerida

```
petalle/
├── package.json
├── .env.example
├── prisma/schema.prisma
├── lib/
│   ├── db.js       → cliente Prisma
│   ├── auth.js      → hash de senha, cookie de sessão, token de recuperação
│   └── email.js      → chamada à API do Resend
├── pages/
│   ├── index.js, login.js, cadastro.js, esqueci-senha.js, redefinir-senha.js
│   ├── caixa.js, categorias.js, clientes.js, venda-a-prazo.js, perfil.js
│   └── api/
│       ├── auth/ (register, login, logout, forgot-password, reset-password)
│       ├── categories/, clients/, cash-entries/
│       └── credit-sales/[id]/pay.js  → marca como paga e cria o cash_entry
└── components/
```

## 10. Em aberto

- Regra de exclusão de categoria em uso (bloquear ou reatribuir lançamentos?).
- Paginação de lançamentos/clientes quando o histórico crescer.
- Exportação de dados (CSV/backup).
