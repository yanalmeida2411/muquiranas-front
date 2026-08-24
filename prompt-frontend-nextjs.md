# PROMPT — FRONTEND: SISTEMA PDV / GESTÃO COMERCIAL

## CONTEXTO GERAL

Você é um engenheiro frontend sênior especialista em Next.js e design de interfaces. Sua tarefa é criar **do zero** o frontend de um sistema completo de PDV (Ponto de Venda) e gestão comercial para um estabelecimento.

O projeto ficará na pasta `frontend-pdv/` dentro de um monorepo. A pasta irmã `backend-pdv/` contém o backend em Go com API REST em `/api/v1`.

---

## STACK OBRIGATÓRIA

- **Framework:** Next.js 14 (App Router)
- **Linguagem:** TypeScript (strict mode)
- **Estilização:** Tailwind CSS v3
- **Componentes UI:** shadcn/ui (base) — customizar profundamente, não usar defaults
- **Ícones:** Lucide React
- **Estado global:** Zustand
- **Fetch/Cache:** TanStack Query (React Query) v5
- **Formulários:** React Hook Form + Zod
- **Tabelas:** TanStack Table v8
- **Gráficos:** Recharts
- **Notificações toast:** Sonner
- **Formatação de datas:** date-fns (pt-BR)
- **Formatação de moeda:** Intl.NumberFormat (pt-BR, BRL)
- **Atalhos de teclado:** @rwh/use-hotkeys
- **Linter/Formatter:** ESLint + Prettier
- **Testes:** Vitest + Testing Library

---

## DESIGN SYSTEM

### Filosofia

Design **minimalista operacional** — inspirado nos melhores PDVs e ERPs modernos (Toast POS, Lightspeed, Square). A interface deve transmitir **confiança, velocidade e clareza**. Cada pixel deve justificar sua existência. Nenhuma decoração que não sirva ao usuário.

### Paleta de cores

```css
/* Base */
--background:     #0F1117;   /* fundo principal — quase preto azulado */
--surface:        #1A1D27;   /* cards, painéis */
--surface-hover:  #1F2233;   /* hover de elementos interativos */
--border:         #2A2D3E;   /* bordas sutis */

/* Texto */
--text-primary:   #F0F2F8;   /* texto principal */
--text-secondary: #8B90A7;   /* texto secundário */
--text-muted:     #4B5068;   /* labels, placeholders */

/* Acento principal */
--accent:         #4F6EF7;   /* azul elétrico — ações primárias */
--accent-hover:   #3D5BDF;
--accent-subtle:  #1C2A5E;   /* background de badges accent */

/* Status */
--success:        #22C55E;
--success-subtle: #14271E;
--warning:        #F59E0B;
--warning-subtle: #2A1F0A;
--danger:         #EF4444;
--danger-subtle:  #2A1010;
--info:           #38BDF8;
--info-subtle:    #0A1F2A;

/* PDV específico */
--pdv-bg:         #080B12;   /* fundo do PDV — mais escuro para foco */
--pdv-item:       #151821;   /* card de item no carrinho */
--pdv-item-hover: #1D2130;
```

### Tipografia

```css
/* Display — para números grandes, títulos de módulo */
font-family: 'Inter', system-ui, sans-serif;
font-variant-numeric: tabular-nums; /* obrigatório para valores monetários */

/* Monospace — SKU, código de barras, IDs */
font-family: 'JetBrains Mono', 'Fira Code', monospace;
```

Escala tipográfica:
- `text-xs` (11px) — labels, badges, metadados
- `text-sm` (13px) — corpo de tabelas, formulários
- `text-base` (15px) — corpo geral
- `text-lg` (18px) — subtítulos de seção
- `text-2xl` (24px) — títulos de página
- `text-4xl` (36px) — métricas do dashboard

### Espaçamento e grid

