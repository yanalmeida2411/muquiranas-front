/**
 * Traducao da trilha de auditoria.
 *
 * O backend grava a acao como constante em UPPER_SNAKE ("SALE_CREATED") e ganha
 * acoes novas a cada modulo. O mapa abaixo cobre o que existe hoje.
 *
 * O QUE NAO ESTA NO MAPA TAMBEM SAI EM PORTUGUES. Antes, a acao desconhecida
 * era so "humanizada" — `SUPPLIER_CREATED` virava "Supplier created" na tela de
 * um sistema inteiro em portugues, e bastava o backend publicar um modulo novo
 * para o ingles reaparecer sozinho na auditoria. Agora a constante e traduzida
 * termo a termo: entidade + verbo, com concordancia de genero. So sobra em
 * ingles a palavra que nao existe em nenhum dos dois dicionarios — e ai a culpa
 * e de vocabulario faltando, nao de idioma.
 */

/** Como a linha deve ser pintada: acoes destrutivas pedem destaque. */
export type AuditTone = "neutral" | "positive" | "warning" | "danger";

interface AuditActionMeta {
  label: string;
  tone: AuditTone;
}

const ACTIONS: Record<string, AuditActionMeta> = {
  // Sessao
  LOGIN_SUCCESS: { label: "Entrada no sistema", tone: "neutral" },
  LOGIN_FAILED: { label: "Tentativa de entrada recusada", tone: "warning" },
  LOGOUT: { label: "Saída do sistema", tone: "neutral" },

  // Vendas
  SALE_CREATED: { label: "Venda registrada", tone: "positive" },
  SALE_CANCELLED: { label: "Venda cancelada", tone: "danger" },

  // Produtos e categorias
  PRODUCT_CREATED: { label: "Produto criado", tone: "neutral" },
  PRODUCT_UPDATED: { label: "Produto alterado", tone: "neutral" },
  PRODUCT_DELETED: { label: "Produto removido", tone: "danger" },
  CATEGORY_CREATED: { label: "Categoria criada", tone: "neutral" },
  CATEGORY_UPDATED: { label: "Categoria alterada", tone: "neutral" },
  CATEGORY_DELETED: { label: "Categoria removida", tone: "danger" },

  // Estoque
  INVENTORY_ADJUSTED: { label: "Estoque ajustado", tone: "warning" },

  // Caixa
  CASH_REGISTER_OPENED: { label: "Caixa aberto", tone: "neutral" },
  CASH_REGISTER_CLOSED: { label: "Caixa fechado", tone: "warning" },
  CASH_WITHDRAWAL: { label: "Sangria", tone: "warning" },
  CASH_SUPPLY: { label: "Suprimento", tone: "neutral" },
  CASH_ADJUSTMENT: { label: "Ajuste de caixa", tone: "danger" },

  // Comandas
  TAB_OPENED: { label: "Comanda aberta", tone: "neutral" },
  TAB_CLOSED: { label: "Comanda fechada", tone: "positive" },
  TAB_CANCELLED: { label: "Comanda cancelada", tone: "danger" },

  // Clientes
  CUSTOMER_CREATED: { label: "Cliente criado", tone: "neutral" },
  CUSTOMER_UPDATED: { label: "Cliente alterado", tone: "neutral" },

  // Fidelidade
  LOYALTY_EARNED: { label: "Pontos gerados", tone: "positive" },
  LOYALTY_REDEEMED: { label: "Pontos resgatados", tone: "warning" },
  LOYALTY_ADJUSTED: { label: "Pontos ajustados", tone: "danger" },
  REWARD_CREATED: { label: "Recompensa criada", tone: "neutral" },
  REWARD_UPDATED: { label: "Recompensa alterada", tone: "neutral" },

  // Despesas
  EXPENSE_CREATED: { label: "Despesa lançada", tone: "neutral" },
  EXPENSE_UPDATED: { label: "Despesa alterada", tone: "neutral" },
  EXPENSE_DELETED: { label: "Despesa removida", tone: "danger" },

  // Fornecedores
  SUPPLIER_CREATED: { label: "Fornecedor cadastrado", tone: "neutral" },
  SUPPLIER_UPDATED: { label: "Fornecedor alterado", tone: "neutral" },
  SUPPLIER_DELETED: { label: "Fornecedor removido", tone: "danger" },

  // Administracao
  USER_CREATED: { label: "Usuário criado", tone: "warning" },
  USER_UPDATED: { label: "Usuário alterado", tone: "warning" },
  USER_DELETED: { label: "Usuário desativado", tone: "danger" },
  /*
   * Cargo e permissao tem acao propria, separada de USER_UPDATED.
   *
   * Trocar o telefone de alguem e trocar o cargo de alguem chegavam na trilha
   * com o mesmo rotulo — e a segunda e a unica das duas que muda o que a pessoa
   * pode fazer no sistema. Quem audita procura exatamente por isso.
   */
  USER_ROLE_CHANGED: { label: "Cargo alterado", tone: "danger" },
  USER_PERMISSIONS_UPDATED: { label: "Permissões ajustadas", tone: "danger" },
  PERMISSION_GRANTED: { label: "Permissão concedida", tone: "danger" },
  PERMISSION_REVOKED: { label: "Permissão removida", tone: "danger" },
  USER_ROLE_MIGRATED: { label: "Cargo convertido pelo sistema", tone: "warning" },
  SETTINGS_UPDATED: { label: "Configurações alteradas", tone: "warning" },
  GOAL_CREATED: { label: "Meta definida", tone: "neutral" },
  GOAL_UPDATED: { label: "Meta alterada", tone: "neutral" },
  GOAL_DELETED: { label: "Meta removida", tone: "warning" },
};

