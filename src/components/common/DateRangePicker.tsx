"use client";

import * as React from "react";
import { CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Label } from "@/components/ui/label";
import { getPresetRange, formatRangeLabel, toApiDate, fromApiDate } from "@/lib/utils/date";
import type { DateRange, PresetRange } from "@/lib/utils/date";
import { cn } from "@/lib/utils/cn";

const PRESETS: { key: PresetRange; label: string }[] = [
  { key: "today", label: "Hoje" },
  { key: "week", label: "Esta semana" },
  { key: "month", label: "Este mês" },
  { key: "last7", label: "Últimos 7 dias" },
  { key: "last30", label: "Últimos 30 dias" },
];

interface DateRangePickerProps {
  value: DateRange | null;
  onChange: (range: DateRange | null) => void;
  className?: string;
  /** Permite limpar o filtro e voltar ao periodo padrao da tela. */
  clearable?: boolean;
}

/**
 * Seletor de periodo com atalhos + intervalo manual.
 * Usa input[type=date] nativo de proposito: e a forma mais rapida de digitar
 * uma data no teclado, que e como o operador trabalha.
 */
export function DateRangePicker({
  value,
  onChange,
  className,
  clearable = true,
}: DateRangePickerProps) {
  const [open, setOpen] = React.useState(false);
  const [draftStart, setDraftStart] = React.useState("");
  const [draftEnd, setDraftEnd] = React.useState("");

  React.useEffect(() => {
    if (!open) return;
    setDraftStart(value ? (toApiDate(value.start) ?? "") : "");
    setDraftEnd(value ? (toApiDate(value.end) ?? "") : "");
  }, [open, value]);

  function applyPreset(preset: PresetRange) {
    onChange(getPresetRange(preset));
    setOpen(false);
  }

  function applyCustom() {
    const start = fromApiDate(draftStart);
    const end = fromApiDate(draftEnd);
    if (!start || !end) return;
    // Datas invertidas sao um engano comum — corrige em vez de rejeitar.
    onChange(start <= end ? { start, end } : { start: end, end: start });
    setOpen(false);
  }

  const customIncomplete = !draftStart || !draftEnd;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="secondary" className={cn("gap-2", className)}>
          <CalendarDays />
          <span className="tabular">{formatRangeLabel(value)}</span>
        </Button>
      </PopoverTrigger>

      <PopoverContent align="end" className="w-[276px] p-3">
        <div className="flex flex-col gap-1">
          {PRESETS.map((preset) => (
            <button
              key={preset.key}
              type="button"
              onClick={() => applyPreset(preset.key)}
              className="rounded px-2.5 py-2 text-left text-sm text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="mt-3 space-y-2 border-t border-border pt-3">
          <Label>Período personalizado</Label>
          <div className="flex items-center gap-2">
            <input
              type="date"
              aria-label="Data inicial"
              value={draftStart}
              onChange={(event) => setDraftStart(event.target.value)}
              className="h-8 w-full rounded border border-border bg-surface px-2 text-xs text-text-primary focus:border-accent/60 focus:outline-none focus:ring-1 focus:ring-accent/40"
            />
            <span className="text-xs text-text-muted">até</span>
            <input
              type="date"
              aria-label="Data final"
              value={draftEnd}
              onChange={(event) => setDraftEnd(event.target.value)}
              className="h-8 w-full rounded border border-border bg-surface px-2 text-xs text-text-primary focus:border-accent/60 focus:outline-none focus:ring-1 focus:ring-accent/40"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <Button size="sm" variant="primary" onClick={applyCustom} disabled={customIncomplete}>
              Aplicar
            </Button>
            {clearable ? (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  onChange(null);
                  setOpen(false);
                }}
              >
                Limpar
              </Button>
            ) : null}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
