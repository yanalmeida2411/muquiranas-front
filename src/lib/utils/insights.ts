/**
 * Para onde cada insight leva.
 *
 * O backend manda um `link` junto do insight, mas ele foi escrito contra rotas
 * que este front nao tem (ver CONTRACT-DELTA-BACKEND, secao `/insights`:
 * "os link que eu emiti assumem estas rotas — se as suas forem outras, me
 * avise"). `/analytics/movimento`, `/analytics/cesta` e `/produtos/:id` nunca
 * existiram aqui: as abas de analytics sao estado interno da propria pagina e
 * produto nao tem tela de detalhe. O resultado era um clique que abria o
 * not-found — ou pior, nao abria nada.
 *
 * Este modulo traduz o que vem da API para as rotas REAIS do projeto e recusa o
 * destino quando o perfil nao pode abri-lo. Nao inventa tela: todo destino aqui
 * existe em `src/app/(dashboard)`.
 */
import type { Capability } from "@/lib/permissions";
import type { Insight } from "@/types/analytics";

/** Capability exigida por cada area de destino. Sem entrada = aberto a todos. */
const ROUTE_CAPABILITY: Record<string, Capability> = {
  "/": "dashboard.view",
  "/analytics": "analytics.view",
  "/metas": "goals.manage",
  "/financeiro": "financial.view",
  "/relatorios": "reports.generate",
  "/fidelidade": "loyalty.operate",
  "/fornecedores": "suppliers.manage",
  "/usuarios": "users.manage",
  "/auditoria": "audit.view",
};

/** Rotulo do botao por area — diz para onde o clique leva antes do clique. */
const ROUTE_LABEL: Record<string, string> = {
  "/": "Ver no dashboard",
  "/analytics": "Ver em analytics",
  "/caixa": "Ver o caixa",
  "/clientes": "Ver clientes",
  "/comandas": "Ver comandas",
  "/estoque": "Ver no estoque",
  "/financeiro": "Ver no financeiro",
  "/fidelidade": "Ver o Clube",
  "/fornecedores": "Ver fornecedores",
  "/metas": "Ver as metas",
  "/produtos": "Ver produtos",
  "/relatorios": "Gerar relatório",
  "/vendas": "Ver vendas",
};

/**
 * Reescritas dos links legados do backend para as rotas deste front.
 * A ordem importa: a primeira que casar vence.
 */
const REWRITES: { match: RegExp; to: (groups: RegExpMatchArray) => string }[] = [
  // As "sub-rotas" de analytics sao abas da mesma pagina.
  { match: /^\/analytics\/(movimento|horarios?|heatmap)\b/, to: () => "/analytics?aba=movimento" },
  {
    match: /^\/analytics\/(cesta|combos?|produtos|rentabilidade)\b/,
    to: () => "/analytics?aba=produtos",
  },
  { match: /^\/analytics\/(clientes|segmentos?)\b/, to: () => "/analytics?aba=clientes" },
  { match: /^\/analytics\/(projecao|previsao)\b/, to: () => "/analytics?aba=projecao" },

  // Produto nao tem tela de detalhe: a listagem abre o cadastro do id pedido.
  { match: /^\/produtos\/([A-Za-z0-9-]+)$/, to: (groups) => `/produtos?produto=${groups[1]}` },

  // Segmento de cliente vive no painel de analytics, que e onde a lista de
  // inativos/VIPs realmente aparece — /clientes nao filtra por segmento.
  { match: /^\/clientes\?segmento=/, to: () => "/analytics?aba=clientes" },

  // Alertas de validade e estoque tem aba propria em /estoque.
  {
    match: /^\/estoque\?filtro=(vencendo|vencidos|validade|baixo|sem-estoque)/,
    to: () => "/estoque?tab=alertas",
  },
  // "Parado" e leitura de venda, nao de saldo: quem responde e o painel de
  // produtos esquecidos, em analytics.
  { match: /^\/estoque\?filtro=(parados?|encalhados?)/, to: () => "/analytics?aba=produtos" },
];

/** Destino por tipo de insight, quando o link nao veio ou nao serve. */
const BY_TYPE: Record<string, string> = {
  REVENUE_TREND: "/analytics?aba=movimento",
  PEAK_PERIOD: "/analytics?aba=movimento",
  INACTIVE_CUSTOMERS: "/analytics?aba=clientes",
  EXPIRING_PRODUCTS: "/estoque?tab=alertas",
  STUCK_STOCK: "/analytics?aba=produtos",
  DECLINING_PRODUCT: "/analytics?aba=produtos",
  TOP_PROFIT_PRODUCT: "/analytics?aba=produtos",
  PRODUCT_PAIR: "/analytics?aba=produtos",
  GOAL_PROJECTION: "/metas",
};

