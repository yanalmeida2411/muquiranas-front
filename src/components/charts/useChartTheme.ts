"use client";

import * as React from "react";
import { useUIStore } from "@/store/uiStore";
import { CHART_DARK, CHART_LIGHT, axisProps, sequentialStep, type ChartPalette } from "./palette";

export interface ChartTheme extends ChartPalette {
  /** Props de eixo prontas para espalhar no XAxis/YAxis do Recharts. */
  axis: ReturnType<typeof axisProps>;
  /** Passo da rampa sequencial para uma intensidade 0–1. */
  step: (intensity: number) => string;
}

/**
 * Paleta de grafico do tema ativo.
 *
 * Existe porque o Recharts recebe cor como valor, nao como token CSS: trocar a
 * classe `dark` no documento repinta o app inteiro, menos o interior dos
 * graficos. Este hook e a ponte — o componente pede a paleta, o store diz qual.
 *
 * Memoizado por tema para nao recriar o objeto (e com ele as props de eixo) a
 * cada render de um grafico que atualiza junto com o filtro de periodo.
 */
export function useChartTheme(): ChartTheme {
  const theme = useUIStore((state) => state.theme);

  return React.useMemo(() => {
    const palette = theme === "dark" ? CHART_DARK : CHART_LIGHT;
    return {
      ...palette,
      axis: axisProps(palette),
      step: (intensity: number) => sequentialStep(palette, intensity),
    };
  }, [theme]);
}
