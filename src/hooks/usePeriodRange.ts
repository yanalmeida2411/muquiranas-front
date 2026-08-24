"use client";

import * as React from "react";
import { getPresetRange, toApiDate, type DateRange, type PresetRange } from "@/lib/utils/date";
import type { DateRangeParams } from "@/types/api";

/**
 * Estado de filtro de periodo compartilhado pelas telas com data.
 * Guarda Date para a UI e ja entrega o par YYYY-MM-DD que a API espera.
 */
export function usePeriodRange(initial: PresetRange | null = "month") {
  const [range, setRange] = React.useState<DateRange | null>(() =>
    initial ? getPresetRange(initial) : null,
  );

  const params = React.useMemo<DateRangeParams>(
    () => ({
      startDate: range ? toApiDate(range.start) : undefined,
      endDate: range ? toApiDate(range.end) : undefined,
    }),
    [range],
  );

  return { range, setRange, params };
}
