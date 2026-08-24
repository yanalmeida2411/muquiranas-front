"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Logo } from "./Logo";
import { isNavActive, visibleSections, type NavItem } from "./navigation";
import {
  DENSITY_CLASSES,
  navShape,
  pickDensity,
  rendersSectionSeparator,
  rendersSectionTitle,
  type SidebarDensity,
} from "./sidebarDensity";
import { useUIStore } from "@/store/uiStore";
import { useAuth } from "@/hooks/useAuth";
import { useTabSummary } from "@/hooks/useTabs";
import { useDashboardAlerts } from "@/hooks/useDashboard";
import { useCurrentCashRegister } from "@/hooks/useCashRegister";
import { Avatar } from "@/components/ui/avatar";
import { Hint } from "@/components/ui/tooltip";
import { roleLabel } from "@/lib/utils/labels";

function NavLink({
  item,
  active,
  collapsed,
  density,
  badgeCount,
  dot,
}: {
  item: NavItem;
  active: boolean;
  collapsed: boolean;
  density: SidebarDensity;
  badgeCount?: number;
  /** Sinal de estado ligado/desligado, sem numero — hoje so o caixa aberto. */
  dot?: { label: string; tone: "success" | "warning" };
}) {
  const Icon = item.icon;
  const classes = DENSITY_CLASSES[density];

  const link = (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex items-center gap-2.5 rounded text-sm font-medium transition-colors",
        classes.item,
        collapsed && "justify-center px-0",
        active
          ? "bg-accent-subtle text-text-primary"
          : "text-text-secondary hover:bg-surface-hover hover:text-text-primary",
        item.primary && !active && "text-text-primary",
      )}
    >
      {/* Marcador do item ativo */}
      {active ? (
        <span
          className="absolute inset-y-1 left-0 w-0.5 rounded-full bg-accent"
          aria-hidden="true"
        />
      ) : null}

      <Icon
        className={cn(
          "shrink-0",
          classes.icon,
          active ? "text-accent" : item.primary ? "text-accent/80" : "",
        )}
      />

      {collapsed ? null : <span className="flex-1 truncate">{item.label}</span>}

      {badgeCount && badgeCount > 0 ? (
        <span
          className={cn(
            "flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-semibold tabular-nums",
            item.badge === "stockAlerts"
              ? "bg-warning-subtle text-warning"
              : "bg-accent text-accent-fg",
            collapsed && "absolute right-1 top-0.5",
          )}
        >
          {badgeCount > 99 ? "99+" : badgeCount}
        </span>
      ) : null}

      {dot ? (
        <span
          title={dot.label}
          className={cn(
            "h-2 w-2 shrink-0 rounded-full",
            dot.tone === "success" ? "bg-success" : "bg-warning",
            collapsed && "absolute right-1.5 top-1.5",
          )}
        >
          <span className="sr-only">{dot.label}</span>
        </span>
      ) : null}
    </Link>
  );

  if (!collapsed) return link;
  return <Hint label={item.label}>{link}</Hint>;
}

/**
 * Sidebar sem barra de rolagem.
 *
 * A altura util e MEDIDA (a marca em cima e o usuario embaixo mudam de tamanho
 * conforme a sidebar esta recolhida ou nao) e a densidade dos itens vem de
 * `sidebarDensity.ts`: o maior conforto que couber, sem nunca mexer no corpo da
 * fonte. Ver o cabecalho daquele arquivo para o porque.
 */
