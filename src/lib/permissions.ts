/**
 * Permissoes: o que o cargo da, e o que o administrador ajusta por pessoa.
 *
 * Este arquivo decide o que cada usuario VE. Ele nao decide o que cada usuario
 * PODE — quem decide isso e o backend, que rejeita com 403 FORBIDDEN. Esconder
 * um botao e conveniencia de interface: evita que o operador tente uma acao que
 * vai falhar. Nunca e a barreira de seguranca.
 *
 * O modelo tem duas camadas:
 *
 * 1. **Cargo** (`Role`) — o padrao. ADMIN pode tudo; os outros quatro carregam
 *    o conjunto declarado em `ROLE_CAPABILITIES`.
 * 2. **Ajuste individual** (`UserPermissions`) — um DELTA sobre o cargo:
 *    `granted` libera o que o cargo nao da, `revoked` tira o que o cargo da.
 *
 * Delta, e nao lista fechada, de proposito: uma lista fechada congela o usuario
 * no dia em que foi salva — capability criada depois nao chegaria a ninguem sem
 * reeditar todo mundo. Com delta, o cargo continua sendo a regra e o ajuste
 * continua sendo excecao visivel.
 *
 * Regra pratica ao adicionar uma capability nova: se o endpoint correspondente
 * no backend nao estiver protegido, a capability aqui e decorativa. Nesse caso o
 * lugar de corrigir e o backend, e o pedido vai para o CONTRACT
 * (ver CONTRACT-DELTA-PERMISSOES.md).
 */
import type { Role } from "@/types/common";

/**
 * As acoes que o sistema reconhece. Nomeadas pelo que o usuario faz, nao pela
 * rota — "cancelar venda" sobrevive a uma renomeacao de endpoint.
 */
export type Capability =
  // Operacao de balcao — o vendedor precisa de tudo isso para trabalhar.
  | "sales.create"
  | "sales.view"
  | "tabs.operate"
  | "products.view"
  | "customers.view"
  | "customers.manage"
  | "inventory.view"
  | "cash.open"
  | "cash.close"
  | "cash.movement"
  // Restrito ao administrador.
  | "dashboard.view"
  | "sales.cancel"
  | "products.manage"
  | "categories.manage"
  | "inventory.adjust"
  | "cash.reopen"
  | "cash.history"
  | "financial.view"
  | "expenses.manage"
  | "analytics.view"
  | "reports.generate"
  | "loyalty.operate"
  | "loyalty.configure"
  | "goals.manage"
  | "suppliers.manage"
  | "users.manage"
  | "audit.view"
  | "settings.manage";

/**
 * Ajuste individual sobre o cargo.
 *
 * Ausente (ou vazio) significa "segue o cargo" — que e como todo usuario criado
 * antes desta funcionalidade se comporta, sem migracao de dados.
 */
export interface UserPermissions {
  /** Liberado alem do que o cargo da. */
  granted?: Capability[];
  /** Bloqueado apesar de o cargo dar. */
  revoked?: Capability[];
}

/** O minimo necessario para decidir uma permissao. */
export interface PermissionSubject {
  role: Role;
  permissions?: UserPermissions | null;
}

/**
 * O CONJUNTO DE CADA CARGO.
 *
 * Cinco cargos, definidos pelo que a pessoa faz no bar — nao por nivel de
 * hierarquia. Quem esta no balcao precisa de um conjunto; quem confere o
 * dinheiro precisa de outro; e os dois se cruzam sem um conter o outro.
 *
 * ADMIN nao aparece no mapa: ele recebe tudo por regra, e listar as
 * capabilities dele criaria um segundo lugar para esquecer de atualizar quando
 * uma capability nova entrar no catalogo.
 */