- Container máximo: 1440px
- Sidebar: 240px (colapsável para 64px)
- Gap padrão entre cards: 16px
- Padding de cards: 20px
- Border radius padrão: 8px
- Border radius de botões: 6px

### Elementos de interface

**Botões:**
- Primary: `bg-accent text-white` — ações principais (Finalizar venda, Salvar)
- Secondary: `bg-surface border border-border` — ações secundárias
- Danger: `bg-danger/10 text-danger border border-danger/20` — cancelamentos
- Ghost: sem background, sem borda — ações terciárias

**Cards de métrica:**
- Fundo `surface`, borda sutil `border`
- Valor em `text-4xl font-bold tabular-nums`
- Label em `text-secondary text-sm`
- Variação (↑ ↓) com cor semântica

**Tabelas:**
- Header: `bg-surface/50 text-text-secondary text-xs uppercase tracking-wide`
- Rows: separadas por `border-border/50`, hover `surface-hover`
- Sem bordas externas pesadas

**Inputs:**
- Fundo `surface`, borda `border`, foco `ring-2 ring-accent/50`
- Height padrão: 38px
- Search inputs com ícone de lupa integrado

**Badges de status:**
- COMPLETED: verde sobre `success-subtle`
- CANCELLED: vermelho sobre `danger-subtle`
- PENDING: amarelo sobre `warning-subtle`
- Inativo: cinza sobre `surface-hover`

---

## ESTRUTURA DE PASTAS

```
frontend-pdv/
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   └── login/
│   │   │       └── page.tsx
│   │   ├── (dashboard)/
│   │   │   ├── layout.tsx          # Layout com sidebar
│   │   │   ├── page.tsx            # Dashboard principal
│   │   │   ├── pdv/
│   │   │   │   └── page.tsx        # Tela do PDV
│   │   │   ├── vendas/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [id]/page.tsx
│   │   │   ├── produtos/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [id]/page.tsx
│   │   │   ├── categorias/
│   │   │   │   └── page.tsx
│   │   │   ├── clientes/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [id]/page.tsx
│   │   │   ├── estoque/
│   │   │   │   └── page.tsx
│   │   │   ├── financeiro/
│   │   │   │   └── page.tsx
│   │   │   ├── relatorios/
│   │   │   │   └── page.tsx
│   │   │   └── configuracoes/
│   │   │       └── page.tsx
│   │   ├── layout.tsx
│   │   └── globals.css
│   ├── components/
│   │   ├── ui/                     # shadcn/ui base (customizados)
│   │   ├── layout/
│   │   │   ├── Sidebar.tsx
│   │   │   ├── Header.tsx
│   │   │   └── PageHeader.tsx
│   │   ├── dashboard/
│   │   │   ├── MetricCard.tsx
│   │   │   ├── SalesChart.tsx
│   │   │   ├── TopProductsTable.tsx
│   │   │   ├── PaymentMethodsChart.tsx
│   │   │   └── AlertsBanner.tsx
│   │   ├── pdv/
│   │   │   ├── ProductSearch.tsx
│   │   │   ├── CartItem.tsx
│   │   │   ├── CartSummary.tsx
│   │   │   ├── CustomerSelector.tsx
│   │   │   ├── PaymentSelector.tsx
│   │   │   └── SaleConfirmModal.tsx
│   │   ├── products/
│   │   │   ├── ProductForm.tsx
│   │   │   ├── ProductTable.tsx
│   │   │   └── ProductStatusBadge.tsx
│   │   ├── sales/
│   │   │   ├── SaleTable.tsx
│   │   │   ├── SaleDetail.tsx
│   │   │   └── CancelSaleModal.tsx
│   │   ├── customers/
│   │   │   ├── CustomerForm.tsx
│   │   │   ├── CustomerTable.tsx
│   │   │   └── CustomerHistory.tsx
│   │   ├── inventory/
│   │   │   ├── InventoryTable.tsx
│   │   │   ├── AdjustStockModal.tsx
│   │   │   └── AlertCards.tsx
│   │   ├── financial/
│   │   │   ├── ExpenseForm.tsx
│   │   │   ├── ExpenseTable.tsx
│   │   │   └── FinancialSummary.tsx
│   │   └── common/
│   │       ├── DataTable.tsx       # Tabela genérica com TanStack Table
│   │       ├── Pagination.tsx
│   │       ├── SearchInput.tsx
│   │       ├── DateRangePicker.tsx
│   │       ├── ConfirmDialog.tsx
│   │       ├── EmptyState.tsx
│   │       ├── LoadingSpinner.tsx
│   │       ├── ErrorBoundary.tsx
│   │       └── StatusBadge.tsx
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   ├── useProducts.ts
│   │   ├── useCustomers.ts
│   │   ├── useSales.ts
│   │   ├── useInventory.ts
│   │   ├── useDashboard.ts
│   │   ├── useExpenses.ts
│   │   └── usePDV.ts              # Estado local do PDV
│   ├── lib/
│   │   ├── api/
│   │   │   ├── client.ts          # Fetch wrapper com auth e error handling
│   │   │   ├── auth.ts
│   │   │   ├── products.ts
│   │   │   ├── customers.ts
│   │   │   ├── sales.ts
│   │   │   ├── inventory.ts
│   │   │   ├── dashboard.ts
│   │   │   ├── expenses.ts
│   │   │   └── reports.ts
│   │   ├── validations/
│   │   │   ├── product.schema.ts
│   │   │   ├── customer.schema.ts
│   │   │   ├── sale.schema.ts
│   │   │   └── expense.schema.ts
│   │   ├── utils/
│   │   │   ├── currency.ts        # formatCurrency, parseCurrency
│   │   │   ├── date.ts            # formatDate, formatDateTime, etc.
│   │   │   └── cn.ts             # clsx + tailwind-merge
│   │   └── queryClient.ts
│   ├── store/
│   │   ├── authStore.ts           # Zustand: token, user
│   │   └── pdvStore.ts            # Zustand: cart, customer, payment
│   └── types/
│       ├── api.ts                 # Tipos de resposta da API
│       ├── product.ts
│       ├── customer.ts
│       ├── sale.ts
│       ├── inventory.ts
│       └── dashboard.ts
├── public/
├── .env.local.example
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
└── package.json
```

