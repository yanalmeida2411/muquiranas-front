"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  Eye,
  History,
  Lock,
  Scale,
  Unlock,
  Users,
  Wallet,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/common/EmptyState";
import { QueryError } from "@/components/common/QueryError";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { CashMovementsTable } from "@/components/cash/CashMovementsTable";
import { CloseRegisterDialog } from "@/components/cash/CloseRegisterDialog";
import { DifferenceCallout } from "@/components/cash/DifferenceCallout";
import { CashMovementDialog } from "@/components/cash/CashMovementDialog";
import { OpenRegisterDialog } from "@/components/cash/OpenRegisterDialog";
import { CashHistory } from "@/components/cash/CashHistory";
import { CashCell, CashDrawerSummary } from "@/components/cash/CashDrawerSummary";
import { PaymentBreakdown } from "@/components/cash/PaymentBreakdown";
import { useAuth } from "@/hooks/useAuth";
import {
  useCashMovements,
  useCashRegisters,
  useCurrentCashRegister,
} from "@/hooks/useCashRegister";
import { cashBreakdown } from "@/lib/cash/breakdown";
import { formatCurrency } from "@/lib/utils/currency";
import { formatDateTime, formatElapsed } from "@/lib/utils/date";
import type { CashRegister, ManualCashMovementType } from "@/types/cash";

export default function CaixaPage() {
  const { can, canOperateCash } = useAuth();

  /*
   * "Enxerga o caixa dos outros" deixou de ser sinonimo de ADMIN.
   *
   * Com cinco cargos, quem ve o movimento de todos os turnos e quem tem
   * `cash.history` (administrador, gerente e financeiro) — que e exatamente o
   * recorte que o backend usa em GET /cash-registers. Continuar perguntando
   * `role === "ADMIN"` deixaria o gerente sem o card que existe para fechar o
   * caixa de quem foi embora sem fechar, e o financeiro sem o extrato que ele
   * precisa conferir.
   */
  const seesAllRegisters = can("cash.history");
  const { data: register, isLoading, isError, error, refetch } = useCurrentCashRegister();

  const [openDialog, setOpenDialog] = React.useState(false);
  const [closeDialog, setCloseDialog] = React.useState(false);
  const [movementKind, setMovementKind] = React.useState<ManualCashMovementType | null>(null);
  /** Turno de outro operador que o administrador escolheu fechar. */
  const [closingOther, setClosingOther] = React.useState<CashRegister | null>(null);
  /** Resumo exibido logo apos o fechamento, antes de voltar ao estado "sem caixa". */
  const [justClosed, setJustClosed] = React.useState<CashRegister | null>(null);

  const canOpen = can("cash.open");
  // O vendedor abre e fecha o turno DELE. O rotulo diz isso — "Abrir caixa"
  // num sistema com varios operadores sugere um caixa unico da casa.
  const openLabel = seesAllRegisters ? "Abrir caixa" : "Abrir meu caixa";

  // O turno em foco e sempre o do usuario logado; a checagem de dono cobre o
  // caso do administrador olhando um caixa que nao e dele.
  const canOperateCurrent = canOperateCash(register?.userId);
  const canCloseCurrent = Boolean(register) && can("cash.close") && canOperateCurrent;

  /**
   * Turnos abertos por OUTROS operadores.
   *
   * Ver a lista e uma coisa (`cash.history`); poder FECHAR o turno alheio e
   * outra (`canOperateCash`, que responde ADMIN e gerente). O financeiro
   * acompanha sem fechar — quem confere nao deveria poder fechar pelo outro.
   */
  const openRegisters = useCashRegisters({ status: "OPEN", page: 1, limit: 20 }, seesAllRegisters);
  const otherOpen = (openRegisters.data?.data ?? []).filter((item) => item.id !== register?.id);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Caixa"
        description="Abertura, movimentações e conferência do turno."
        actions={
          register ? (
            <div className="flex flex-wrap items-center gap-2">
              {can("cash.movement") && canOperateCurrent ? (
                <>
                  <Button variant="secondary" onClick={() => setMovementKind("SUPPLY")}>
                    <ArrowDownLeft />
                    Suprimento
                  </Button>
                  <Button variant="secondary" onClick={() => setMovementKind("WITHDRAWAL")}>
                    <ArrowUpRight />
                    Sangria
                  </Button>
                </>
              ) : null}
              {can("cash.reopen") ? (
                <Button variant="ghost" onClick={() => setMovementKind("ADJUSTMENT")}>
                  <Scale />
                  Ajuste
                </Button>
              ) : null}
              {canCloseCurrent ? (
                <Button variant="primary" onClick={() => setCloseDialog(true)}>
                  <Lock />
                  Fechar caixa
                </Button>
              ) : null}
            </div>
          ) : canOpen ? (
            <Button variant="primary" onClick={() => setOpenDialog(true)}>
              <Unlock />
              {openLabel}
            </Button>
          ) : null
        }
      />

      {isError ? (
        /* A consulta falhou — mas "sem caixa aberto" continua sendo o estado
           mais provavel, e sem o botao de abrir o operador fica parado. O
           backend recusa a abertura duplicada com 409, entao oferecer a acao
           aqui nao cria risco. */
        <Card>
          <QueryError error={error} onRetry={() => void refetch()} />
          {canOpen ? (
            <CardContent className="flex justify-center pb-6">
              <Button variant="secondary" onClick={() => setOpenDialog(true)}>
                <Unlock />
                {openLabel}
              </Button>
            </CardContent>
          ) : null}
        </Card>
      ) : isLoading ? (
        <Card className="p-12">
          <LoadingSpinner label="Carregando o caixa…" />
        </Card>
      ) : register ? (
        <OpenRegisterPanel
          register={register}
          canSeeMovements={canOperateCurrent}
          canSeeDetail={seesAllRegisters}
        />
      ) : (
        <ClosedState
          lastClosed={justClosed}
          canOpen={canOpen}
          openLabel={openLabel}
          onOpen={() => setOpenDialog(true)}
          onDismiss={() => setJustClosed(null)}
        />
      )}

      {seesAllRegisters && otherOpen.length > 0 ? (
        <OtherOpenRegisters
          registers={otherOpen}
          onClose={setClosingOther}
          canClose={(ownerId) => can("cash.close") && canOperateCash(ownerId)}
        />
      ) : null}

      {/* GET /cash-registers exige `cash.history`: para quem opera o balcao
          este card so mostraria um 403. O turno dele esta acima, na tela. */}
      {can("cash.history") ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="h-4 w-4 text-text-muted" />
              Histórico de caixas
            </CardTitle>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            <CashHistory />
          </CardContent>
        </Card>
      ) : null}

      <OpenRegisterDialog open={openDialog} onOpenChange={setOpenDialog} />

      {register ? (
        <>
          <CashMovementDialog
            kind={movementKind}
            register={register}
            onClose={() => setMovementKind(null)}
          />
          <CloseRegisterDialog
            open={closeDialog}
            onOpenChange={setCloseDialog}
            register={register}
            onClosed={setJustClosed}
          />
        </>
      ) : null}

      {closingOther ? (
        <CloseRegisterDialog
          open
          onOpenChange={(open) => {
            if (!open) setClosingOther(null);
          }}
          register={closingOther}
          onClosed={(closed) => {
            setClosingOther(null);
            setJustClosed(closed);
          }}
        />
      ) : null}
    </div>
  );
}

