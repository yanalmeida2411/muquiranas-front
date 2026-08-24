/**
 * Normalizacao de texto para BUSCA.
 *
 * Quem digita "sao jorge" tem que achar "São Jorge", e quem digita "ORGANICO"
 * tem que achar "Orgânico". A regra e sempre a mesma — decompor em NFD, jogar
 * fora as marcas de acento (U+0300–U+036F) e baixar a caixa — e por isso mora
 * num lugar so: duas copias da mesma regex divergem no dia em que uma delas
 * ganha um caso novo.
 */
export function foldText(value: string): string {
  return value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/** Verdadeiro quando `term` aparece em `value`, ignorando acento e caixa. */
export function includesFolded(value: string, term: string): boolean {
  return foldText(value).includes(foldText(term));
}
