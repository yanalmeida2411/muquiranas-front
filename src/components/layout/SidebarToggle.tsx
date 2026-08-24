"use client";

import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Hint } from "@/components/ui/tooltip";
import { useUIStore } from "@/store/uiStore";

/**
 * Recolher/expandir o menu lateral.
 *
 * Fica no header, no canto superior esquerdo, e nao dentro da sidebar. Dois
 * motivos praticos:
 *
 * 1. Quando a sidebar esta recolhida, um botao DENTRO dela mede 64px de largura
 *    e some entre os icones de navegacao — justamente no estado em que o
 *    usuario mais precisa achar o botao para voltar atras.
 * 2. Este e o unico canto da tela que nao muda de lugar quando o menu abre ou
 *    fecha. O alvo do clique fica parado, entao abrir e fechar vira um gesto
 *    so, no mesmo ponto.
 *
 * O destaque vem do fundo `accent-subtle` com icone no verde de acao: e o unico
 * controle do header pintado assim, o que o separa dos botoes de acao da direita
 * sem precisar ficar maior do que eles.
 */
export function SidebarToggle({ className }: { className?: string }) {
  const collapsed = useUIStore((state) => state.sidebarCollapsed);
  const toggle = useUIStore((state) => state.toggleSidebar);

  const label = collapsed ? "Expandir menu" : "Recolher menu";
  const Icon = collapsed ? PanelLeftOpen : PanelLeftClose;

  return (
    <Hint label={label}>
      <button
        type="button"
        onClick={toggle}
        aria-label={label}
        aria-expanded={!collapsed}
        aria-controls="menu-lateral"
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-accent/20 bg-accent-subtle text-accent transition-colors",
          "hover:border-accent/40 hover:bg-accent hover:text-accent-fg",
          "active:scale-95",
          className,
        )}
      >
        <Icon className="h-[18px] w-[18px]" />
      </button>
    </Hint>
  );
}
