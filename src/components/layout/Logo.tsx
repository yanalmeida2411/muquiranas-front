import { cn } from "@/lib/utils/cn";

/** Marca do sistema: um copo estilizado sobre o quadrado do accent. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-fg",
        className,
      )}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" fill="none" className="h-[18px] w-[18px]">
        <path
          d="M6 4h12l-1.4 7.2a5 5 0 0 1-3.1 3.7V19h2.5a1 1 0 1 1 0 2h-8a1 1 0 1 1 0-2H10.5v-4.1a5 5 0 0 1-3.1-3.7L6 4Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M6.6 7.5h10.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    </span>
  );
}

export function Logo({ collapsed }: { collapsed?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 overflow-hidden">
      <LogoMark />
      {collapsed ? null : (
        <div className="min-w-0 leading-tight">
          <p className="truncate text-sm font-semibold text-text-primary">Muquiranas</p>
          <p className="truncate text-[10px] uppercase tracking-wider text-text-muted">Bar · PDV</p>
        </div>
      )}
    </div>
  );
}
