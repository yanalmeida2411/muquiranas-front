"use client";

import { Moon, Sun } from "lucide-react";
import { Hint } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils/cn";
import { useUIStore } from "@/store/uiStore";

/**
 * Alterna claro/escuro.
 *
 * O icone mostra o tema que o clique VAI aplicar (lua quando esta claro), que e
 * a convencao que as pessoas ja conhecem de outros sistemas; o `aria-label`
 * descreve a acao por extenso, porque so o icone e ambiguo para leitor de tela.
 *
 * A persistencia e do store — ver `store/uiStore.ts` e o script anti-piscada em
 * `app/layout.tsx`.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const theme = useUIStore((state) => state.theme);
  const toggleTheme = useUIStore((state) => state.toggleTheme);

  const isDark = theme === "dark";
  const label = isDark ? "Mudar para o modo claro" : "Mudar para o modo escuro";

  return (
    <Hint label={label}>
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={label}
        aria-pressed={isDark}
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-text-secondary transition-colors",
          "hover:bg-surface-hover hover:text-text-primary",
          className,
        )}
      >
        {isDark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
      </button>
    </Hint>
  );
}
