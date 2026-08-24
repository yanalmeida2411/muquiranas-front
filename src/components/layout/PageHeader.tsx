import { cn } from "@/lib/utils/cn";

interface PageHeaderProps {
  title: string;
  description?: string;
  /** Botoes de acao a direita do titulo. */
  actions?: React.ReactNode;
  /** Linha de filtros abaixo do titulo. */
  toolbar?: React.ReactNode;
  className?: string;
}

export function PageHeader({ title, description, actions, toolbar, className }: PageHeaderProps) {
  return (
    <header className={cn("flex flex-col gap-4", className)}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-text-primary">{title}</h1>
          {description ? <p className="text-sm text-text-secondary">{description}</p> : null}
        </div>
        {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
      </div>
      {toolbar ? <div className="flex flex-wrap items-center gap-2">{toolbar}</div> : null}
    </header>
  );
}