/**
 * Ultimo recurso: o assunto lido do proprio nome do tipo.
 * Serve para um insight novo do backend nao nascer sem destino — CASH_SHORTAGE,
 * SUPPLIER_PRICE_UP e o que mais vier caem na tela do assunto.
 */
const BY_KEYWORD: { keyword: string; href: string }[] = [
  { keyword: "SUPPLIER", href: "/fornecedores" },
  { keyword: "FORNECEDOR", href: "/fornecedores" },
  { keyword: "CASH", href: "/caixa" },
  { keyword: "CAIXA", href: "/caixa" },
  { keyword: "EXPENSE", href: "/financeiro" },
  { keyword: "FINANC", href: "/financeiro" },
  { keyword: "PROFIT", href: "/financeiro" },
  { keyword: "GOAL", href: "/metas" },
  { keyword: "LOYALTY", href: "/fidelidade" },
  { keyword: "TAB", href: "/comandas" },
  { keyword: "CUSTOMER", href: "/analytics?aba=clientes" },
  { keyword: "STOCK", href: "/estoque?tab=alertas" },
  { keyword: "INVENTORY", href: "/estoque" },
  { keyword: "EXPIR", href: "/estoque?tab=alertas" },
  { keyword: "PRODUCT", href: "/produtos" },
  { keyword: "SALE", href: "/vendas" },
  { keyword: "REVENUE", href: "/analytics?aba=movimento" },
];

/** Rotas que este front realmente serve. Um link fora daqui e descartado. */
const KNOWN_ROUTES = new Set([
  "/",
  "/analytics",
  "/auditoria",
  "/caixa",
  "/categorias",
  "/clientes",
  "/comandas",
  "/configuracoes",
  "/estoque",
  "/fidelidade",
  "/financeiro",
  "/fornecedores",
  "/metas",
  "/pdv",
  "/produtos",
  "/relatorios",
  "/usuarios",
  "/vendas",
]);

/** "/vendas/123?x=1" -> "/vendas" */
export function basePath(href: string): string {
  const path = href.split("?")[0].split("#")[0];
  const [, first = ""] = path.split("/");
  return first ? `/${first}` : "/";
}

/** Rotas que aceitam `/base/:id` — as demais so existem como listagem. */
const ROUTES_WITH_DETAIL = new Set(["/clientes", "/comandas", "/vendas"]);

function normalize(link: string): string | null {
  const href = link.trim();
  if (!href.startsWith("/")) return null;

  for (const rule of REWRITES) {
    const groups = href.match(rule.match);
    if (groups) return rule.to(groups);
  }

  const base = basePath(href);
  if (!KNOWN_ROUTES.has(base)) return null;

  // Detalhe de recurso que nao tem pagina propria: cai na listagem da area, que
  // e melhor destino do que um 404.
  const hasSegment = href.split("?")[0].replace(/\/+$/, "").split("/").length > 2;
  if (hasSegment && !ROUTES_WITH_DETAIL.has(base)) return base;

  return href;
}

export interface InsightAction {
  href: string;
  label: string;
}

/**
 * Destino final do insight, ja filtrado pela permissao do perfil.
 *
 * `can` e o mesmo `useAuth().can` — passado como argumento para esta funcao
 * continuar pura e testavel. Devolve `null` quando nao ha destino honesto: sem
 * link e sem tipo reconhecido, ou quando a tela existe mas o perfil nao entra
 * nela (mandar o vendedor para /analytics seria trocar um clique morto por um
 * "sem permissao").
 */
export function resolveInsightAction(
  insight: Pick<Insight, "type" | "link">,
  can: (capability: Capability) => boolean,
): InsightAction | null {
  const type = (insight.type ?? "").toUpperCase();

  const href =
    normalize(insight.link ?? "") ??
    BY_TYPE[type] ??
    BY_KEYWORD.find((entry) => type.includes(entry.keyword))?.href ??
    null;

  if (!href) return null;

  const base = basePath(href);
  const required = ROUTE_CAPABILITY[base];
  if (required && !can(required)) return null;

  return { href, label: ROUTE_LABEL[base] ?? "Abrir" };
}
