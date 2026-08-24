"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import * as React from "react";
import { LogOut, Menu } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Logo } from "./Logo";
import { isNavActive, visibleNavItems } from "./navigation";
import { cn } from "@/lib/utils/cn";
import { useAuth } from "@/hooks/useAuth";

/** Navegacao em tablet e celular — a sidebar fixa some abaixo de lg. */
export function MobileNav() {
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);
  const { user, logout } = useAuth();

  // Mesmo filtro da sidebar — os dois menus precisam concordar, inclusive nos
  // ajustes individuais de permissao.
  const items = React.useMemo(() => visibleNavItems(user), [user]);

  // Fecha o menu ao navegar, senao ele fica por cima da pagina nova.
  React.useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Abrir menu">
          <Menu />
        </Button>
      </DialogTrigger>

      <DialogContent
        size="sm"
        className="left-0 top-0 h-full max-h-full w-[min(280px,85vw)] translate-x-0 translate-y-0 rounded-none border-y-0 border-l-0"
      >
        <DialogTitle className="sr-only">Menu de navegação</DialogTitle>

        <div className="flex h-header shrink-0 items-center border-b border-border px-4">
          <Logo />
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto p-2">
          {items.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(pathname, item.href);
            return (
              <DialogClose asChild key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded px-3 py-2.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-accent-subtle text-text-primary"
                      : "text-text-secondary hover:bg-surface-hover",
                  )}
                >
                  <Icon className={cn("h-[18px] w-[18px]", active && "text-accent")} />
                  {item.label}
                </Link>
              </DialogClose>
            );
          })}
        </nav>

        <div className="border-t border-border p-3">
          <p className="mb-2 px-1 text-xs text-text-muted">{user?.name}</p>
          <Button variant="danger" className="w-full" onClick={() => void logout()}>
            <LogOut />
            Sair
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
