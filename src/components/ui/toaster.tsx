"use client";

import { Toaster as SonnerToaster } from "sonner";

/** Sonner com as cores do design system aplicadas. */
export function Toaster() {
  return (
    <SonnerToaster
      position="top-right"
      duration={4000}
      closeButton
      toastOptions={{
        classNames: {
          toast:
            "!bg-surface !border !border-border !text-text-primary !rounded-lg !shadow-xl !text-sm",
          title: "!text-text-primary !font-medium",
          description: "!text-text-secondary",
          actionButton: "!bg-accent !text-accent-fg",
          cancelButton: "!bg-surface-hover !text-text-secondary",
          closeButton: "!bg-surface-hover !border-border !text-text-secondary",
          success: "[&_[data-icon]]:!text-success",
          error: "[&_[data-icon]]:!text-danger",
          warning: "[&_[data-icon]]:!text-warning",
          info: "[&_[data-icon]]:!text-info",
        },
      }}
    />
  );
}
