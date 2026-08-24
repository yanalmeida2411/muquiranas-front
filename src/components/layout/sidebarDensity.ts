/**
 * Densidade da sidebar — como caber 18 itens sem barra de rolagem.
 *
 * O problema nao era "a lista e grande demais", e sim que ela tinha altura
 * FIXA dentro de um container de altura VARIAVEL: num monitor de 1080px sobrava
 * espaco, num notebook de 768px faltava, e o mesmo espacamento servia os dois.
 * O resultado era scroll no menu — e item importante escondido abaixo da dobra.
 *
 * A saida nao e diminuir a fonte ate caber. O corpo do texto e 13px em TODAS as
 * densidades: o que muda e ESPACO, nao TIPOGRAFIA. Para a altura disponivel,
 * escolhe-se o maior nivel de conforto que ainda cabe:
 *
 * - `comfortable` — o espacamento de sempre, em tela alta;
 * - `cozy`        — itens um pouco mais baixos e grupos mais juntos;
 * - `compact`     — o titulo do grupo vira uma regra fina, o item fica em 26px
 *                   (alvo de clique ainda confortavel) e o icone em 16px.
 *
 * Abaixo de `compact` nao existe nivel: encolher mais viraria exatamente o que
 * o pedido proibe. Nesse caso a sidebar volta a rolar, mas sem barra visivel
 * (`.no-scrollbar`) — nenhum item e cortado, e a tela nao ganha uma barra que so
 * apareceria em janela absurdamente baixa.
 *
 * As funcoes sao puras para poder testar a aritmetica sem montar React. Os
 * numeros precisam bater com `DENSITY_CLASSES`, logo abaixo: se a conta e as
 * classes divergirem, o scroll volta sem ninguem perceber.
 */

export type SidebarDensity = "comfortable" | "cozy" | "compact";

export interface DensityMetrics {
  /** Altura de um item de navegacao, em px. */
  item: number;
  /** Respiro entre itens do mesmo grupo. */
  itemGap: number;
  /** Altura do cabecalho de texto de um grupo. */
  sectionTitle: number;
  /** Altura da regra fina que substitui o cabecalho (com as margens dela). */
  separator: number;
  /** Respiro entre grupos. */
  sectionGap: number;
  /** Padding vertical total da area de navegacao. */
  padding: number;
}

export const DENSITY_METRICS: Record<SidebarDensity, DensityMetrics> = {
  comfortable: {
    item: 36,
    itemGap: 2,
    sectionTitle: 26,
    separator: 13,
    sectionGap: 12,
    padding: 16,
  },
  cozy: { item: 32, itemGap: 2, sectionTitle: 22, separator: 9, sectionGap: 8, padding: 12 },
  compact: { item: 26, itemGap: 1, sectionTitle: 0, separator: 5, sectionGap: 4, padding: 8 },
};

export interface DensityClasses {
  nav: string;
  section: string;
  item: string;
  icon: string;
  title: string;
  separator: string;
}

/** As classes que materializam `DENSITY_METRICS`. */
export const DENSITY_CLASSES: Record<SidebarDensity, DensityClasses> = {
  comfortable: {
    nav: "space-y-3 p-2",
    section: "space-y-0.5",
    item: "h-9 px-3",
    icon: "h-[18px] w-[18px]",
    title: "px-3 pb-1 pt-1.5",
    separator: "my-1.5",
  },
  cozy: {
    nav: "space-y-2 p-1.5",
    section: "space-y-0.5",
    item: "h-8 px-3",
    icon: "h-[17px] w-[17px]",
    title: "px-3 pb-0.5 pt-1",
    separator: "my-1",
  },
  compact: {
    nav: "space-y-1 p-1",
    section: "space-y-px",
    item: "h-[26px] px-2.5",
    icon: "h-4 w-4",
    title: "sr-only",
    separator: "my-0.5",
  },
};

/** Ordem de preferencia: sempre o mais confortavel que couber. */
export const DENSITY_ORDER: readonly SidebarDensity[] = ["comfortable", "cozy", "compact"];

/**
 * O cabecalho de texto do grupo so aparece com a sidebar aberta e fora da
 * densidade minima. Nos demais casos quem separa os grupos e a regra fina.
 * Estas duas funcoes existem para a conta e o JSX lerem a MESMA regra.
 */
export function rendersSectionTitle(density: SidebarDensity, collapsed: boolean): boolean {
  return !collapsed && density !== "compact";
}

export function rendersSectionSeparator(density: SidebarDensity, collapsed: boolean): boolean {
  return collapsed || density === "compact";
}

export interface NavShape {
  /** Total de itens visiveis, somando todos os grupos. */
  itemCount: number;
  /** Quantos grupos existem. */
  sectionCount: number;
  /** Quantos grupos tem cabecalho (o primeiro, do topo, nao tem). */
  titledSectionCount: number;
}

/** Extrai a forma da navegacao do que a sidebar vai realmente renderizar. */
export function navShape(
  sections: readonly { title: string | null; items: readonly unknown[] }[],
): NavShape {
  return {
    itemCount: sections.reduce((total, section) => total + section.items.length, 0),
    sectionCount: sections.length,
    titledSectionCount: sections.filter((section) => section.title).length,
  };
}

/** Altura que a navegacao ocupa numa densidade. */
export function requiredHeight(
  shape: NavShape,
  density: SidebarDensity,
  collapsed = false,
): number {
  const metrics = DENSITY_METRICS[density];
  const separatorCount = Math.max(0, shape.sectionCount - 1);

  const items = shape.itemCount * metrics.item;
  // O respiro so existe ENTRE itens do mesmo grupo: o primeiro de cada grupo
  // nao tem antecessor.
  const itemGaps = Math.max(0, shape.itemCount - shape.sectionCount) * metrics.itemGap;
  const titles = rendersSectionTitle(density, collapsed)
    ? shape.titledSectionCount * metrics.sectionTitle
    : 0;
  const separators = rendersSectionSeparator(density, collapsed)
    ? separatorCount * metrics.separator
    : 0;
  const sectionGaps = separatorCount * metrics.sectionGap;

  return items + itemGaps + titles + separators + sectionGaps + metrics.padding;
}

/**
 * Escolhe a densidade para a altura disponivel.
 *
 * Devolve tambem se ainda assim nao coube: nesse caso a sidebar libera a
 * rolagem (sem barra visivel) em vez de cortar item.
 */
export function pickDensity(
  availableHeight: number,
  shape: NavShape,
  collapsed = false,
): { density: SidebarDensity; fits: boolean } {
  for (const density of DENSITY_ORDER) {
    if (requiredHeight(shape, density, collapsed) <= availableHeight) {
      return { density, fits: true };
    }
  }
  return { density: "compact", fits: false };
}

/**
 * Altura dos blocos fixos da sidebar aberta: a marca em cima (alinhada com o
 * header da aplicacao, por isso 56px) e o bloco do usuario embaixo.
 *
 * A sidebar MEDE esses blocos em tempo de execucao — recolhida eles mudam de
 * tamanho. A constante existe para os testes conseguirem raciocinar sobre
 * "cabe num notebook de 768px?" sem montar o DOM.
 */
export const SIDEBAR_CHROME_HEIGHT = 56 + 57;
