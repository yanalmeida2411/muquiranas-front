"use client";

import { cn } from "@/lib/utils/cn";
import { initials } from "@/lib/utils/masks";

interface AvatarProps {
  name: string | null | undefined;
  className?: string;
}

/** Avatar textual — o sistema nao guarda foto de usuario. */
export function Avatar({ name, className }: AvatarProps) {
  return (
    <span
      className={cn(
        "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
        "bg-accent-subtle text-xs font-semibold text-accent",
        className,
      )}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}
