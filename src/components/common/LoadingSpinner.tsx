import { cn } from "@/lib/utils/cn";
import { Spinner } from "@/components/ui/spinner";

export function LoadingSpinner({ label, className }: { label?: string; className?: string }) {
  return (
    <div
      className={cn("flex items-center justify-center gap-2 py-10 text-text-secondary", className)}
      role="status"
    >
      <Spinner />
      {label ? <span className="text-sm">{label}</span> : null}
    </div>
  );
}
