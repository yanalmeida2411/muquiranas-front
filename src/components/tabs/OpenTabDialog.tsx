"use client";

import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { useOpenTab } from "@/hooks/useTabs";
import { openTabSchema, type OpenTabFormValues } from "@/lib/validations/tab.schema";
import { TAB_TYPES, TAB_TYPE_LABELS } from "@/lib/utils/labels";
import { ApiError } from "@/lib/api/errors";
import type { Tab, TabType } from "@/types/tab";

interface OpenTabDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpened?: (tab: Tab) => void;
}

const PLACEHOLDERS: Record<TabType, string> = {
  TABLE: "Mesa 5",
  NAME: "João da esquina",
  CARD: "Ficha 12",
};

export function OpenTabDialog({ open, onOpenChange, onOpened }: OpenTabDialogProps) {
  const openTab = useOpenTab();

  const {
    register,
    handleSubmit,
    control,
    reset,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<OpenTabFormValues>({
    resolver: zodResolver(openTabSchema),
    defaultValues: { label: "", type: "TABLE", customerId: null, notes: "" },
  });

  React.useEffect(() => {
    if (open) reset({ label: "", type: "TABLE", customerId: null, notes: "" });
  }, [open, reset]);

  const type = watch("type");

  async function onSubmit(values: OpenTabFormValues) {
    try {
      const tab = await openTab.mutateAsync({
        label: values.label,
        type: values.type,
        customerId: values.customerId ?? null,
        notes: values.notes || "",
      });
      onOpened?.(tab);
      onOpenChange(false);
    } catch (error) {
      // Nome de comanda em uso volta como 409 — mostra no proprio campo.
      if (error instanceof ApiError && error.code === "TAB_LABEL_IN_USE") {
        setError("label", { type: "server", message: error.message });
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>Abrir comanda</DialogTitle>
          <DialogDescription>
            Os itens lançados baixam o estoque na hora e viram uma venda no fechamento.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex min-h-0 flex-1 flex-col">
          <DialogBody className="space-y-4">
            <Field label="Tipo">
              <Controller
                control={control}
                name="type"
                render={({ field }) => (
                  <Segmented
                    aria-label="Tipo de comanda"
                    value={field.value}
                    onChange={field.onChange}
                    options={TAB_TYPES.map((tabType) => ({
                      value: tabType,
                      label: TAB_TYPE_LABELS[tabType],
                    }))}
                  />
                )}
              />
            </Field>

            <Field
              label="Identificação"
              htmlFor="tab-label"
              required
              error={errors.label?.message}
              hint="Precisa ser única entre as comandas abertas."
            >
              <Input
                id="tab-label"
                autoFocus
                placeholder={PLACEHOLDERS[type]}
                invalid={Boolean(errors.label)}
                {...register("label")}
              />
            </Field>

            <Field label="Observações" htmlFor="tab-notes" error={errors.notes?.message}>
              <Textarea id="tab-notes" {...register("notes")} />
            </Field>
          </DialogBody>

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>
            <Button type="submit" variant="primary" loading={isSubmitting}>
              {isSubmitting ? null : <Plus />}
              Abrir comanda
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
