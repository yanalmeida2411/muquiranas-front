"use client";

import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils/cn";
import { EmptyState } from "./EmptyState";
import { Skeleton } from "@/components/ui/skeleton";

interface DataTableProps<TData> {
  columns: ColumnDef<TData, unknown>[];
  data: TData[];
  isLoading?: boolean;
  /** Quantas linhas de skeleton mostrar no primeiro carregamento. */
  skeletonRows?: number;
  emptyState?: React.ReactNode;
  onRowClick?: (row: TData) => void;
  /** Ordenacao no cliente. Para ordenar no servidor, controle via props da pagina. */
  enableSorting?: boolean;
  className?: string;
  /** Classe extra por linha — usado para marcar linhas canceladas ou inativas. */
  rowClassName?: (row: TData) => string | undefined;
}

export function DataTable<TData>({
  columns,
  data,
  isLoading,
  skeletonRows = 8,
  emptyState,
  onRowClick,
  enableSorting = true,
  className,
  rowClassName,
}: DataTableProps<TData>) {
  const [sorting, setSorting] = React.useState<SortingState>([]);

  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: enableSorting ? getSortedRowModel() : undefined,
    enableSorting,
  });

  const showSkeleton = isLoading && data.length === 0;
  const showEmpty = !isLoading && data.length === 0;

  return (
    <div className={cn("w-full overflow-x-auto", className)}>
      <table className="w-full border-collapse text-sm">
        <thead>
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id} className="bg-surface/50">
              {headerGroup.headers.map((header) => {
                const canSort = enableSorting && header.column.getCanSort();
                const sorted = header.column.getIsSorted();

                return (
                  <th
                    key={header.id}
                    scope="col"
                    style={{ width: header.column.columnDef.size }}
                    className="whitespace-nowrap px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wide text-text-secondary"
                  >
                    {header.isPlaceholder ? null : canSort ? (
                      <button
                        type="button"
                        onClick={header.column.getToggleSortingHandler()}
                        className="inline-flex items-center gap-1 transition-colors hover:text-text-primary"
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {sorted === "asc" ? (
                          <ArrowUp className="h-3 w-3 text-accent" />
                        ) : sorted === "desc" ? (
                          <ArrowDown className="h-3 w-3 text-accent" />
                        ) : (
                          <ChevronsUpDown className="h-3 w-3 opacity-40" />
                        )}
                      </button>
                    ) : (
                      flexRender(header.column.columnDef.header, header.getContext())
                    )}
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>

        <tbody>
          {showSkeleton
            ? Array.from({ length: skeletonRows }).map((_, rowIndex) => (
                <tr key={`skeleton-${rowIndex}`} className="border-t border-border/50">
                  {columns.map((_column, cellIndex) => (
                    <td key={cellIndex} className="px-4 py-3">
                      <Skeleton
                        className="h-3.5"
                        style={{ width: `${45 + ((cellIndex * 17) % 45)}%` }}
                      />
                    </td>
                  ))}
                </tr>
              ))
            : table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                  className={cn(
                    "border-t border-border/50 transition-colors",
                    onRowClick && "cursor-pointer hover:bg-surface-hover",
                    rowClassName?.(row.original),
                  )}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-3 align-middle text-text-secondary">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
        </tbody>
      </table>

      {showEmpty ? (
        <div className="border-t border-border/50">
          {emptyState ?? <EmptyState title="Nenhum registro encontrado" compact />}
        </div>
      ) : null}
    </div>
  );
}