/**
 * Vocabulario de traducao para acoes que ainda nao estao no mapa.
 *
 * A entidade carrega o genero porque o verbo concorda com ela: "Venda criada",
 * nao "Venda criado". Os verbos sao escritos no masculino e flexionados na
 * hora — todos terminam em -o, entao a troca por -a resolve os que precisam.
 */
interface EntityWord {
  label: string;
  feminine?: boolean;
}

const ENTITY_WORDS: Record<string, EntityWord> = {
  SALE: { label: "Venda", feminine: true },
  PRODUCT: { label: "Produto" },
  CATEGORY: { label: "Categoria", feminine: true },
  CUSTOMER: { label: "Cliente" },
  USER: { label: "Usuário" },
  CASH: { label: "Caixa" },
  REGISTER: { label: "Caixa" },
  TAB: { label: "Comanda", feminine: true },
  STOCK: { label: "Estoque" },
  INVENTORY: { label: "Estoque" },
  EXPENSE: { label: "Despesa", feminine: true },
  GOAL: { label: "Meta", feminine: true },
  REWARD: { label: "Recompensa", feminine: true },
  LOYALTY: { label: "Fidelidade", feminine: true },
  POINTS: { label: "Pontos" },
  SETTINGS: { label: "Configurações", feminine: true },
  SUPPLIER: { label: "Fornecedor" },
  PURCHASE: { label: "Compra", feminine: true },
  REPORT: { label: "Relatório" },
  PAYMENT: { label: "Pagamento" },
  DISCOUNT: { label: "Desconto" },
  ITEM: { label: "Item" },
  ORDER: { label: "Pedido" },
  SESSION: { label: "Sessão", feminine: true },
  PERMISSION: { label: "Permissão", feminine: true },
  ROLE: { label: "Cargo" },
  PERMISSIONS: { label: "Permissões", feminine: true },
  PRICE: { label: "Preço" },
  BACKUP: { label: "Backup" },
};

