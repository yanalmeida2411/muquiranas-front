"use client";

import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Save } from "lucide-react";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useCreateSupplier, useUpdateSupplier } from "@/hooks/useSuppliers";
import { supplierSchema, type SupplierFormValues } from "@/lib/validations/supplier.schema";
import { formatDocument, formatPhone, onlyDigits } from "@/lib/utils/masks";
import { ApiError } from "@/lib/api/errors";
import type { Supplier } from "@/types/supplier";

interface SupplierFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  supplier?: Supplier | null;
  onSaved?: (supplier: Supplier) => void;
}

const EMPTY: SupplierFormValues = {
  name: "",
  tradeName: "",
  document: "",
  phone: "",
  whatsapp: "",
  email: "",
  address: "",
  notes: "",
  isActive: true,
};

export function SupplierForm({ open, onOpenChange, supplier, onSaved }: SupplierFormProps) {
  const createSupplier = useCreateSupplier();
  const updateSupplier = useUpdateSupplier();

  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SupplierFormValues>({
    resolver: zodResolver(supplierSchema),
    defaultValues: EMPTY,
  });

  React.useEffect(() => {
    if (!open) return;
    reset(
      supplier
        ? {
            name: supplier.name,
            tradeName: supplier.tradeName ?? "",
            document: formatDocument(supplier.document),
            phone: formatPhone(supplier.phone),
            whatsapp: formatPhone(supplier.whatsapp),
            email: supplier.email ?? "",
            address: supplier.address ?? "",
            notes: supplier.notes ?? "",
            isActive: supplier.isActive,
          }
        : EMPTY,
    );
  }, [open, supplier, reset]);

  async function onSubmit(values: SupplierFormValues) {
    // A API guarda documento e telefone so com digitos, como no cadastro de
    // cliente — a mascara e coisa de tela.
    const payload = {
      name: values.name,
      tradeName: values.tradeName || "",
      document: onlyDigits(values.document),
      phone: onlyDigits(values.phone),
      whatsapp: onlyDigits(values.whatsapp),
      email: values.email || "",
      address: values.address || "",
      notes: values.notes || "",
      isActive: values.isActive ?? true,
    };

    try {
      const saved = supplier
        ? await updateSupplier.mutateAsync({ id: supplier.id, payload })
        : await createSupplier.mutateAsync(payload);
      onSaved?.(saved);
      onOpenChange(false);
    } catch (error) {
      if (error instanceof ApiError) {
        for (const [field, message] of Object.entries(error.fieldErrors())) {
          if (field in EMPTY) {
            setError(field as keyof SupplierFormValues, { type: "server", message });
          }
        }
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle>{supplier ? "Editar fornecedor" : "Novo fornecedor"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex min-h-0 flex-1 flex-col">
          <DialogBody className="space-y-4">
            <Field
              label="Nome / Razão social"
              htmlFor="supplier-name"
              required
              error={errors.name?.message}
            >
              <Input
                id="supplier-name"
                autoFocus
                invalid={Boolean(errors.name)}
                {...register("name")}
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Nome fantasia"
                htmlFor="supplier-trade-name"
                error={errors.tradeName?.message}
                hint="Como o pessoal do bar chama."
              >
                <Input id="supplier-trade-name" {...register("tradeName")} />
              </Field>

              <Field
                label="CNPJ / CPF"
                htmlFor="supplier-document"
                error={errors.document?.message}
              >
                <Controller
                  control={control}
                  name="document"
                  render={({ field }) => (
                    <Input
                      id="supplier-document"
                      inputMode="numeric"
                      placeholder="12.345.678/0001-95"
                      className="tabular font-mono"
                      invalid={Boolean(errors.document)}
                      value={field.value ?? ""}
                      onChange={(event) => field.onChange(formatDocument(event.target.value))}
                    />
                  )}
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Telefone" htmlFor="supplier-phone" error={errors.phone?.message}>
                <Controller
                  control={control}
                  name="phone"
                  render={({ field }) => (
                    <Input
                      id="supplier-phone"
                      inputMode="tel"
                      placeholder="(11) 3456-7890"
                      className="tabular"
                      invalid={Boolean(errors.phone)}
                      value={field.value ?? ""}
                      onChange={(event) => field.onChange(formatPhone(event.target.value))}
                    />
                  )}
                />
              </Field>

              <Field
                label="WhatsApp"
                htmlFor="supplier-whatsapp"
                error={errors.whatsapp?.message}
                hint="É por onde o pedido costuma sair."
              >
                <Controller
                  control={control}
                  name="whatsapp"
                  render={({ field }) => (
                    <Input
                      id="supplier-whatsapp"
                      inputMode="tel"
                      placeholder="(11) 98765-4321"
                      className="tabular"
                      invalid={Boolean(errors.whatsapp)}
                      value={field.value ?? ""}
                      onChange={(event) => field.onChange(formatPhone(event.target.value))}
                    />
                  )}
                />
              </Field>
            </div>

            <Field label="E-mail" htmlFor="supplier-email" error={errors.email?.message}>
              <Input
                id="supplier-email"
                type="email"
                invalid={Boolean(errors.email)}
                {...register("email")}
              />
            </Field>

            <Field label="Endereço" htmlFor="supplier-address" error={errors.address?.message}>
              <Input id="supplier-address" {...register("address")} />
            </Field>

            <Field
              label="Observações"
              htmlFor="supplier-notes"
              error={errors.notes?.message}
              hint="Prazo de entrega, dia da visita do representante, pedido mínimo…"
            >
              <Textarea id="supplier-notes" {...register("notes")} />
            </Field>

            <div className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
              <div>
                <Label htmlFor="supplier-active">Fornecedor ativo</Label>
                <p className="mt-0.5 text-xs text-text-muted">
                  Inativo continua no histórico, mas sai da lista de quem se compra hoje.
                </p>
              </div>
              <Controller
                control={control}
                name="isActive"
                render={({ field }) => (
                  <Switch
                    id="supplier-active"
                    checked={field.value ?? true}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
            </div>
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
              {isSubmitting ? null : <Save />}
              {supplier ? "Salvar alterações" : "Cadastrar fornecedor"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
