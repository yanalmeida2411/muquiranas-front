import {
  BarChart3,
  Banknote,
  DollarSign,
  FileText,
  Gift,
  LayoutDashboard,
  NotepadText,
  Package,
  Receipt,
  ScrollText,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Tag,
  Truck,
  Target,
  Users,
  Warehouse,
  type LucideIcon,
} from "lucide-react";
import { userCan, type Capability, type PermissionSubject } from "@/lib/permissions";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Qual contador alimenta o badge deste item. */
  badge?: "openTabs" | "stockAlerts" | "cashOpen";
  /** Destaque visual: e a acao principal do sistema. */
  primary?: boolean;
  /**
   * Capability necessaria para o item aparecer. Sem isso, o item e visivel
   * para todos. Esconder e conveniencia — o backend continua sendo quem
   * autoriza de fato.
   */
  requires?: Capability;
}

/** Grupo de itens da navegacao. O titulo some quando a sidebar esta recolhida. */
export interface NavSection {
  /** null = grupo sem cabecalho (o topo da navegacao). */
  title: string | null;
  items: NavItem[];
}

/**
 * A navegacao e agrupada por rotina, nao por entidade: o operador de bar pensa
 * em "estou atendendo", "estou fechando o dia", "estou olhando o negocio".
 * Com 18 itens numa lista chapada, achar "Metas" custa uma varredura visual.
 *
 * "Configuracoes" fica no grupo de administracao, e nao num rodape proprio:
 * um rodape com um item so custava ~40px de altura fixa na sidebar e era a
 * primeira coisa a empurrar o menu para o scroll. Ela nao sumiu do lugar
 * conceitual — administracao e onde ela sempre pertenceu.
 */
export const NAV_SECTIONS: NavSection[] = [
  {
    title: null,
    items: [
      { href: "/", label: "Dashboard", icon: LayoutDashboard, requires: "dashboard.view" },
      { href: "/pdv", label: "PDV", icon: ShoppingCart, primary: true, requires: "sales.create" },
      {
        href: "/comandas",
        label: "Comandas",
        icon: NotepadText,
        badge: "openTabs",
        requires: "tabs.operate",
      },
      {
        href: "/caixa",
        label: "Caixa",
        icon: Banknote,
        badge: "cashOpen",
        /*
         * Os dois itens acima passaram a exigir capability quando os cargos
         * deixaram de ser dois. Antes, "todo mundo menos o vendedor" era o
         * ADMIN, e nao havia o que esconder; agora ha um cargo (VENDEDOR) que
         * atende mesa sem tocar na gaveta, e outro (FINANCEIRO) que confere a
         * gaveta sem atender mesa. Deixar os dois itens visiveis para todos
         * mandaria cada um deles para uma tela que responde 403.
         */
        requires: "cash.open",
      },
    ],
  },
  {
    title: "Cadastros",
    items: [
      { href: "/vendas", label: "Vendas", icon: Receipt, requires: "sales.view" },
      { href: "/produtos", label: "Produtos", icon: Package, requires: "products.view" },
      { href: "/categorias", label: "Categorias", icon: Tag },
      { href: "/clientes", label: "Clientes", icon: Users, requires: "customers.view" },
      {
        href: "/estoque",
        label: "Estoque",
        icon: Warehouse,
        badge: "stockAlerts",
        requires: "inventory.view",
      },
      {
        href: "/fornecedores",
        label: "Fornecedores",
        icon: Truck,
        requires: "suppliers.manage",
      },
    ],
  },
  {
    title: "Gestão",
    items: [
      {
        href: "/analytics",
        label: "Analytics",
        icon: BarChart3,
        requires: "analytics.view",
      },
      { href: "/metas", label: "Metas", icon: Target, requires: "goals.manage" },
      {
        href: "/financeiro",
        label: "Financeiro",
        icon: DollarSign,
        requires: "financial.view",
      },
      {
        href: "/fidelidade",
        label: "Fidelidade",
        icon: Gift,
        requires: "loyalty.operate",
      },
      {
        href: "/relatorios",
        label: "Relatórios",
        icon: FileText,
        requires: "reports.generate",
      },
    ],
  },
  {
    title: "Administração",
    items: [
      { href: "/usuarios", label: "Usuários", icon: ShieldCheck, requires: "users.manage" },
      { href: "/auditoria", label: "Auditoria", icon: ScrollText, requires: "audit.view" },
      { href: "/configuracoes", label: "Configurações", icon: Settings },
    ],
  },
];

/** Lista chapada de todos os itens — usada pelo menu mobile e por testes. */
export const MAIN_NAV: NavItem[] = NAV_SECTIONS.flatMap((section) => section.items);

/** Remove os itens que o usuario nao pode ver, descartando secoes que ficaram vazias. */
export function visibleSections(subject: PermissionSubject | undefined | null): NavSection[] {
  return NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) => !item.requires || userCan(subject, item.requires)),
  })).filter((section) => section.items.length > 0);
}

/** Versao chapada do filtro acima, para o menu mobile. */
export function visibleNavItems(subject: PermissionSubject | undefined | null): NavItem[] {
  return visibleSections(subject).flatMap((section) => section.items);
}

/** "/" so casa exato; as demais casam o prefixo para manter o item ativo em subrotas. */
export function isNavActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
