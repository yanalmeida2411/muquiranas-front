import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/LoginForm";
import { BrandPanel } from "@/components/auth/BrandPanel";
import { LogoMark } from "@/components/layout/Logo";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";

export const metadata: Metadata = {
  title: "Entrar",
};

/**
 * Entrada do sistema, em duas areas.
 *
 * ESQUERDA: a marca e o que o sistema faz — some abaixo de `lg`.
 * DIREITA: o formulario, que e a unica coisa que alguem veio fazer aqui.
 *
 * No celular resta so a coluna do formulario, com a marca reduzida a uma linha
 * no topo. A alternativa — empilhar o painel institucional acima do login —
 * empurraria os campos para baixo da dobra: quem abre esta tela as onze da
 * noite, no meio do movimento, quer digitar a senha, nao ler a apresentacao.
 */
export default function LoginPage() {
  return (
    <main className="flex min-h-screen">
      <BrandPanel />

      <section className="relative flex flex-1 items-center justify-center px-6 py-12">
        {/* O tema tambem se escolhe daqui: o bar troca de luz antes de alguem
            entrar no sistema, nao depois. */}
        <div className="absolute right-4 top-4">
          <ThemeToggle />
        </div>

        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <LogoMark />
            <p className="text-base font-semibold text-text-primary">Muquiranas Bar</p>
          </div>

          <div className="mb-7 space-y-1.5">
            <h1 className="text-2xl font-semibold tracking-tight text-text-primary">Entrar</h1>
            <p className="text-sm text-text-secondary">Acesse com suas credenciais do sistema.</p>
          </div>

          <Suspense fallback={<LoadingSpinner />}>
            <LoginForm />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
