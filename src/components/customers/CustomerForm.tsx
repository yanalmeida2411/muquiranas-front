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
import { useCreateCustomer, useUpdateCustomer } from "@/hooks/useCustomers";
import { customerSchema, type CustomerFormValues } from "@/lib/validations/customer.schema";
import { formatPhone, onlyDigits } from "@/lib/utils/masks";
import { ApiError } from "@/lib/api/errors";
import type { Customer } from "@/types/customer";

interface CustomerFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer?: Customer | null;
  /** Recebe o cliente salvo — usado para ja selecionar no PDV. */
  onSaved?: (customer: Customer) => void;
}

const EMPTY: CustomerFormValues = {
  name: "",
  phone: "",
  email: "",
  address: "",
  notes: "",
};

export function CustomerForm({ open, onOpenChange, customer, onSaved }: CustomerFormProps) {
  const createCustomer = useCreateCustomer();
  const updateCustomer = useUpdateCustomer();

  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CustomerFormValues>({
    resolver: zodResolver(customerSchema),
    defaultValues: EMPTY,
  });

  React.useEffect(() => {
    if (!open) return;
    reset(
      customer
        ? {
            name: customer.name,
            phone: formatPhone(customer.phone),
            email: customer.email ?? "",
            address: customer.address ?? "",
            notes: customer.notes ?? "",
          }
        : EMPTY,
    );
  }, [open, customer, reset]);

  async function onSubmit(values: CustomerFormValues) {
    // A API guarda o telefone so com digitos.
    const payload = {
      name: values.name,
      phone: onlyDigits(values.phone),
      email: values.email || "",
      address: values.address || "",
      notes: values.notes || "",
    };

    try {
      const saved = customer
        ? await updateCustomer.mutateAsync({ id: customer.id, payload })
        : await createCustomer.mutateAsync(payload);
      onSaved?.(saved);
      onOpenChange(false);
    } catch (error) {
      if (error instanceof ApiError) {
        for (const [field, message] of Object.entries(error.fieldErrors())) {
          if (field in EMPTY) {
            setError(field as keyof CustomerFormValues, { type: "server", message });
          }
        }
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle>{customer ? "Editar cliente" : "Novo cliente"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex min-h-0 flex-1 flex-col">
          <DialogBody className="space-y-4">
            <Field label="Nome" htmlFor="customer-name" required error={errors.name?.message}>
              <Input
                id="customer-name"
                autoFocus
                invalid={Boolean(errors.name)}
                {...register("name")}
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Telefone" htmlFor="customer-phone" error={errors.phone?.message}>
                <Controller
                  control={control}
                  name="phone"
                  render={({ field }) => (
                    <Input
                      id="customer-phone"
                      inputMode="tel"
                      placeholder="(11) 98765-4321"
                      className="tabular"
                      invalid={Boolean(errors.phone)}
                      value={field.value ?? ""}
                      onChange={(event) => field.onChange(formatPhone(event.target.value))}
                    />
                  )}
                />
              </Field>

              <Field label="E-mail" htmlFor="customer-email" error={errors.email?.message}>
                <Input
                  id="customer-email"
                  type="email"
                  invalid={Boolean(errors.email)}
                  {...register("email")}
                />
              </Field>
            </div>

            <Field label="Endereço" htmlFor="customer-address" error={errors.address?.message}>
              <Input id="customer-address" {...register("address")} />
            </Field>

            <Field label="Observações" htmlFor="customer-notes" error={errors.notes?.message}>
              <Textarea id="customer-notes" {...register("notes")} />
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
              {isSubmitting ? null : <Save />}
              {customer ? "Salvar alterações" : "Cadastrar cliente"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