---

## PÁGINAS E FUNCIONALIDADES

### 1. Login (`/login`)

Layout dividido:
- Esquerda (40%): painel escuro com logo, nome do sistema e tagline
- Direita (60%): formulário de login centralizado

Campos:
- Email
- Senha (com toggle de visibilidade)
- Botão "Entrar"

Comportamento:
- Loading state no botão durante a requisição
- Erro inline (não modal) em credenciais inválidas
- Redirecionar para `/` após login
- Persistir token no localStorage via Zustand

---

### 2. Dashboard (`/`)

Layout em grid:

**Linha 1 — Métricas do dia (4 cards):**
- Faturamento Hoje
- Vendas Hoje
- Ticket Médio
- Produtos com Estoque Baixo (badge de alerta)

**Linha 2 — Gráfico + Cards laterais:**
- Gráfico de vendas por período (7 dias padrão) — Recharts LineChart
- Cards: Faturamento Semanal, Faturamento Mensal

**Linha 3 — Tabelas:**
- Produtos Mais Vendidos (top 5)
- Últimas Vendas (últimas 5)

**Linha 4 — Alertas (se houver):**
- Banner de produtos sem estoque
- Banner de produtos vencidos
- Banner de produtos próximos do vencimento

Filtro de período no topo da página (Hoje / Esta semana / Este mês / Personalizado).

---

### 3. PDV (`/pdv`) — TELA PRINCIPAL

Esta é a tela mais importante. Deve ser otimizada para velocidade máxima.

**Layout de duas colunas:**

