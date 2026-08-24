import { cn } from "@/lib/utils/cn";

/** Renderiza a tecla de atalho como um chip discreto: F2, F12, Esc. */
export function KeyHint({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <kbd
      className={cn(
        "inline-flex h-5 min-w-[1.5rem] items-center justify-center rounded border border-border bg-surface px-1.5",
        "font-mono text-[10px] font-medium text-text-muted",
        className,
      )}
    >
      {children}
    </kbd>
  );
}