const ROLE_CAPABILITIES: Record<Exclude<Role, "ADMIN">, ReadonlySet<Capability>> = {
  /**
   * GERENTE — toca o bar inteiro, menos o sistema.
   *
   * O corte nao e por importancia, e por natureza: gerente resolve problema de
   * operacao (produto, estoque, fornecedor, meta, numero do mes). Criar usuario,
   * mudar cargo, alterar dados da empresa e ler a trilha de auditoria sao
   * decisoes SOBRE o sistema, e quem responde por elas e o dono.
   *
   * `cash.reopen` fica de fora pelo mesmo motivo que existe: reabrir um turno
   * fechado desfaz uma conferencia ja assinada. Se o gerente puder reabrir o
   * proprio erro, a conferencia deixa de valer como conferencia.
   */
  MANAGER: new Set<Capability>([
    "sales.create",
    "sales.view",
    "sales.cancel",
    "tabs.operate",
    "products.view",
    "products.manage",
    "categories.manage",
    "customers.view",
    "customers.manage",
    "inventory.view",
    "inventory.adjust",
    "suppliers.manage",
    "cash.open",
    "cash.close",
    "cash.movement",
    "cash.history",
    "dashboard.view",
    "analytics.view",
    "goals.manage",
    "financial.view",
    "expenses.manage",
    "reports.generate",
    "loyalty.operate",
    "loyalty.configure",
  ]),

  /**
   * FINANCEIRO — le e confere dinheiro; nao vende e nao mexe no catalogo.
   *
   * Tem `cash.history` (o historico de todos os turnos) porque conferir o mes
   * sem ver os turnos dos outros e impossivel. Nao tem `sales.create`: quem
   * fecha o caixa nao e quem opera a venda, e essa separacao e o unico controle
   * interno real que um bar pequeno consegue manter.
   *
   * `products.view`, `customers.view` e `inventory.view` entram porque um
   * relatorio de rentabilidade sem conseguir abrir o produto citado obriga a
   * pessoa a pedir print para outra.
   */
  FINANCE: new Set<Capability>([
    "sales.view",
    "products.view",
    "customers.view",
    "inventory.view",
    "cash.open",
    "cash.close",
    "cash.movement",
    "cash.history",
    "dashboard.view",
    "analytics.view",
    "goals.manage",
    "financial.view",
    "expenses.manage",
    "reports.generate",
  ]),

  /**
   * CAIXA — o operador do balcao.
   *
   * Este e EXATAMENTE o conjunto que o cargo SELLER tinha antes desta mudanca.
   * Nao e coincidencia: o "vendedor" do sistema antigo era, na pratica, quem
   * abria a gaveta e fechava o turno. Manter o conjunto intacto e o que permite
   * migrar os usuarios existentes para CAIXA sem ninguem perder acesso.
   * Ver CONTRACT-DELTA-CARGOS.md.
   */
  CASHIER: new Set<Capability>([
    "sales.create",
    "sales.view",
    "tabs.operate",
    "products.view",
    "customers.view",
    "customers.manage",
    "inventory.view",
    "cash.open",
    "cash.close",
    "cash.movement",
    "loyalty.operate",
  ]),

  /**
   * VENDEDOR — vende, e so.
   *
   * A diferenca para CAIXA e a gaveta: o vendedor lanca comanda e fecha venda,
   * mas nao abre, nao sangra e nao fecha caixa. Num bar com garcom de salao e um
   * caixa fixo, e essa a divisao — e sem ela nao ha como responsabilizar
   * ninguem por uma diferenca no fechamento.
   *
   * Nao tem `inventory.view`: conferir saldo nao faz parte de atender mesa, e o
   * PDV ja bloqueia produto sem estoque na hora de vender.
   */
  SELLER: new Set<Capability>([
    "sales.create",
    "sales.view",
    "tabs.operate",
    "products.view",
    "customers.view",
    "customers.manage",
    "loyalty.operate",
  ]),
};

/**
 * Reporta se o CARGO, sozinho, permite a acao. Ignora ajuste individual.
 *
 * Cargo desconhecido responde `false` em tudo. Isso importa: se o backend
 * publicar um cargo novo antes do front conhece-lo, a pessoa entra com a tela
 * vazia — chato, porem seguro — em vez de o front assumir um padrao generoso.
 */
export function roleCan(role: Role | undefined, capability: Capability): boolean {
  if (!role) return false;
  if (role === "ADMIN") return true;
  return ROLE_CAPABILITIES[role]?.has(capability) ?? false;
}

/**
 * Reporta se ESTE usuario pode executar a acao — cargo + ajuste individual.
 *
 * `revoked` vence `granted`: entre liberar e bloquear a mesma acao, o bloqueio
 * e a leitura conservadora, e a tela nunca deve oferecer mais do que o
 * administrador quis dar.
 */
export function userCan(
  subject: PermissionSubject | undefined | null,
  capability: Capability,
): boolean {
  if (!subject) return false;
  const { granted, revoked } = subject.permissions ?? {};
  if (revoked?.includes(capability)) return false;
  if (granted?.includes(capability)) return true;
  return roleCan(subject.role, capability);
}

