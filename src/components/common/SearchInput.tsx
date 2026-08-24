"use client";

import * as React from "react";
import { Search, X } from "lucide-react";
import { Input, type InputProps } from "@/components/ui/input";
import { cn } from "@/lib/utils/cn";

interface SearchInputProps extends Omit<InputProps, "icon" | "suffix" | "onChange" | "value"> {
  value: string;
  onChange: (value: string) => void;
  onClear?: () => void;
}

export const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
  function SearchInput({ value, onChange, onClear, className, placeholder, ...props }, ref) {
    return (
      <Input
        ref={ref}
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder ?? "Buscar..."}
        icon={<Search />}
        className={cn("[&::-webkit-search-cancel-button]:hidden", className)}
        suffix={
          value ? (
            <button
              type="button"
              onClick={() => {
                onChange("");
                onClear?.();
              }}
              className="rounded p-1 text-text-muted transition-colors hover:bg-surface-hover hover:text-text-primary"
              aria-label="Limpar busca"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null
        }
        {...props}
      />
    );
  },
);
