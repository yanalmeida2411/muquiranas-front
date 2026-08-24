"use client";

import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";
import { ErrorBoundary } from "@/components/common/ErrorBoundary";
import { useRequireAuth } from "@/hooks/useAuth";
import { LogoMark } from "@/components/layout/Logo";
import { useUIStore } from "@/store/uiStore";
import { cn } from "@/lib/utils/cn";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { isReady, hydrated } = useRequireAuth();
  const collapsed = useUIStore((state) => state.sidebarCollapsed);

  // Tela de boot: evita piscar o dashboard antes de saber se ha sessao valida.
  if (!hydrated || !isReady) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3">
        <LogoMark className="h-10 w-10 animate-pulse" />
        <p className="text-sm text-text-secondary">Carregando…</p>
      </div>
    );
  }

  // `data-app-shell`: a impressao esconde a aplicacao inteira por aqui. Sem
  // isso o conteudo escondido continua ocupando altura, e o navegador emite
  // folhas em branco depois do relatorio. Ver globals.css.
  return (
    <div data-app-shell className="min-h-screen">
      <Sidebar />

      <div
        className={cn(
          "flex min-h-screen flex-col transition-[padding] duration-200",
          collapsed ? "lg:pl-sidebar-collapsed" : "lg:pl-sidebar",
        )}
      >
        <Header />
        <main className="flex-1">
          <div className="mx-auto w-full max-w-container px-4 py-6 sm:px-6">
            <ErrorBoundary section="esta página">{children}</ErrorBoundary>
          </div>
        </main>
      </div>
    </div>
  );
}