/** Versao para varias capabilities de uma vez — true se puder TODAS. */
export function roleCanAll(role: Role | undefined, capabilities: readonly Capability[]): boolean {
  return capabilities.every((capability) => roleCan(role, capability));
}

/** Idem, considerando o ajuste individual. */
export function userCanAll(
  subject: PermissionSubject | undefined | null,
  capabilities: readonly Capability[],
): boolean {
  return capabilities.every((capability) => userCan(subject, capability));
}

/**
 * De onde vem a permissao — o que a tela de usuarios precisa mostrar para o
 * administrador entender se aquele "sim" e do cargo ou de um ajuste dele.
 */
export type CapabilityOrigin = "role-allowed" | "role-denied" | "granted" | "revoked";

export function capabilityOrigin(
  subject: PermissionSubject | undefined | null,
  capability: Capability,
): CapabilityOrigin {
  if (!subject) return "role-denied";
  const { granted, revoked } = subject.permissions ?? {};
  const byRole = roleCan(subject.role, capability);
  if (revoked?.includes(capability)) return "revoked";
  if (granted?.includes(capability)) return byRole ? "role-allowed" : "granted";
  return byRole ? "role-allowed" : "role-denied";
}

/** Quantos ajustes individuais este usuario carrega — 0 = segue o cargo. */
export function overrideCount(subject: PermissionSubject | undefined | null): number {
  if (!subject) return 0;
  const { granted = [], revoked = [] } = subject.permissions ?? {};
  // So conta o que realmente diverge do cargo: um "granted" de algo que o cargo
  // ja da nao e ajuste, e mostra-lo como tal confundiria o administrador.
  const extra = granted.filter((capability) => !roleCan(subject.role, capability));
  const removed = revoked.filter((capability) => roleCan(subject.role, capability));
  return extra.length + removed.length;
}

/** O conjunto efetivo de acoes do usuario, ja aplicado o delta. */
export function effectiveCapabilities(
  subject: PermissionSubject | undefined | null,
): Set<Capability> {
  const allowed = new Set<Capability>();
  if (!subject) return allowed;
  for (const capability of ALL_CAPABILITIES) {
    if (userCan(subject, capability)) allowed.add(capability);
  }
  return allowed;
}

/**
 * Normaliza as decisoes da tela em um delta minimo.
 *
 * A tela trabalha com "pode / nao pode" por capability, que e como o
 * administrador pensa. O que vai para a API e a diferenca em relacao ao cargo:
 * assim, promover alguem de SELLER para ADMIN nao arrasta uma lista de
 * permissoes escrita para o cargo antigo.
 */
export function toPermissionDelta(role: Role, allowed: ReadonlySet<Capability>): UserPermissions {
  const granted: Capability[] = [];
  const revoked: Capability[] = [];

  for (const capability of ALL_CAPABILITIES) {
    const byRole = roleCan(role, capability);
    const wanted = allowed.has(capability);
    if (wanted && !byRole) granted.push(capability);
    if (!wanted && byRole) revoked.push(capability);
  }

  return { granted, revoked };
}

/**
 * Quem pode mexer NESTE turno de caixa.
 *
 * Capability responde "o perfil fecha caixa?"; esta funcao responde "este caixa
 * e dele?". As duas juntas reproduzem a regra que o backend aplica dentro da
 * transacao: o ADMIN passa por qualquer turno, o vendedor so pelo proprio.
 * Sem o dono (`ownerId` indefinido) o resultado e o do perfil — a tela pode
 * estar apenas esperando o dado chegar.
 */
export function canOperateRegister(
  role: Role | undefined,
  userId: string | undefined,
  ownerId: string | undefined,
): boolean {
  if (!role) return false;
  if (SUPERVISOR_ROLES.has(role)) return true;
  if (!ownerId) return true;
  return Boolean(userId) && userId === ownerId;
}

/**
 * Cargos que passam pelo turno de outra pessoa.
 *
 * E o unico jeito de fechar o caixa do operador que foi embora sem fechar — e a
 * razao de o gerente entrar na lista: esperar o dono do bar aparecer as duas da
 * manha para encerrar um turno alheio nao e procedimento, e vira gaveta aberta
 * ate o dia seguinte. Financeiro NAO entra: ele confere o que foi fechado, e
 * quem confere nao deveria poder fechar pelo outro.
 */
const SUPERVISOR_ROLES: ReadonlySet<Role> = new Set<Role>(["ADMIN", "MANAGER"]);