export function Sidebar() {
  const pathname = usePathname();
  const collapsed = useUIStore((state) => state.sidebarCollapsed);
  const { user, logout } = useAuth();

  const { data: tabSummary } = useTabSummary();
  const { data: alerts } = useDashboardAlerts();
  const { data: openRegister } = useCurrentCashRegister();

  // A navegacao depende do usuario, nao so do cargo: um vendedor com
  // "analytics.view" liberado individualmente enxerga o item.
  const sections = React.useMemo(() => visibleSections(user), [user]);

  const asideRef = React.useRef<HTMLElement>(null);
  const brandRef = React.useRef<HTMLDivElement>(null);
  const footerRef = React.useRef<HTMLDivElement>(null);
  const [available, setAvailable] = React.useState(0);

  React.useLayoutEffect(() => {
    const measure = () => {
      const aside = asideRef.current;
      if (!aside) return;
      const brand = brandRef.current?.offsetHeight ?? 0;
      const footer = footerRef.current?.offsetHeight ?? 0;
      setAvailable(aside.clientHeight - brand - footer);
    };

    measure();

    // A altura util muda por dois motivos: a janela mudou de tamanho, ou a
    // sidebar recolheu/expandiu (o que muda o rodape do usuario).
    const observer = new ResizeObserver(measure);
    const targets = [asideRef.current, brandRef.current, footerRef.current];
    for (const target of targets) if (target) observer.observe(target);

    return () => observer.disconnect();
  }, [collapsed]);

  const shape = React.useMemo(() => navShape(sections), [sections]);

  // Antes da primeira medicao nao da para decidir: assume o espacamento
  // confortavel e deixa a rolagem disponivel, para nao cortar item num frame.
  const { density, fits } =
    available > 0
      ? pickDensity(available, shape, collapsed)
      : { density: "comfortable" as SidebarDensity, fits: false };
  const classes = DENSITY_CLASSES[density];
  const showTitles = rendersSectionTitle(density, collapsed);
  const showSeparators = rendersSectionSeparator(density, collapsed);

  // Estoque baixo, zerado e vencido — os tres exigem acao do operador.
  const stockAlertCount =
    (alerts?.lowStockCount ?? 0) + (alerts?.outOfStockCount ?? 0) + (alerts?.expiredCount ?? 0);

  const badgeFor = (item: NavItem): number | undefined => {
    if (item.badge === "openTabs") return tabSummary?.openCount;
    if (item.badge === "stockAlerts") return stockAlertCount;
    return undefined;
  };

  // O caixa e um estado, nao uma contagem: importa saber que ele esta aberto.
  const dotFor = (item: NavItem) => {
    if (item.badge !== "cashOpen" || !openRegister) return undefined;
    return { label: "Caixa aberto", tone: "success" as const };
  };

  return (
    <aside
      id="menu-lateral"
      ref={asideRef}
      className={cn(
        "fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-border bg-surface transition-[width] duration-200 lg:flex",
        collapsed ? "w-sidebar-collapsed" : "w-sidebar",
      )}
    >
      <div
        ref={brandRef}
        className={cn(
          "flex h-header shrink-0 items-center gap-2 border-b border-border px-3",
          collapsed && "justify-center px-0",
        )}
      >
        <Logo collapsed={collapsed} />
      </div>

      <nav
        className={cn(
          "flex-1",
          classes.nav,
          // A rolagem so volta em janela baixa demais para a densidade minima —
          // e mesmo ali sem barra visivel, para nao cortar nenhum item.
          fits ? "overflow-hidden" : "no-scrollbar overflow-y-auto",
        )}
        aria-label="Navegação principal"
      >
        {sections.map((section, index) => (
          <div key={section.title ?? "topo"} className={classes.section}>
            {section.title && showTitles ? (
              <p
                className={cn(
                  "text-[10px] font-semibold uppercase tracking-wider text-text-muted",
                  classes.title,
                )}
              >
                {section.title}
              </p>
            ) : null}

            {/* Sem o titulo — recolhida, ou na densidade minima — a regra fina
                e o que separa um grupo do outro. */}
            {index > 0 && showSeparators ? (
              <div
                className={cn(
                  "h-px bg-border",
                  classes.separator,
                  collapsed ? "mx-auto w-6" : "mx-3",
                )}
                aria-hidden="true"
              />
            ) : null}

            {section.items.map((item) => (
              <NavLink
                key={item.href}
                item={item}
                collapsed={collapsed}
                density={density}
                active={isNavActive(pathname, item.href)}
                badgeCount={badgeFor(item)}
                dot={dotFor(item)}
              />
            ))}
          </div>
        ))}
      </nav>

      <div ref={footerRef} className={cn("border-t border-border p-2", collapsed && "px-1.5")}>
        <div className={cn("flex items-center gap-2.5", collapsed && "flex-col gap-1.5")}>
          <Avatar name={user?.name} />
          {collapsed ? null : (
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-sm font-medium text-text-primary">{user?.name ?? "—"}</p>
              <p className="truncate text-xs text-text-muted">{user ? roleLabel(user.role) : ""}</p>
            </div>
          )}
          <Hint label="Sair">
            <button
              type="button"
              onClick={() => void logout()}
              className="rounded p-1.5 text-text-muted transition-colors hover:bg-danger/10 hover:text-danger"
              aria-label="Sair do sistema"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </Hint>
        </div>
      </div>
    </aside>
  );
}