/** Verbos no masculino singular; a flexao para o feminino e automatica. */
const VERB_WORDS: Record<string, string> = {
  CREATE: "criado",
  CREATED: "criado",
  UPDATE: "alterado",
  UPDATED: "alterado",
  EDITED: "alterado",
  DELETE: "removido",
  DELETED: "removido",
  REMOVED: "removido",
  CANCELLED: "cancelado",
  CANCELED: "cancelado",
  OPENED: "aberto",
  CLOSED: "fechado",
  ADJUSTED: "ajustado",
  EARNED: "gerado",
  GENERATED: "gerado",
  REDEEMED: "resgatado",
  EXPORTED: "exportado",
  PRINTED: "impresso",
  TRANSFERRED: "transferido",
  SPLIT: "dividido",
  RESTORED: "restaurado",
  ACTIVATED: "ativado",
  DEACTIVATED: "desativado",
  GRANTED: "concedido",
  REVOKED: "removido",
  CHANGED: "alterado",
  MIGRATED: "convertido",
  APPROVED: "aprovado",
  REJECTED: "recusado",
  FINISHED: "concluído",
  COMPLETED: "concluído",
  SUCCESS: "concluído",
  FAILED: "recusado",
};

/** "criado" + feminino -> "criada". Verbo que nao termina em -o fica como esta. */
function agree(verb: string, feminine: boolean): string {
  if (!feminine) return verb;
  return verb.endsWith("o") ? `${verb.slice(0, -1)}a` : verb;
}

/**
 * Traduz uma acao que nao esta no mapa, termo a termo.
 *
 * "SUPPLIER_INVOICE_CREATED" -> "Fornecedor criado" (o termo do meio nao esta
 * no vocabulario e e ignorado); "WEBHOOK_SENT" -> "Webhook sent", porque
 * inventar uma traducao errada e pior do que mostrar a constante como veio.
 */
function translate(action: string): string {
  const parts = action.toUpperCase().split("_").filter(Boolean);
  if (parts.length === 0) return action;

  const entity = parts.map((part) => ENTITY_WORDS[part]).find(Boolean);
  const verb = [...parts]
    .reverse()
    .map((part) => VERB_WORDS[part])
    .find(Boolean);

  if (entity && verb) return `${entity.label} ${agree(verb, Boolean(entity.feminine))}`;
  if (entity) return entity.label;
  if (verb) return verb.charAt(0).toUpperCase() + verb.slice(1);

  // Sem nada reconhecido: pelo menos nao mostra UPPER_SNAKE cru na tela.
  const words = action.toLowerCase().replace(/_/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function auditActionLabel(action: string): string {
  return ACTIONS[action]?.label ?? translate(action);
}

export function auditActionTone(action: string): AuditTone {
  if (ACTIONS[action]) return ACTIONS[action].tone;
  // Acao nova e destrutiva ainda merece o vermelho, mesmo sem estar no mapa.
  if (/(DELETED|REMOVED|CANCELLED|CANCELED)$/.test(action)) return "danger";
  if (/(FAILED|REJECTED|ADJUSTED)$/.test(action)) return "warning";
  return "neutral";
}

/** Ações conhecidas, para alimentar o filtro. */
export const KNOWN_AUDIT_ACTIONS = Object.keys(ACTIONS).sort((a, b) =>
  auditActionLabel(a).localeCompare(auditActionLabel(b), "pt-BR"),
);

/** Entidades auditadas, para o filtro por área do sistema. */
export const AUDIT_ENTITIES: { value: string; label: string }[] = [
  { value: "Sale", label: "Vendas" },
  { value: "Product", label: "Produtos" },
  { value: "Category", label: "Categorias" },
  { value: "Customer", label: "Clientes" },
  { value: "CashRegister", label: "Caixa" },
  { value: "Tab", label: "Comandas" },
  { value: "StockMovement", label: "Estoque" },
  { value: "Supplier", label: "Fornecedores" },
  { value: "Expense", label: "Despesas" },
  { value: "LoyaltyAccount", label: "Fidelidade" },
  { value: "User", label: "Usuários" },
  { value: "UserPermission", label: "Permissões" },
  { value: "Settings", label: "Configurações" },
  { value: "SalesGoal", label: "Metas" },
];

const TONE_VARIANT: Record<AuditTone, "neutral" | "success" | "warning" | "danger"> = {
  neutral: "neutral",
  positive: "success",
  warning: "warning",
  danger: "danger",
};

export function auditToneVariant(action: string) {
  return TONE_VARIANT[auditActionTone(action)];
}
