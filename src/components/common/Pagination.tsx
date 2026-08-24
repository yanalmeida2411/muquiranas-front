"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatInteger } from "@/lib/utils/currency";
import type { PaginationMeta } from "@/types/api";

interface PaginationProps {
  meta: PaginationMeta | undefined;
  onPageChange: (page: number) => void;
  /** Rotulo do que esta sendo contado: "produtos", "vendas". */
  itemLabel?: string;
}

/** Gera a janela de paginas com reticencias: 1 ... 4 5 6 ... 20 */
function pageWindow(current: number, total: number): (number | "gap")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

  const pages: (number | "gap")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push("gap");
  for (let page = start; page <= end; page++) pages.push(page);
  if (end < total - 1) pages.push("gap");
  pages.push(total);

  return pages;
}

export function Pagination({ meta, onPageChange, itemLabel = "registros" }: PaginationProps) {
  if (!meta || meta.total === 0) return null;

  const { page, limit, total, totalPages } = meta;
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-border px-4 py-3 sm:flex-row">
      <p className="text-xs text-text-secondary">
        Exibindo <span className="tabular text-text-primary">{formatInteger(from)}</span>–
        <span className="tabular text-text-primary">{formatInteger(to)}</span> de{" "}
        <span className="tabular text-text-primary">{formatInteger(total)}</span> {itemLabel}
      </p>

      {totalPages > 1 ? (
        <nav className="flex items-center gap-1" aria-label="Paginação">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            aria-label="Página anterior"
          >
            <ChevronLeft />
          </Button>

          {pageWindow(page, totalPages).map((entry, index) =>
            entry === "gap" ? (
              <span key={`gap-${index}`} className="px-1 text-xs text-text-muted">
                …
              </span>
            ) : (
              <Button
                key={entry}
                variant={entry === page ? "primary" : "ghost"}
                size="icon-sm"
                onClick={() => onPageChange(entry)}
                aria-current={entry === page ? "page" : undefined}
                className="tabular"
              >
                {entry}
              </Button>
            ),
          )}

          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages}
            aria-label="Próxima página"
          >
            <ChevronRight />
          </Button>
        </nav>
      ) : null}
    </div>
  );
}
