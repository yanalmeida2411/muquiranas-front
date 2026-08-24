"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export type Theme = "light" | "dark";

/** Cor da barra do navegador por tema — o --background de cada um. */
export const THEME_COLOR = { light: "#E8F5E9", dark: "#0E1311" } as const;

/** Chave do localStorage. O script anti-piscada do layout le a MESMA chave. */
export const UI_STORAGE_KEY = "muquiranas.ui";

interface UIState {
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;

  /**
   * Tema da interface.
   *
   * Mora aqui, e nao num contexto proprio, porque o `persist` do Zustand que ja
   * guarda o estado da sidebar resolve a persistencia de graca — e um segundo
   * mecanismo de estado global so para uma string seria peso morto.
   *
   * O padrao e claro, nao `prefers-color-scheme`: a identidade do sistema e o
   * verde claro, e quem quiser escuro escolhe uma vez — a escolha fica.
   */
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),

      theme: "light",
      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set((state) => ({ theme: state.theme === "dark" ? "light" : "dark" })),
    }),
    {
      name: UI_STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
    },
  ),
);

/**
 * Aplica o tema no elemento raiz.
 *
 * `classList` porque o Tailwind esta em `darkMode: "class"`; `colorScheme`
 * porque sem ele os controles nativos (scrollbar do Firefox, seletor de data,
 * autofill do Chrome) continuam desenhados no tema do sistema operacional e
 * aparecem como retangulos claros dentro da tela escura.
 */
export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;

  // A barra do navegador no celular tambem segue o tema; sem isto o topo do
  // Chrome fica verde-claro por cima de uma tela escura.
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", theme === "dark" ? THEME_COLOR.dark : THEME_COLOR.light);
}
