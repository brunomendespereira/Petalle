# Design System — Petalle

Referência visual completa (telas montadas em HTML/CSS): `petalle-design-internas.html` na raiz do repo — abra no navegador antes de criar qualquer tela nova. Este documento resume os tokens para não precisar reparsear o HTML a cada tarefa.

## Paleta

| Token CSS | Hex | Uso |
|---|---|---|
| `--cream` | `#FBF6F2` | Fundo geral do app |
| `--blush` | `#F3DDD9` | Fundos suaves (badges, destaques) |
| `--rose` | `#B8546E` | Acentos secundários |
| `--rose-dark` | `#8C3A50` | Cor de marca — botões primários, títulos, ícones ativos, topbar do card de destaque |
| `--charcoal` | `#3A3234` | Texto principal |
| `--green` | `#5C8A6B` | Entradas / valores positivos / status "em dia" |
| `--line` | `#E8D9D2` | Bordas finas, divisores |
| `--muted` | `#9A8A8D` | Texto secundário/labels |
| `--entrada-bg` | `#EEF5EF` | Fundo de badge/toggle de entrada |
| `--saida-bg` | `#FBEEF1` | Fundo de badge/toggle de saída |

Saídas/valores negativos usam `--rose-dark`, não vermelho puro — mantém a paleta rosa/creme consistente mesmo em estados de "saída".

## Tipografia

- **Títulos** (`h1`/`h2`, nome do produto "Petalle", cabeçalhos de painel): `Georgia, serif`, **itálico**, peso 400, cor `--rose-dark`.
- **Corpo**: fonte sans-serif do sistema (`-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif`).
- Minimalismo de texto: evitar títulos/subtítulos decorativos que não agregam informação (ex.: a tela Caixa não tem headline, vai direto ao navegador de mês).

## Formas e espaçamento

- Cards: cantos arredondados 12–16px (`--radius-sm` 10px para botões/inputs, `--radius-md` 14px para cards, `--radius-lg` 16px para painéis maiores), bordas finas de 1–1.4px em `--line`.
- Botão primário: fundo `--rose-dark`, texto branco, `border-radius` 10px, `font-weight` 700.
- Badges/pills: `border-radius` 999px (totalmente arredondado), fonte 10.5–11px, `font-weight` 600.
- Toggle Entrada/Saída: estado ativo entrada usa `--entrada-bg` + borda/texto `--green`; estado ativo saída usa `--saida-bg` + borda/texto `--rose-dark`.

## Padrões de tela (ver HTML para o layout exato)

- Todas as telas internas: topbar fixo com logo (nome do negócio, itálico) + botão hambúrguer (menu **não** fica expandido fixo — abre um dropdown).
- Tela Caixa: card de destaque "Faturamento de hoje" em fundo `--rose-dark`/texto branco; três cards de resumo (Entradas/Saídas/Saldo do mês); gráfico de barras simples (mini-barras `--blush`/`--saida-bg` sem eixos ou legendas pesadas).
- Mobile-first: os componentes são desenhados primeiro para largura de celular (~380px), landing page é o único contexto com layout desktop mais largo (grid 2 colunas no hero).

## Regra de ouro

Qualquer tela ou componente novo deve seguir esses tokens (`styles/globals.css` já define as CSS vars) — não introduzir cores, fontes ou raios fora dessa paleta sem atualizar este documento primeiro.