**Coluna esquerda (60%) — Busca e produtos:**
- Campo de busca/barcode com foco automático ao carregar a página
- Atalho de teclado: `F2` para focar o campo de busca
- Resultados aparecem como cards clicáveis em tempo real
- Cada card de produto mostra: nome, SKU, preço, estoque disponível
- Produto com estoque zero aparece desabilitado
- Produto vencido aparece com badge "Vencido" e é não-clicável

**Coluna direita (40%) — Carrinho:**
- Lista de itens adicionados
- Para cada item: nome, quantidade (editável inline), preço unitário, subtotal
- Remover item com botão ×
- Alterar quantidade com + / − ou digitando diretamente
- Desconto por item (valor fixo ou %) — acessível via ícone de edição
- Seção de cliente: botão "Selecionar Cliente" abre popover de busca
- Desconto total (valor fixo ou %)
- Subtotal, Desconto Total, **Valor Total** (destaque visual)
- Seleção de método de pagamento (botões visuais: Dinheiro, Pix, Débito, Crédito, Outro)
- Campo de observação (opcional, colapsável)
- Botão **FINALIZAR VENDA** — grande, verde, atalho `F12`
- Botão Limpar carrinho (ghost, com confirmação)

**Comportamentos críticos:**
- Adicionar produto pelo Enter no campo de busca
- Ao adicionar produto já no carrinho: incrementar quantidade
- Feedback visual imediato ao adicionar (animação de slide-in)
- Modal de confirmação antes de finalizar (resumo da venda)
- Após venda finalizada: limpar carrinho, focar busca, exibir toast de sucesso com número da venda
- Atalhos:
  - `F2` — focar busca de produto
  - `F10` — selecionar cliente
  - `F12` — finalizar venda
  - `Esc` — limpar busca

---

### 4. Vendas (`/vendas`)

Lista paginada de todas as vendas com:
- Filtros: período, cliente, método de pagamento, status
- Colunas: Nº Venda, Data/Hora, Cliente, Itens, Total, Pagamento, Status, Ações
- Ação: Ver detalhes, Cancelar (se COMPLETED)
- Exportar PDF da listagem

**Detalhe da venda (`/vendas/[id]`):**
- Informações completas da venda
- Lista de itens com snapshot de preço
- Histórico de status
- Botão cancelar (com modal de confirmação + campo de motivo obrigatório)

---

### 5. Produtos (`/produtos`)

Lista paginada com:
- Busca por nome/SKU/barcode
- Filtro por categoria e status
- Colunas: Nome, SKU, Categoria, Preço Custo, Preço Venda, Estoque, Status, Validade, Ações
- Ações: Editar, Ativar/Desativar
- Botão "Novo Produto"

**Formulário de produto (modal ou página):**
- Todos os campos do domínio
- Campo "Controla validade" como toggle — ao ativar, exibir campo de data
- Cálculo automático da margem de lucro ao preencher custo e venda
- Preview da margem em tempo real
- Upload de imagem (opcional)

---

### 6. Categorias (`/categorias`)

Listagem simples com:
- Nome, Status, Nº de Produtos vinculados
- Criar, Editar inline, Ativar/Desativar
- Não permite desativar se houver produtos ativos vinculados

---

### 7. Clientes (`/clientes`)

Lista paginada com busca por nome, telefone, CPF:
- Colunas: Nome, Telefone, Email, CPF (mascarado), Última Compra, Total Gasto, Ações
- Botão "Novo Cliente"

**Perfil do cliente (`/clientes/[id]`):**
- Dados cadastrais
- Estatísticas: total gasto, nº de compras, ticket médio, última compra
- Histórico de compras (tabela paginada)

---

### 8. Estoque (`/estoque`)

**Tabs:**
1. **Visão Geral** — tabela de todos os produtos com estoque atual, mínimo e status
2. **Movimentações** — histórico completo de entradas/saídas/ajustes
3. **Alertas** — produtos abaixo do mínimo, vencidos, próximos do vencimento