/**
 * Painel do turno aberto: gaveta, formas de pagamento e extrato.
 *
 * A tela responde duas perguntas que NAO podem compartilhar um numero so:
 * "quanto tem de dinheiro aqui?" (gaveta, conferivel na mao) e "quanto este
 * turno movimentou?" (todas as formas). Por isso os dois blocos sao separados
 * e o destaque do topo continua sendo o esperado em especie — e o unico numero
 * que alguem vai comparar com cedulas.
 */
function OpenRegisterPanel({
  register,
  canSeeMovements,
  canSeeDetail,
}: {
  register: CashRegister;
  canSeeMovements: boolean;
  canSeeDetail: boolean;
}) {
  // O extrato de um turno alheio responde 403 para o vendedor — nem pedimos.
  const { data: movements, isLoading } = useCashMovements(canSeeMovements ? register.id : null, {
    page: 1,
    limit: 100,
  });
  const totals = register.totals;
  const breakdown = cashBreakdown(totals);

  return (
    <>
      <Card>
        <CardHeader>
          <div className="min-w-0 space-y-1">
            <CardTitle className="flex items-center gap-2">
              <Wallet className="h-4 w-4 text-accent" />
              Caixa #{register.registerNumber}
              <Badge variant="accent">Aberto</Badge>
            </CardTitle>
            <p className="text-sm text-text-secondary">
              {register.user?.name ?? "—"} · aberto {formatElapsed(register.openedAt)} atrás, às{" "}
              {formatDateTime(register.openedAt)}
            </p>
          </div>

          <div className="flex shrink-0 items-start gap-6">
            <div className="text-right">
              <p className="text-xs uppercase tracking-wide text-text-muted">Total movimentado</p>
              <p className="tabular text-xl font-semibold leading-tight text-text-secondary">
                {formatCurrency(breakdown.total)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs uppercase tracking-wide text-text-muted">Esperado na gaveta</p>
              <p className="tabular text-3xl font-bold leading-tight text-text-primary">
                {formatCurrency(totals?.expectedAmount ?? register.openingAmount)}
              </p>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
              Dinheiro — o que está na gaveta
            </h3>
            <CashDrawerSummary register={register} />
            <p className="text-xs text-text-muted">
              Cartão e Pix não entram nesta conta — só o dinheiro que passa pela gaveta é conferido
              no fechamento.
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
              Vendas por forma de pagamento
            </h3>
            <PaymentBreakdown totals={totals} />
          </section>

          {canSeeDetail ? (
            <Button variant="ghost" size="sm" asChild>
              <Link href={`/caixa/${register.id}`}>
                <Eye />
                Ver detalhamento do caixa
              </Link>
            </Button>
          ) : null}
        </CardContent>
      </Card>

      {canSeeMovements ? (
        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle>Movimentações do turno</CardTitle>
          </CardHeader>
          <CashMovementsTable movements={movements?.data ?? []} isLoading={isLoading} />
        </Card>
      ) : null}
    </>
  );
}

/**
 * Turnos abertos por outros operadores.
 *
 * Existe para a supervisao nao ficar sem saida quando um operador termina o
 * expediente sem fechar: o `GET /cash-registers/current` devolve o caixa DELE,
 * entao sem esta lista o turno do outro fica invisivel na tela. Cada turno
 * mostra as formas de pagamento separadas — e o "quais caixas estao abertos
 * agora, e quanto cada um ja movimentou?".
 *
 * Ver a lista e fechar o turno alheio sao permissoes diferentes: o financeiro
 * acompanha, o administrador e o gerente fecham. Por isso o botao "Fechar" some
 * por linha, e nao o card inteiro.
 */
function OtherOpenRegisters({
  registers,
  onClose,
  canClose,
}: {
  registers: CashRegister[];
  onClose: (register: CashRegister) => void;
  canClose: (ownerId: string | undefined) => boolean;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="h-4 w-4 text-text-muted" />
          Caixas abertos por outros operadores
        </CardTitle>
        <Badge variant="accent">{registers.length} aberto(s)</Badge>
      </CardHeader>
      <CardContent className="space-y-3">
        {registers.map((item) => (
          <div key={item.id} className="space-y-3 rounded border border-border p-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-sm font-medium text-text-primary">
                  Caixa #{item.registerNumber}
                  <Badge variant="accent">Aberto</Badge>
                </p>
                <p className="truncate text-xs text-text-secondary">
                  {item.user?.name ?? "—"} · aberto há {formatElapsed(item.openedAt)}, às{" "}
                  {formatDateTime(item.openedAt)} · início de {formatCurrency(item.openingAmount)}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-xs uppercase tracking-wide text-text-muted">
                    Esperado na gaveta
                  </p>
                  <p className="tabular text-lg font-semibold text-text-primary">
                    {formatCurrency(item.totals?.expectedAmount ?? item.openingAmount)}
                  </p>
                </div>
                <Button variant="ghost" size="sm" asChild>
                  <Link href={`/caixa/${item.id}`}>
                    <Eye />
                    Detalhes
                  </Link>
                </Button>
                {canClose(item.userId) ? (
                  <Button variant="secondary" onClick={() => onClose(item)}>
                    <Lock />
                    Fechar
                  </Button>
                ) : null}
              </div>
            </div>

            <PaymentBreakdown totals={item.totals} showHint={false} />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

/** Estado sem caixa aberto — e, logo após fechar, o resumo da conferência. */
function ClosedState({
  lastClosed,
  canOpen,
  openLabel,
  onOpen,
  onDismiss,
}: {
  lastClosed: CashRegister | null;
  canOpen: boolean;
  openLabel: string;
  onOpen: () => void;
  onDismiss: () => void;
}) {
  if (lastClosed) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Caixa #{lastClosed.registerNumber} fechado</CardTitle>
          <Button variant="ghost" size="sm" onClick={onDismiss}>
            Concluir
          </Button>
        </CardHeader>
        <CardContent className="space-y-5">
          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
              Conferência do dinheiro
            </h3>
            <div className="grid gap-px overflow-hidden rounded border border-border bg-border sm:grid-cols-3">
              <CashCell
                label="Valor esperado"
                value={formatCurrency(lastClosed.expectedAmount ?? 0)}
                hint="Só dinheiro em espécie"
              />
              <CashCell
                label="Valor informado"
                value={formatCurrency(lastClosed.countedAmount ?? 0)}
                hint="Contado na gaveta"
              />
              <CashCell label="Diferença" value={formatCurrency(lastClosed.difference ?? 0)} />
            </div>

            <DifferenceCallout
              difference={lastClosed.difference ?? 0}
              kind={lastClosed.differenceKind}
            />
          </section>

          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
              Vendas por forma de pagamento
            </h3>
            <PaymentBreakdown totals={lastClosed.totals} />
          </section>

          {lastClosed.closingNotes ? (
            <p className="rounded border border-border bg-surface-hover p-3 text-sm text-text-secondary">
              {lastClosed.closingNotes}
            </p>
          ) : null}

          {canOpen ? (
            <Button variant="primary" onClick={onOpen}>
              <Unlock />
              Abrir novo caixa
            </Button>
          ) : null}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <EmptyState
        icon={<Banknote />}
        title="Nenhum caixa aberto"
        description={
          canOpen
            ? "Abra o caixa informando o troco inicial para começar o turno. As vendas em dinheiro passam a ser registradas na gaveta."
            : "Nenhum caixa aberto no momento. Fale com o administrador para iniciar o turno."
        }
        action={
          canOpen ? (
            <Button variant="primary" onClick={onOpen}>
              <Unlock />
              {openLabel}
            </Button>
          ) : undefined
        }
      />
    </Card>
  );
}