/**
 * Descricao curta do cargo, usada no formulario de usuario.
 * O rotulo curto ("Administrador") vive em lib/utils/labels.ts com os demais
 * enums traduzidos — nao duplicar aqui.
 */
export const ROLE_DESCRIPTION: Record<Role, string> = {
  ADMIN: "Acesso total, incluindo usuários, permissões, auditoria e dados da empresa.",
  MANAGER:
    "Toca o bar inteiro: catálogo, estoque, fornecedores, metas e números. Não mexe em usuários nem nas configurações.",
  FINANCE: "Confere caixa, despesas e resultado. Não vende e não altera o catálogo.",
  CASHIER: "Opera o PDV, as comandas e o próprio caixa — abertura, sangria e fechamento.",
  SELLER: "Atende e vende: PDV, comandas e clientes. Não opera a gaveta do caixa.",
};

/** Do mais amplo para o mais restrito — a ordem em que aparecem no formulário. */
export const ALL_ROLES: readonly Role[] = ["ADMIN", "MANAGER", "FINANCE", "CASHIER", "SELLER"];

// --- Catalogo, para a tela de permissoes ---

export interface CapabilityInfo {
  capability: Capability;
  label: string;
  /** O que a pessoa consegue fazer. Escrito para quem administra o bar. */
  description: string;
}

export interface CapabilityGroup {
  title: string;
  /** Uma linha explicando de que area o grupo trata. */
  hint: string;
  capabilities: CapabilityInfo[];
}

/**
 * O catalogo agrupado por rotina, na mesma ordem em que a navegacao aparece.
 *
 * Nao ha capability aqui sem tela correspondente: permissao que nao muda nada
 * na pratica so serve para o administrador achar que protegeu algo.
 */
export const CAPABILITY_GROUPS: readonly CapabilityGroup[] = [
  {
    title: "Balcão",
    hint: "O que a pessoa precisa para atender e vender.",
    capabilities: [
      {
        capability: "sales.create",
        label: "Acessar o PDV e vender",
        description: "Registrar vendas no ponto de venda.",
      },
      {
        capability: "sales.view",
        label: "Ver vendas",
        description: "Consultar a lista e o detalhe das vendas.",
      },
      {
        capability: "sales.cancel",
        label: "Cancelar venda",
        description: "Cancelar uma venda concluída e estornar o estoque.",
      },
      {
        capability: "tabs.operate",
        label: "Operar comandas",
        description: "Abrir, lançar item, transferir e fechar comanda.",
      },
      {
        capability: "products.view",
        label: "Ver produtos",
        description: "Consultar o catálogo e os preços.",
      },
      {
        capability: "customers.view",
        label: "Ver clientes",
        description: "Consultar a base de clientes.",
      },
      {
        capability: "customers.manage",
        label: "Gerenciar clientes",
        description: "Cadastrar e editar clientes.",
      },
      {
        capability: "loyalty.operate",
        label: "Operar fidelidade",
        description: "Lançar e resgatar pontos no atendimento.",
      },
    ],
  },
  {
    title: "Caixa",
    hint: "Abertura, sangria e conferência da gaveta.",
    capabilities: [
      {
        capability: "cash.open",
        label: "Abrir caixa",
        description: "Iniciar um turno com o valor de troco.",
      },
      {
        capability: "cash.close",
        label: "Fechar caixa",
        description: "Conferir a gaveta e encerrar o próprio turno.",
      },
      {
        capability: "cash.movement",
        label: "Sangria e suprimento",
        description: "Lançar entrada e saída de dinheiro no turno.",
      },
      {
        capability: "cash.history",
        label: "Ver histórico de caixas",
        description: "Consultar os turnos de todos os operadores.",
      },
      {
        capability: "cash.reopen",
        label: "Reabrir caixa",
        description: "Reabrir um turno já fechado.",
      },
    ],
  },
  {
    title: "Cadastros e estoque",
    hint: "O que sustenta o catálogo do bar.",
    capabilities: [
      {
        capability: "products.manage",
        label: "Gerenciar produtos",
        description: "Cadastrar, editar preço e inativar produto.",
      },
      {
        capability: "categories.manage",
        label: "Gerenciar categorias",
        description: "Organizar o catálogo em categorias.",
      },
      {
        capability: "inventory.view",
        label: "Ver estoque",
        description: "Consultar saldo, alertas e movimentações.",
      },
      {
        capability: "inventory.adjust",
        label: "Gerenciar estoque",
        description: "Lançar entrada, baixa e ajuste de saldo.",
      },
      {
        capability: "suppliers.manage",
        label: "Gerenciar fornecedores",
        description: "Cadastro, histórico de compras e relatório em PDF.",
      },
    ],
  },
  {
    title: "Gestão",
    hint: "A leitura do negócio — números que não são da operação do balcão.",
    capabilities: [
      {
        capability: "dashboard.view",
        label: "Ver dashboard",
        description: "Painel consolidado de faturamento e rankings.",
      },
      {
        capability: "analytics.view",
        label: "Ver analytics e insights",
        description: "Movimento, rentabilidade, projeção e comparação de períodos.",
      },
      {
        capability: "goals.manage",
        label: "Gerenciar metas",
        description: "Criar meta, acompanhar progresso e encerrar.",
      },
      {
        capability: "financial.view",
        label: "Ver financeiro",
        description: "Receita, despesa e resultado do período.",
      },
      {
        capability: "expenses.manage",
        label: "Lançar despesas",
        description: "Cadastrar e editar despesas.",
      },
      {
        capability: "reports.generate",
        label: "Gerar relatórios",
        description: "Emitir os relatórios em PDF.",
      },
      {
        capability: "loyalty.configure",
        label: "Configurar fidelidade",
        description: "Regras de pontuação e catálogo de recompensas.",
      },
    ],
  },
  {
    title: "Administração",
    hint: "Quem mexe no sistema, e não só no bar.",
    capabilities: [
      {
        capability: "users.manage",
        label: "Gerenciar usuários",
        description: "Criar usuário, trocar cargo e ajustar permissões.",
      },
      {
        capability: "audit.view",
        label: "Ver auditoria",
        description: "Histórico de quem fez o quê no sistema.",
      },
      {
        capability: "settings.manage",
        label: "Alterar dados da empresa",
        description: "Dados do estabelecimento, impressão e preferências.",
      },
    ],
  },
];

