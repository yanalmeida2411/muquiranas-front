/**
 * Chaves de cache centralizadas.
 * Manter tudo aqui evita invalidacoes que erram o alvo por string divergente.
 */
export const queryKeys = {
  auth: {
    me: ["auth", "me"] as const,
  },
  products: {
    all: ["products"] as const,
    list: (params: object) => ["products", "list", params] as const,
    detail: (id: string) => ["products", "detail", id] as const,
    search: (q: string) => ["products", "search", q] as const,
  },
  categories: {
    all: ["categories"] as const,
    list: (params: object) => ["categories", "list", params] as const,
    detail: (id: string) => ["categories", "detail", id] as const,
  },
  customers: {
    all: ["customers"] as const,
    list: (params: object) => ["customers", "list", params] as const,
    detail: (id: string) => ["customers", "detail", id] as const,
    history: (id: string, params: object) => ["customers", "history", id, params] as const,
    stats: (id: string) => ["customers", "stats", id] as const,
  },
  sales: {
    all: ["sales"] as const,
    list: (params: object) => ["sales", "list", params] as const,
    detail: (id: string) => ["sales", "detail", id] as const,
  },
  tabs: {
    all: ["tabs"] as const,
    list: (params: object) => ["tabs", "list", params] as const,
    detail: (id: string) => ["tabs", "detail", id] as const,
    summary: ["tabs", "summary"] as const,
  },
  cash: {
    all: ["cash"] as const,
    list: (params: object) => ["cash", "list", params] as const,
    detail: (id: string) => ["cash", "detail", id] as const,
    movements: (id: string, params: object) => ["cash", "movements", id, params] as const,
    /** Vendas de um turno — alimenta o detalhamento administrativo do caixa. */
    sales: (id: string, params: object) => ["cash", "sales", id, params] as const,
    /** Turno aberto do operador logado — alimenta o indicador da sidebar. */
    current: ["cash", "current"] as const,
  },
  inventory: {
    all: ["inventory"] as const,
    list: (params: object) => ["inventory", "list", params] as const,
    lowStock: ["inventory", "low-stock"] as const,
    outOfStock: ["inventory", "out-of-stock"] as const,
    expired: ["inventory", "expired"] as const,
    expiring: (days: number) => ["inventory", "expiring", days] as const,
    movements: (params: object) => ["inventory", "movements", params] as const,
  },
  expenses: {
    all: ["expenses"] as const,
    list: (params: object) => ["expenses", "list", params] as const,
    detail: (id: string) => ["expenses", "detail", id] as const,
  },
  dashboard: {
    all: ["dashboard"] as const,
    overview: (params: object) => ["dashboard", "overview", params] as const,
    salesChart: (params: object) => ["dashboard", "sales-chart", params] as const,
    topProducts: (params: object) => ["dashboard", "top-products", params] as const,
    topCustomers: (params: object) => ["dashboard", "top-customers", params] as const,
    paymentMethods: (params: object) => ["dashboard", "payment-methods", params] as const,
    financial: (params: object) => ["dashboard", "financial", params] as const,
    alerts: ["dashboard", "alerts"] as const,
    recentSales: (limit: number) => ["dashboard", "recent-sales", limit] as const,
  },
  settings: {
    all: ["settings"] as const,
  },
  audit: {
    all: ["audit"] as const,
    list: (params: object) => ["audit", "list", params] as const,
  },
  analytics: {
    all: ["analytics"] as const,
    overview: (params: object) => ["analytics", "overview", params] as const,
    salesByDay: (params: object) => ["analytics", "sales-by-day", params] as const,
    salesByHour: (params: object) => ["analytics", "sales-by-hour", params] as const,
    salesByWeekday: (params: object) => ["analytics", "sales-by-weekday", params] as const,
    heatmap: (params: object) => ["analytics", "heatmap", params] as const,
    profitability: (params: object) => ["analytics", "profitability", params] as const,
    productPairs: (params: object) => ["analytics", "product-pairs", params] as const,
    customerBehavior: (id: string, params: object) =>
      ["analytics", "customer-behavior", id, params] as const,
    customerSegments: (params: object) => ["analytics", "customer-segments", params] as const,
    inactiveCustomers: (params: object) => ["analytics", "inactive-customers", params] as const,
    forgottenProducts: (params: object) => ["analytics", "forgotten-products", params] as const,
    projection: (params: object) => ["analytics", "projection", params] as const,
    comparison: (mode: string) => ["analytics", "comparison", mode] as const,
    insights: (params: object) => ["analytics", "insights", params] as const,
  },
  goals: {
    all: ["goals"] as const,
    list: (params: object) => ["goals", "list", params] as const,
    current: ["goals", "current"] as const,
  },
  loyalty: {
    all: ["loyalty"] as const,
    account: (customerId: string) => ["loyalty", "account", customerId] as const,
    transactions: (params: object) => ["loyalty", "transactions", params] as const,
    ranking: (params: object) => ["loyalty", "ranking", params] as const,
    config: ["loyalty", "config"] as const,
    rewards: (params: object) => ["loyalty", "rewards", params] as const,
    redemptions: (params: object) => ["loyalty", "redemptions", params] as const,
  },
  suppliers: {
    all: ["suppliers"] as const,
    list: (params: object) => ["suppliers", "list", params] as const,
    detail: (id: string) => ["suppliers", "detail", id] as const,
    stats: (id: string) => ["suppliers", "stats", id] as const,
    purchases: (id: string, params: object) => ["suppliers", "purchases", id, params] as const,
    /** Agregado montado no front a partir de produtos + entradas de estoque. */
    derived: ["suppliers", "derived"] as const,
  },
  users: {
    all: ["users"] as const,
    list: (params: object) => ["users", "list", params] as const,
    detail: (id: string) => ["users", "detail", id] as const,
  },
} as const;

/**
 * Uma venda ou comanda mexe em estoque, dashboard e listagens ao mesmo tempo.
 * Estes grupos evitam esquecer alguma invalidacao.
 */
export const invalidationGroups = {
  afterSale: [
    queryKeys.sales.all,
    queryKeys.products.all,
    queryKeys.inventory.all,
    queryKeys.dashboard.all,
    queryKeys.customers.all,
    // Uma venda em dinheiro entra na gaveta: o saldo esperado mudou.
    queryKeys.cash.all,
    // E, com fidelidade ligada, gera pontos.
    queryKeys.loyalty.all,
    queryKeys.analytics.all,
    queryKeys.goals.all,
  ],
  afterTabChange: [
    queryKeys.tabs.all,
    queryKeys.products.all,
    queryKeys.inventory.all,
    queryKeys.dashboard.all,
  ],
  afterCashChange: [queryKeys.cash.all, queryKeys.dashboard.all],
  // Resgatar ou ajustar pontos mexe no saldo do cliente e no ranking.
  afterLoyaltyChange: [queryKeys.loyalty.all, queryKeys.customers.all],
  afterStockChange: [
    queryKeys.products.all,
    queryKeys.inventory.all,
    queryKeys.dashboard.all,
    // Uma entrada de estoque e uma compra: muda o historico do fornecedor.
    queryKeys.suppliers.all,
  ],
} as const;
