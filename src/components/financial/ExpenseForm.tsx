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
import { MoneyInput } from "@/components/common/MoneyInput";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCreateExpense, useUpdateExpense } from "@/hooks/useExpenses";
import { expenseSchema, type ExpenseFormValues } from "@/lib/validations/expense.schema";
import { EXPENSE_CATEGORIES, EXPENSE_CATEGORY_LABELS } from "@/lib/utils/labels";
import { toApiDate } from "@/lib/utils/date";
import { ApiError } from "@/lib/api/errors";
import type { Expense } from "@/types/expense";

interface ExpenseFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  expense?: Expense | null;
}

export function ExpenseForm({ open, onOpenChange, expense }: ExpenseFormProps) {
  const createExpense = useCreateExpense();
  const updateExpense = useUpdateExpense();

  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      description: "",
      category: "SUPPLIES",
      amount: 0,
      date: toApiDate(new Date()) ?? "",
      notes: "",
    },
  });

  React.useEffect(() => {
    if (!open) return;
    reset(
      expense
        ? {
            description: expense.description,
            category: expense.category,
            amount: expense.amount,
            date: expense.date,
            notes: expense.notes ?? "",
          }
        : {
            description: "",
            category: "SUPPLIES",
            amount: 0,
            date: toApiDate(new Date()) ?? "",
            notes: "",
          },
    );
  }, [open, expense, reset]);

  async function onSubmit(values: ExpenseFormValues) {
    const payload = {
      description: values.description,
      category: values.category,
      amount: values.amount,
      date: values.date,
      notes: values.notes || "",
    };

    try {
      if (expense) {
        await updateExpense.mutateAsync({ id: expense.id, payload });
      } else {
        await createExpense.mutateAsync(payload);
      }
      onOpenChange(false);
    } catch (error) {
      if (error instanceof ApiError) {
        for (const [field, message] of Object.entries(error.fieldErrors())) {
          setError(field as keyof ExpenseFormValues, { type: "server", message });
        }
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>{expense ? "Editar despesa" : "Nova despesa"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex min-h-0 flex-1 flex-col">
          <DialogBody className="space-y-4">
            <Field
              label="Descrição"
              htmlFor="expense-description"
              required
              error={errors.description?.message}
            >
              <Input
                id="expense-description"
                autoFocus
                placeholder="Ex: compra de gelo e carvão"
                invalid={Boolean(errors.description)}
                {...register("description")}
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Categoria" required error={errors.category?.message}>
                <Controller
                  control={control}
                  name="category"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger invalid={Boolean(errors.category)}>
                        <SelectValue placeholder="Selecione..." />
                      </SelectTrigger>
                      <SelectContent>
                        {EXPENSE_CATEGORIES.map((category) => (
                          <SelectItem key={category} value={category}>
                            {EXPENSE_CATEGORY_LABELS[category]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </Field>

              <Field label="Valor" required error={errors.amount?.message}>
                <Controller
                  control={control}
                  name="amount"
                  render={({ field }) => (
                    <MoneyInput
                      value={field.value}
                      onChange={field.onChange}
                      invalid={Boolean(errors.amount)}
                    />
                  )}
                />
              </Field>
            </div>

            <Field label="Data" htmlFor="expense-date" required error={errors.date?.message}>
              <Input
                id="expense-date"
                type="date"
                invalid={Boolean(errors.date)}
                {...register("date")}
              />
            </Field>

            <Field label="Observações" htmlFor="expense-notes" error={errors.notes?.message}>
              <Textarea id="expense-notes" {...register("notes")} />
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
              {expense ? "Salvar" : "Registrar despesa"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