/** Lista chapada do catalogo, na ordem dos grupos. */
export const ALL_CAPABILITIES: readonly Capability[] = CAPABILITY_GROUPS.flatMap((group) =>
  group.capabilities.map((item) => item.capability),
);

export const CAPABILITY_LABELS: Record<Capability, string> = Object.fromEntries(
  CAPABILITY_GROUPS.flatMap((group) =>
    group.capabilities.map((item) => [item.capability, item.label] as const),
  ),
) as Record<Capability, string>;

/**
 * Permissoes que o administrador nao consegue tirar de si mesmo.
 *
 * Sem isso, um clique em "gerenciar usuarios" no proprio cadastro tranca a
 * unica porta de volta — e a correcao passaria a exigir acesso ao banco.
 */
export const SELF_LOCKED_CAPABILITIES: readonly Capability[] = ["users.manage"];

/**
 * Para onde cada cargo vai depois do login — e para onde volta quando tenta
 * abrir uma tela que nao pode.
 *
 * O vendedor cai no PDV porque e onde ele passa o turno inteiro: mandar quem
 * atende no balcao para um painel de faturamento custa um clique a mais em toda
 * abertura de caixa, e ainda mostra um numero que nao e da conta dele.
 */
export const HOME_BY_ROLE: Record<Role, string> = {
  ADMIN: "/",
  MANAGER: "/",
  FINANCE: "/",
  CASHIER: "/pdv",
  SELLER: "/pdv",
};

/**
 * Rota inicial do usuario. Sem sessao, o login.
 *
 * Nao basta olhar o cargo: com ajuste individual, a rota inicial precisa ser uma
 * tela que ESTE usuario realmente abre. Mandar para o dashboard quem teve
 * `dashboard.view` bloqueado devolveria a pessoa para a mesma rota que acabou de
 * recusa-la — um redirecionamento em circulo no lugar de uma tela inicial.
 *
 * A ordem e a da navegacao: o painel para quem le o negocio, o PDV para quem
 * atende, e as comandas como ultimo porto (o unico item do menu sem capability
 * exigida, entao ninguem fica sem destino).
 */
export function homeFor(subject: PermissionSubject | Role | undefined | null): string {
  if (!subject) return "/login";
  const resolved: PermissionSubject = typeof subject === "string" ? { role: subject } : subject;
  if (userCan(resolved, "dashboard.view")) return "/";
  if (userCan(resolved, "sales.create")) return "/pdv";
  if (userCan(resolved, "tabs.operate")) return "/comandas";
  if (userCan(resolved, "cash.open")) return "/caixa";
  return "/comandas";
}
