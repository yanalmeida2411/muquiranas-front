---
name: design-pdv
description: Design system e guidelines visuais do sistema PDV — paleta, tipografia, componentes e padrões de UX para o frontend Next.js.
sources: [chat]
aliases: [pdv design, design system pdv, visual pdv]
---

# Design System — PDV Sistema Comercial

## Identidade visual

Sistema operacional profissional, dark mode nativo. Inspirado nos melhores PDVs do mercado (Toast, Square, Lightspeed). Minimalista, focado em velocidade e clareza operacional.

## Paleta

| Token             | Hex       | Uso                                |
|-------------------|-----------|------------------------------------|
| `--background`    | `#0F1117` | Fundo principal                    |
| `--surface`       | `#1A1D27` | Cards, painéis, sidebars           |
| `--surface-hover` | `#1F2233` | Hover de elementos interativos     |
| `--border`        | `#2A2D3E` | Bordas sutis                       |
| `--text-primary`  | `#F0F2F8` | Texto principal                    |
| `--text-secondary`| `#8B90A7` | Texto secundário, labels           |
| `--text-muted`    | `#4B5068` | Placeholders, metadados            |
| `--accent`        | `#4F6EF7` | Ações primárias                    |
| `--accent-hover`  | `#3D5BDF` | Hover de accent                    |
| `--accent-subtle` | `#1C2A5E` | Background de badges accent        |
| `--success`       | `#22C55E` | Sucesso, estoque ok                |
| `--success-subtle`| `#14271E` | Background de status sucesso       |
| `--warning`       | `#F59E0B` | Alerta, estoque mínimo             |
| `--warning-subtle`| `#2A1F0A` | Background de status alerta        |
| `--danger`        | `#EF4444` | Erro, cancelamento                 |
| `--danger-subtle` | `#2A1010` | Background de status perigo        |
| `--pdv-bg`        | `#080B12` | Fundo da tela do PDV               |
| `--pdv-item`      | `#151821` | Cards de item no carrinho          |
| `--pdv-item-hover`| `#1D2130` | Hover de item no carrinho          |

## Tipografia

- **Display/Interface:** Inter (system-ui fallback)
- **Dados/Código:** JetBrains Mono (SKU, barcode, IDs)
- **Números monetários:** sempre `font-variant-numeric: tabular-nums`

## Espaçamento

- Sidebar: 240px (colapsada: 64px)
- Container máx: 1440px
- Gap entre cards: 16px
- Padding de cards: 20px
- Border radius cards: 8px
- Border radius botões: 6px

## Componentes chave

### Botões
- **Primary:** `bg-accent text-white` — finalizar venda, salvar
- **Secondary:** `bg-surface border border-border` — ações secundárias
- **Danger:** `bg-danger/10 text-danger border border-danger/20` — cancelar
- **Ghost:** sem background, sem borda — ações terciárias

### Status badges
- COMPLETED → verde sobre `success-subtle`
- CANCELLED → vermelho sobre `danger-subtle`
- PENDING → amarelo sobre `warning-subtle`

### Tabelas
- Header: `bg-surface/50 text-text-secondary text-xs uppercase tracking-wide`
- Rows separadas por `border-border/50`, hover `surface-hover`

## Atalhos do PDV

| Tecla | Ação                    |
|-------|-------------------------|
| F2    | Focar busca de produto  |
| F10   | Selecionar cliente      |
| F12   | Finalizar venda         |
| Esc   | Limpar busca            |

## Layout do PDV

- Coluna esquerda (60%): busca e resultados de produtos
- Coluna direita (40%): carrinho, cliente, pagamento, total e botão finalizar
- Fundo mais escuro (`pdv-bg`) para criar foco na operação

## Princípios de UX

1. Foco automático no campo de busca ao abrir o PDV
2. Enter no campo de busca adiciona o primeiro resultado
3. Produto já no carrinho: incrementa quantidade (não duplica)
4. Feedback visual imediato ao adicionar (slide-in animation)
5. Toast de sucesso com número da venda após finalizar
6. Loading state em todo botão de ação assíncrona
7. Confirmação obrigatória antes de ações destrutivas
8. Skeleton loaders em vez de spinners centralizados