Ação: Ajustar estoque (modal com tipo: entrada/saída/ajuste + motivo obrigatório)

---

### 9. Financeiro (`/financeiro`)

**Cards de resumo no topo:**
- Receitas do período
- Despesas do período
- Saldo (receitas - despesas)

**Tabs:**
1. **Despesas** — lista de despesas com filtro por período e categoria, botão "Nova Despesa"
2. **Resumo** — gráfico de receitas vs despesas por mês

Formulário de despesa: descrição, categoria (select), valor, data, observação.

---

### 10. Relatórios (`/relatorios`)

Cards de relatórios disponíveis:
- Relatório de Vendas
- Relatório de Produtos
- Relatório de Estoque
- Relatório Financeiro
- Relatório de Clientes

Ao clicar em um card:
- Abre painel lateral com filtros específicos do relatório
- Botão "Gerar PDF" — chama endpoint do backend e faz download automático
- Loading state durante geração

---

### 11. Configurações (`/configuracoes`)

Campos:
- Nome do estabelecimento
- Dias de alerta de validade (padrão: 30)
- Outras configurações futuras

---

## COMPONENTES CRÍTICOS

### `lib/api/client.ts`

Criar wrapper de fetch com:
- Injeção automática do token JWT no header Authorization
- Interceptor de resposta: se 401 → limpar token e redirecionar para `/login`
- Tratamento de erros padronizado: extrair `error.message` da resposta da API
- Tipos genéricos: `APIResponse<T>` e `PaginatedResponse<T>`
- Suporte a download de arquivo (para relatórios PDF)

```typescript
interface APIResponse<T> {
  success: boolean;
  data: T;
  meta?: PaginationMeta;
}

interface DomainError {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
  timestamp: string;
  requestId: string;
}
```

### `store/pdvStore.ts`

Estado Zustand do PDV:

```typescript
interface CartItem {
  productId: string;
  name: string;
  sku: string;
  unitPrice: number;
  quantity: number;
  discount: number;
  discountType: 'fixed' | 'percent';
  subtotal: number;
}

interface PDVStore {
  items: CartItem[];
  customerId: string | null;
  customerName: string | null;
  paymentMethod: PaymentMethod | null;
  discount: number;
  discountType: 'fixed' | 'percent';
  notes: string;

  // Computed (via getters)
  subtotal: number;
  totalDiscount: number;
  total: number;

  // Actions
  addItem: (product: Product) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  updateItemDiscount: (productId: string, discount: number, type: 'fixed' | 'percent') => void;
  setCustomer: (id: string | null, name: string | null) => void;
  setPaymentMethod: (method: PaymentMethod) => void;
  setDiscount: (value: number, type: 'fixed' | 'percent') => void;
  setNotes: (notes: string) => void;
  clear: () => void;
}
```

### `components/common/DataTable.tsx`

Tabela genérica baseada em TanStack Table:
- Suporte a sorting por coluna
- Suporte a paginação (controlada externamente)
- Loading skeleton de linhas
- Empty state quando não há dados
- Células customizáveis via `columnDef`

---

## FORMATAÇÃO REGIONAL

Toda formatação de moeda e data deve ser em pt-BR:

```typescript
// currency.ts
export const formatCurrency = (value: number): string =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);

// date.ts
export const formatDate = (date: string | Date): string =>
  format(new Date(date), 'dd/MM/yyyy', { locale: ptBR });

export const formatDateTime = (date: string | Date): string =>
  format(new Date(date), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
```

---

## ACESSIBILIDADE E UX

- Foco automático no campo de busca do PDV ao carregar
- Navegação por teclado em modais (Tab, Esc para fechar)
- ARIA labels em botões sem texto visível
- Feedback de loading em todas as ações assíncronas (botões com spinner)
- Toasts de sucesso e erro em todas as operações (via Sonner)
- Confirmação obrigatória para ações destrutivas (cancelar venda, deletar)
- Skeleton loaders em vez de spinners centralizados onde possível
- Tabelas responsivas com scroll horizontal em mobile

