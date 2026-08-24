/**
 * Tokens de grafico, nos dois temas.
 *
 * O grafico e a unica parte do sistema que NAO consegue ler o token CSS: o
 * Recharts entrega `stroke`/`fill` como atributo de apresentacao do SVG, e
 * `var(--x)` nao e resolvido ali. Entao a paleta precisa existir como valor
 * concreto em JavaScript, e quem escolhe o conjunto e o tema ativo — ver
 * `useChartTheme.ts`.
 *
 * As cores categoricas sao os passos LIGHT e DARK da paleta de referencia,
 * validados com scripts/validate_palette.js contra a superficie de cada tema
 * (#FFFFFF no claro, #161C19 no escuro): banda de luminosidade PASS, piso de
 * croma PASS, separacao CVD PASS, piso de visao normal PASS.
 *
 * Contraste: no claro, aqua, amarelo e magenta ficam abaixo de 3:1 sobre
 * branco — e o WARN documentado da paleta de referencia, que obriga a REGRA DE
 * ALIVIO (rotulo direto, legenda ou tabela; nunca so a cor). Hoje nenhum
 * grafico do sistema chega a usar esses tres slots: todos sao de uma serie so.
 * Se um grafico multi-serie entrar, e a partir do quarto slot que a regra passa
 * a valer.
 *
 * O verde da identidade (#1B5E20 / #66BB6A) NAO entra aqui como slot
 * categorico: cor de marca em serie de dado faz o leitor procurar significado
 * de marca onde so ha "serie 1". Ele aparece no app, nao dentro do grafico.
 *
 * Nao trocar hex no olho. Rodar o validador de novo se mexer aqui.
 */

export interface ChartInk {
  grid: string;
  axis: string;
  label: string;
  strong: string;
}

export interface ChartSeries {
  s1: string;
  s2: string;
  s3: string;
  s4: string;
  s5: string;
  s6: string;
}

export interface ChartPalette {
  /** Superficie sobre a qual os graficos sao desenhados (o card). */
  surface: string;
  ink: ChartInk;
  /** Slots categoricos em ordem fixa — por entidade, nunca por ranking. */
  series: ChartSeries;
  /** Uma unica medida rankeada usa uma cor so: a identidade vem do rotulo. */
  single: string;
  /**
   * Rampa SEQUENCIAL — magnitude, nao identidade.
   *
   * Uma matiz so (a mesma familia azul do slot s1), em passos monotonicos, do
   * menor para o maior. A ancora e sempre o FUNDO: no tema claro o passo mais
   * baixo e o mais claro, recuando em direcao ao branco; no escuro e o mais
   * escuro. Nao e um flip automatico da lista — e a escolha de qual ponta
   * encosta no fundo, e por isso as duas rampas sao escritas por extenso.
   */
  sequential: readonly string[];
  /**
   * Celula sem nenhum movimento.
   * Cinza da grade, nao o passo mais claro da rampa: "nao houve venda" e
   * categoricamente diferente de "houve pouca venda", e pintar os dois com a
   * mesma matiz faria o zero parecer um valor baixo.
   */
  sequentialEmpty: string;
}

const LIGHT_INK: ChartInk = {
  grid: "#D3E4D5",
  axis: "#6F7C74",
  label: "#4F5D55",
  strong: "#14261B",
};

const DARK_INK: ChartInk = {
  grid: "#253029",
  axis: "#8B9A91",
  label: "#AFBDB4",
  strong: "#E7EEE9",
};

export const CHART_LIGHT: ChartPalette = {
  surface: "#FFFFFF",
  ink: LIGHT_INK,
  series: {
    s1: "#2a78d6", // azul
    s2: "#eb6834", // laranja
    s3: "#1baf7a", // aqua
    s4: "#eda100", // amarelo
    s5: "#e87ba4", // magenta
    s6: "#008300", // verde
  },
  single: "#2a78d6",
  // Passos 150→650 da rampa documentada.
  sequential: ["#b7d3f6", "#86b6ef", "#5598e7", "#2a78d6", "#1c5cab", "#104281"],
  sequentialEmpty: LIGHT_INK.grid,
};

export const CHART_DARK: ChartPalette = {
  surface: "#161C19",
  ink: DARK_INK,
  series: {
    s1: "#6aa9f0", // azul
    s2: "#ef8b57", // laranja
    s3: "#35c79a", // aqua
    s4: "#e5b647", // amarelo
    s5: "#f096b8", // magenta
    s6: "#4fb85a", // verde
  },
  single: "#6aa9f0",
  // Passos 750→250: no escuro quem recua para o fundo e o tom fechado.
  sequential: ["#14304f", "#1c4a7a", "#2a6cae", "#3d8fd8", "#6aa9f0", "#9dc8f8"],
  sequentialEmpty: DARK_INK.grid,
};

/**
 * Passo da rampa para uma intensidade 0–1.
 * `intensity` vem pronta do backend (relativa a celula mais movimentada).
 */
export function sequentialStep(palette: ChartPalette, intensity: number): string {
  if (intensity <= 0) return palette.sequentialEmpty;
  const index = Math.min(
    palette.sequential.length - 1,
    Math.floor(intensity * palette.sequential.length),
  );
  return palette.sequential[index];
}

/** Eixos e grid recessivos, repetidos em todos os graficos. */
export function axisProps(palette: ChartPalette) {
  return {
    tick: { fill: palette.ink.label, fontSize: 11 },
    axisLine: false,
    tickLine: false,
  } as const;
}
