"use client";

import * as React from "react";
import { Search, UserPlus, Users, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useCustomers } from "@/hooks/useCustomers";
import { useDebounce } from "@/hooks/useDebounce";
import { formatPhone } from "@/lib/utils/masks";
import { cn } from "@/lib/utils/cn";
import type { CartParticipant } from "@/store/pdvStore";

interface ParticipantsSelectorProps {
  customerId: string | null;
  customerName: string | null;
  participants: CartParticipant[];
  onAdd: (id: string, name: string) => void;
  onRemove: (id: string) => void;
}

/**
 * Acompanhantes da venda: quem mais consumiu o combo, o kit ou a porcao.
 *
 * Duas decisoes que sustentam o resto:
 *
 * 1. **E opcional e fica fechado.** Uma venda de balcao continua sendo dois
 *    cliques; o bloco so aparece expandido quando ja ha acompanhante. O PDV nao
 *    pode ficar mais lento por causa de um recurso que a maioria das vendas nao
 *    usa.
 *
 * 2. **Exige cliente principal.** Sem alguem no `customerId`, uma lista de
 *    acompanhantes nao tem dono: e quem paga, quem aparece no cupom e quem
 *    entra na frente do rateio de pontos. Por isso o botao fica desabilitado
 *    ate o operador escolher o cliente da venda.
 *
 * A venda continua sendo UMA venda. O efeito de listar gente aqui e no Clube:
 * os pontos gerados sao divididos entre todos, nunca duplicados — quem garante
 * isso e o backend.
 */
export function ParticipantsSelector({
  customerId,
  customerName,
  participants,
  onAdd,
  onRemove,
}: ParticipantsSelectorProps) {
  const [open, setOpen] = React.useState(false);
  const [term, setTerm] = React.useState("");
  const debounced = useDebounce(term, 300);

  const { data, isFetching } = useCustomers({ search: debounced || undefined, limit: 8 });

  React.useEffect(() => {
    if (!open) setTerm("");
  }, [open]);

  // Quem ja esta na venda nao volta na busca: reoferecer o mesmo cliente e
  // convidar o operador a clicar em algo que nao faz nada.
  const alreadyIn = new Set([customerId, ...participants.map((p) => p.id)].filter(Boolean));
  const results = (data?.data ?? []).filter((customer) => !alreadyIn.has(customer.id));

  const disabled = !customerId;
  const total = participants.length + (customerId ? 1 : 0);

  return (
    <div className="rounded border border-border bg-pdv-item px-3 py-2">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs text-text-secondary">
          <Users className="h-3.5 w-3.5" />
          Participantes
          {participants.length > 0 ? (
            <span className="text-text-muted">· {total} clientes dividem</span>
          ) : (
            <span className="text-text-muted">(opcional)</span>
          )}
        </span>

        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              disabled={disabled}
              title={
                disabled
                  ? "Escolha o cliente da venda antes de adicionar participantes"
                  : "Adicionar outro cliente a esta venda"
              }
              className={cn(
                "inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs transition-colors",
                "text-accent hover:bg-accent-subtle disabled:cursor-not-allowed disabled:text-text-muted disabled:hover:bg-transparent",
              )}
            >
              <UserPlus className="h-3.5 w-3.5" />
              Adicionar cliente
            </button>
          </PopoverTrigger>

          <PopoverContent className="w-[320px] p-2" align="end">
            <Input
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              placeholder="Buscar por nome, telefone ou e-mail..."
              icon={isFetching ? <Spinner className="h-3.5 w-3.5" /> : <Search />}
              autoFocus
              className="h-9"
            />

            <div className="mt-2 max-h-64 overflow-y-auto">
              {results.map((customer) => (
                <button
                  key={customer.id}
                  type="button"
                  onClick={() => {
                    onAdd(customer.id, customer.name);
                    setOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded px-2.5 py-2 text-left text-sm text-text-secondary transition-colors hover:bg-surface-hover"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{customer.name}</span>
                    {customer.phone ? (
                      <span className="block truncate text-xs text-text-muted">
                        {formatPhone(customer.phone)}
                      </span>
                    ) : null}
                  </span>
                </button>
              ))}

              {!isFetching && results.length === 0 ? (
                <p className="px-2.5 py-6 text-center text-xs text-text-muted">
                  {debounced ? "Nenhum cliente encontrado." : "Busque o cliente pelo nome."}
                </p>
              ) : null}
            </div>
          </PopoverContent>
        </Popover>
      </div>

      {participants.length > 0 ? (
        <ul className="mt-2 space-y-1">
          {/* O principal aparece na lista para o operador enxergar todo mundo
              que divide a conta, mas nao pode ser removido daqui — trocar quem
              paga e no seletor de cliente, acima. */}
          <li className="flex items-center gap-2 text-xs text-text-primary">
            <span className="min-w-0 flex-1 truncate">{customerName}</span>
            <span className="shrink-0 text-[10px] uppercase tracking-wide text-text-muted">
              principal
            </span>
          </li>

          {participants.map((participant) => (
            <li
              key={participant.id}
              className="flex items-center gap-2 text-xs text-text-secondary"
            >
              <span className="min-w-0 flex-1 truncate">{participant.name}</span>
              <button
                type="button"
                onClick={() => onRemove(participant.id)}
                aria-label={`Remover ${participant.name} da venda`}
                className="shrink-0 rounded p-0.5 text-text-muted transition-colors hover:bg-surface-hover hover:text-danger"
              >
                <X className="h-3 w-3" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
