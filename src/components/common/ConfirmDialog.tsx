"use client";

import * as React from "react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "primary";
  loading?: boolean;
  /** Pede um motivo obrigatorio antes de confirmar (cancelamento de venda/comanda). */
  requireReason?: boolean;
  reasonLabel?: string;
  reasonPlaceholder?: string;
  onConfirm: (reason?: string) => void | Promise<void>;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  variant = "danger",
  loading,
  requireReason,
  reasonLabel = "Motivo",
  reasonPlaceholder = "Descreva o motivo...",
  onConfirm,
}: ConfirmDialogProps) {
  const [reason, setReason] = React.useState("");
  const [touched, setTouched] = React.useState(false);

  // Limpa o motivo sempre que o dialogo reabre, para nao vazar do uso anterior.
  React.useEffect(() => {
    if (open) {
      setReason("");
      setTouched(false);
    }
  }, [open]);

  const reasonInvalid = requireReason && touched && reason.trim().length < 3;

  async function handleConfirm() {
    if (requireReason) {
      setTouched(true);
      if (reason.trim().length < 3) return;
    }
    await onConfirm(requireReason ? reason.trim() : undefined);
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogTitle>{title}</AlertDialogTitle>
        {description ? <AlertDialogDescription>{description}</AlertDialogDescription> : null}

        {requireReason ? (
          <div className="mt-4 flex flex-col gap-1.5">
            <Label htmlFor="confirm-reason" required>
              {reasonLabel}
            </Label>
            <Textarea
              id="confirm-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              onBlur={() => setTouched(true)}
              placeholder={reasonPlaceholder}
              invalid={reasonInvalid || undefined}
              autoFocus
            />
            {reasonInvalid ? (
              <p className="text-xs text-danger" role="alert">
                Informe ao menos 3 caracteres.
              </p>
            ) : null}
          </div>
        ) : null}

        <AlertDialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant={variant} onClick={handleConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
