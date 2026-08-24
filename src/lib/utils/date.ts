import { format, parseISO, subDays, startOfMonth, startOfWeek, isValid } from "date-fns";
import { ptBR } from "date-fns/locale";
import { formatInTimeZone, toZonedTime } from "date-fns-tz";

/** O bar opera em Sao Paulo; o backend envia tudo em UTC. */
export const TIMEZONE = "America/Sao_Paulo";

function toDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  const date = typeof value === "string" ? parseISO(value) : value;
  return isValid(date) ? date : null;
}

/** 20/08/2026 */
export function formatDate(value: string | Date | null | undefined): string {
  const date = toDate(value);
  if (!date) return "—";
  return formatInTimeZone(date, TIMEZONE, "dd/MM/yyyy", { locale: ptBR });
}

/** 20/08/2026 às 18:30 */
export function formatDateTime(value: string | Date | null | undefined): string {
  const date = toDate(value);
  if (!date) return "—";
  return formatInTimeZone(date, TIMEZONE, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
}

/** 18:30 */
export function formatTime(value: string | Date | null | undefined): string {
  const date = toDate(value);
  if (!date) return "—";
  return formatInTimeZone(date, TIMEZONE, "HH:mm", { locale: ptBR });
}

/** 20 de agosto de 2026 */
export function formatDateLong(value: string | Date | null | undefined): string {
  const date = toDate(value);
  if (!date) return "—";
  return formatInTimeZone(date, TIMEZONE, "dd 'de' MMMM 'de' yyyy", { locale: ptBR });
}

/**
 * "2026-08-20" no fuso do bar.
 *
 * Serve para AGRUPAR por dia — uma entrada de estoque as 22h de sexta em Sao
 * Paulo e sabado em UTC, e agrupar pelo UTC partiria o mesmo recebimento em
 * dois "pedidos".
 */
export function dayKey(value: string | Date | null | undefined): string {
  const date = toDate(value);
  if (!date) return "";
  return formatInTimeZone(date, TIMEZONE, "yyyy-MM-dd");
}

/**
 * Tempo decorrido em formato curto — usado no tempo de comanda aberta.
 * "agora", "12min", "2h15", "3d"
 */
export function formatElapsed(value: string | Date | null | undefined, now = new Date()): string {
  const date = toDate(value);
  if (!date) return "—";
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60000);
  if (minutes < 1) return "agora";
  if (minutes < 60) return `${minutes}min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    const rest = minutes % 60;
    return rest === 0 ? `${hours}h` : `${hours}h${String(rest).padStart(2, "0")}`;
  }
  return `${Math.floor(hours / 24)}d`;
}

/**
 * Converte Date para a string "YYYY-MM-DD" que a API espera,
 * usando o dia no fuso de Sao Paulo (nao o UTC do navegador).
 */
export function toApiDate(value: Date | null | undefined): string | undefined {
  if (!value || !isValid(value)) return undefined;
  return formatInTimeZone(value, TIMEZONE, "yyyy-MM-dd");
}

/** Interpreta "YYYY-MM-DD" da API como data local, sem deslocar um dia. */
export function fromApiDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const [y, m, d] = value.split("-").map(Number);
  if (!y || !m || !d) return null;
  const date = new Date(y, m - 1, d);
  return isValid(date) ? date : null;
}

/** "Agora" no fuso do estabelecimento. */
export function nowInStoreTz(): Date {
  return toZonedTime(new Date(), TIMEZONE);
}

export interface DateRange {
  start: Date;
  end: Date;
}

export type PresetRange = "today" | "week" | "month" | "last7" | "last30";

export function getPresetRange(preset: PresetRange): DateRange {
  const today = nowInStoreTz();
  switch (preset) {
    case "today":
      return { start: today, end: today };
    case "week":
      return { start: startOfWeek(today, { weekStartsOn: 1 }), end: today };
    case "month":
      return { start: startOfMonth(today), end: today };
    case "last7":
      return { start: subDays(today, 6), end: today };
    case "last30":
      return { start: subDays(today, 29), end: today };
  }
}

/** Rotulo humano de um intervalo, para o botao do seletor de periodo. */
export function formatRangeLabel(range: DateRange | null): string {
  if (!range) return "Período";
  const start = format(range.start, "dd/MM/yyyy", { locale: ptBR });
  const end = format(range.end, "dd/MM/yyyy", { locale: ptBR });
  return start === end ? start : `${start} – ${end}`;
}

/** Sufixo de nome de arquivo para downloads: "2026-08-20". */
export function fileDateStamp(date = new Date()): string {
  return formatInTimeZone(date, TIMEZONE, "yyyy-MM-dd");
}