---

## VARIÁVEIS DE AMBIENTE

`.env.local.example`:
```env
NEXT_PUBLIC_API_URL=http://localhost:8080/api/v1
```

---

## LAYOUT PRINCIPAL (Sidebar)

Sidebar esquerda fixa (240px) com:

**Logo/Nome do sistema** no topo

**Navegação:**
- Dashboard (ícone: LayoutDashboard)
- PDV (ícone: ShoppingCart) — destaque visual, é a ação principal
- Vendas (ícone: Receipt)
- Produtos (ícone: Package)
- Categorias (ícone: Tag)
- Clientes (ícone: Users)
- Estoque (ícone: Warehouse) com badge de alerta se houver estoque baixo
- Financeiro (ícone: DollarSign)
- Relatórios (ícone: FileText)
- Configurações (ícone: Settings) — no rodapé da sidebar

**Rodapé da sidebar:**
- Avatar + nome do usuário + botão de logout

Sidebar colapsável para 64px (apenas ícones) com toggle.

---

## REGRAS GERAIS DE DESENVOLVIMENTO

1. **Nunca** usar `any` em TypeScript
2. **Nunca** fazer fetch direto dentro de componentes — sempre via React Query hooks
3. **Nunca** duplicar lógica de formatação — usar funções de `lib/utils/`
4. **Nunca** hardcodar URLs — sempre via `process.env.NEXT_PUBLIC_API_URL`
5. Erros de API sempre exibidos via toast com a mensagem retornada pelo backend
6. Loading states em todo botão de ação assíncrona
7. Validação de formulários com Zod no frontend — complementar à validação do backend
8. Números monetários sempre formatados com `formatCurrency`
9. Datas sempre formatadas com `formatDate` ou `formatDateTime`
10. Componentes de página exportam `default`, componentes reutilizáveis exportam `named`
11. Separar lógica de negócio (hooks) de lógica de apresentação (componentes)
12. Criar `ErrorBoundary` para capturar erros inesperados por seção

---

## CHECKLIST FINAL

- [ ] Login funcionando com persistência de token
- [ ] Sidebar com navegação ativa destacada
- [ ] PDV: busca, adicionar produto, carrinho, finalizar venda
- [ ] PDV: atalhos de teclado funcionando
- [ ] PDV: feedback visual após venda
- [ ] Dashboard: métricas carregando da API
- [ ] Dashboard: gráfico de vendas funcionando
- [ ] Listagem de produtos com filtros e paginação
- [ ] Formulário de produto completo com validação
- [ ] Listagem de clientes com busca
- [ ] Histórico de compras por cliente
- [ ] Listagem de vendas com filtros
- [ ] Detalhe de venda com opção de cancelamento
- [ ] Tela de estoque com alertas
- [ ] Ajuste de estoque funcionando
- [ ] Tela financeira com despesas
- [ ] Geração de relatórios em PDF com download automático
- [ ] Formatação de moeda em pt-BR em toda a aplicação
- [ ] Formatação de datas em pt-BR em toda a aplicação
- [ ] Toasts de feedback em todas as operações
- [ ] Loading states em todas as ações
- [ ] Confirmação antes de ações destrutivas
- [ ] Responsividade básica (pelo menos em tablets)
- [ ] Nenhum `any` em TypeScript
- [ ] `.env.local.example` atualizado

---

## ENTREGA

Ao finalizar, apresentar:

1. Estrutura de pastas criada
2. Páginas implementadas
3. Como executar localmente (`npm run dev`)
4. Variáveis de ambiente necessárias
5. Componentes reutilizáveis criados
6. Hooks customizados criados
7. Possíveis melhorias futuras de UX
