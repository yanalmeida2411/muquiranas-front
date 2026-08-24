"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NotepadText, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MobileNav } from "./MobileNav";
import { SidebarToggle } from "./SidebarToggle";
import { ThemeToggle } from "./ThemeToggle";
import { useTabSummary } from "@/hooks/useTabs";
import { formatCurrency } from "@/lib/utils/currency";
import { MAIN_NAV, isNavActive } from "./navigation";

/** Titulo da rota atual, para o header em telas pequenas. */
function useCurrentSection(pathname: string): string {
  const match = MAIN_NAV.find((item) => isNavActive(pathname, item.href));
  return match?.label ?? "Muquiranas";
}

/**
 * Barra superior.
 *
 * O nome do estabelecimento saiu daqui de proposito. Ele nao era informacao —
 * ninguem esquece em que bar esta trabalhando — e ocupava a faixa mais nobre da
 * tela, do lado dos unicos dois botoes que o operador aperta o tempo todo. A
 * marca continua na sidebar, onde ha espaco reservado para ela e onde ela e
 * lida uma vez, no comeco do turno.
 *
 * O que ficou: o controle do menu (esquerda), a situacao das comandas e o
 * acesso ao PDV (direita). Tudo o que esta neste header ou muda de estado ou
 * leva a algum lugar.
 */
export function Header() {
  const pathname = usePathname();
  const section = useCurrentSection(pathname);
  const { data: summary } = useTabSummary();

  const hasOpenTabs = (summary?.openCount ?? 0) > 0;

  return (
    <header className="sticky top-0 z-30 flex h-header items-center gap-2 border-b border-border bg-background/85 px-3 backdrop-blur-sm sm:px-4">
      {/* Abaixo de lg a sidebar nao existe: o menu vira gaveta. */}
      <MobileNav />
      <SidebarToggle className="hidden lg:flex" />

      <p className="truncate text-sm font-medium text-text-primary lg:hidden">{section}</p>

      <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
        {hasOpenTabs ? (
          <Button variant="secondary" size="sm" asChild>
            <Link href="/comandas">
              <NotepadText />
              <span className="hidden sm:inline">
                {summary?.openCount} {summary?.openCount === 1 ? "comanda" : "comandas"} ·{" "}
              </span>
              <span className="tabular">{formatCurrency(summary?.openTotal ?? 0)}</span>
            </Link>
          </Button>
        ) : null}

        <ThemeToggle />

        <Button variant="primary" size="sm" asChild>
          <Link href="/pdv">
            <ShoppingCart />
            <span className="hidden sm:inline">Abrir</span> PDV
          </Link>
        </Button>
      </div>
    </header>
  );
}
