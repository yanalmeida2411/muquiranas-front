"use client";

import * as React from "react";
import Link from "next/link";
import { Lock, Unlock } from "lucide-react";
import { toast } from "sonner";
import { CartPanel } from "@/components/pdv/CartPanel";
import { ProductSearch } from "@/components/pdv/ProductSearch";
import { SaleConfirmModal } from "@/components/pdv/SaleConfirmModal";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { ReceiptDialog } from "@/components/receipt/ReceiptDialog";
import { OfflineBanner } from "@/components/pdv/OfflineBanner";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { useOfflineQueueStore } from "@/store/offlineQueueStore";
import { ApiError } from "@/lib/api/errors";
import { KeyHint } from "@/components/common/KeyHint";
import { useHotkeys } from "@/hooks/useHotkeys";
import { useCreateSale } from "@/hooks/useSales";
import { useCurrentCashRegister } from "@/hooks/useCashRegister";
import { usePDVStore } from "@/store/pdvStore";
import { formatSaleNumber } from "@/lib/utils/masks";
import { formatCurrency } from "@/lib/utils/currency";
import type { Product } from "@/types/product";
import type { Sale } from "@/types/sale";

/** Estado do caixa do operador, com o caminho para resolver quando fechado. */
function CashChip({ open, registerNumber }: { open: boolean; registerNumber?: number }) {
  if (open) {
    return (
      <Link
        href="/caixa"
        className="inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-2.5 py-1 text-xs text-success transition-colors hover:bg-success/20"
      >
        <Unlock className="h-3 w-3" />
        Caixa #{registerNumber} aberto
      </Link>
    );
  }

  return (
    <Link
      href="/caixa"
      className="inline-flex items-center gap-1.5 rounded-full border border-warning/30 bg-warning/10 px-2.5 py-1 text-xs text-warning transition-colors hover:bg-warning/20"
    >
      <Lock className="h-3 w-3" />
      Caixa fechado · abrir
    </Link>
  );
}

export default function PDVPage() {
  const searchInputRef = React.useRef<HTMLInputElement>(null);

  const items = usePDVStore((state) => state.items);
  const customerName = usePDVStore((state) => state.customerName);
  const participants = usePDVStore((state) => state.participants);
  const paymentMethod = usePDVStore((state) => state.paymentMethod);
  const subtotal = usePDVStore((state) => state.subtotal);
  const totalDiscount = usePDVStore((state) => state.totalDiscount);
  const total = usePDVStore((state) => state.total);
  const notes = usePDVStore((state) => state.notes);
  const addItem = usePDVStore((state) => state.addItem);
  const clear = usePDVStore((state) => state.clear);
  const toSalePayload = usePDVStore((state) => state.toSalePayload);

  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [clearOpen, setClearOpen] = React.useState(false);
  const [customerPickerOpen, setCustomerPickerOpen] = React.useState(false);
  /** Ultima venda registrada, guardada so para o cupom. */
  const [lastSale, setLastSale] = React.useState<Sale | null>(null);
  const [receiptOpen, setReceiptOpen] = React.useState(false);

  const createSale = useCreateSale();
  // Estado do proprio caixa, visivel de onde o operador trabalha. Nao bloqueia a
  // venda — cartao e Pix nao passam pela gaveta e o bar nao para por causa disso
  // —, mas quem esta com o caixa fechado precisa saber antes de receber dinheiro.
  const cashRegister = useCurrentCashRegister();
  const { isOffline } = useOnlineStatus();
  const enqueueSale = useOfflineQueueStore((state) => state.enqueue);

  // Foco automatico ao abrir a tela: o operador ja comeca digitando.
  React.useEffect(() => {
    searchInputRef.current?.focus();
  }, []);

  const cartQuantities = React.useMemo(
    () => Object.fromEntries(items.map((item) => [item.productId, item.quantity])),
    [items],
  );

  const handlePick = React.useCallback(
    (product: Product) => {
      const existing = items.find((item) => item.productId === product.id);
      if (existing && product.stockQuantity > 0 && existing.quantity >= product.stockQuantity) {
        toast.warning(
          `Estoque de "${product.name}" esgotado no carrinho (${product.stockQuantity} disponíveis).`,
        );
        return;
      }
      addItem(product);
    },
    [items, addItem],
  );

  const openConfirm = React.useCallback(() => {
    if (items.length === 0) {
      toast.error("Adicione ao menos um produto para finalizar.");
      searchInputRef.current?.focus();
      return;
    }
    if (!paymentMethod) {
      toast.error("Selecione a forma de pagamento.");
      return;
    }
    setConfirmOpen(true);
  }, [items.length, paymentMethod]);

  /**
   * Guarda a venda na fila local e libera o caixa para o proximo cliente.
   *
   * Usado quando o servidor esta inacessivel — ou quando a tentativa online
   * falhou por rede, nao por regra de negocio. O dinheiro ja foi recebido no
   * balcao; segurar o operador ate a internet voltar seria pior do que
   * registrar depois.
   */
  function queueSale() {
    const payload = toSalePayload();
    if (!payload) return;

    enqueueSale(
      payload,
      total,
      items.reduce((sum, item) => sum + item.quantity, 0),
    );
    setConfirmOpen(false);
    clear();
    searchInputRef.current?.focus();
    toast.warning("Venda guardada na fila offline.", {
      description:
        "Ela sobe sozinha quando a conexão voltar. O estoque só é conferido na sincronização.",
      duration: 6000,
    });
  }

  async function finishSale() {
    const payload = toSalePayload();
    if (!payload) return;

    // Sem servidor, nao ha o que tentar: vai direto para a fila.
    if (isOffline) {
      queueSale();
      return;
    }

    try {
      const sale = await createSale.mutateAsync(payload);
      setConfirmOpen(false);
      clear();
      setLastSale(sale);
      searchInputRef.current?.focus();
      toast.success(`Venda ${formatSaleNumber(sale.saleNumber)} registrada!`, {
        description: `${formatCurrency(sale.total)} · ${sale.customer?.name ?? "Cliente não identificado"}`,
        // A impressao fica como acao do toast em vez de abrir sozinha: na
        // maioria das vendas de bar ninguem pede cupom, e um modal automatico
        // atrapalharia o proximo atendimento.
        action: {
          label: "Cupom",
          onClick: () => setReceiptOpen(true),
        },
      });
    } catch (error) {
      // Falha de REDE cai na fila: a venda aconteceu no balcao e nao pode ser
      // perdida so porque o link oscilou. Falha de REGRA (estoque, produto
      // inativo) nao vai para a fila — reenviar nao resolveria, e o operador
      // precisa corrigir o carrinho agora.
      if (error instanceof ApiError && error.code === "NETWORK_ERROR") {
        queueSale();
        return;
      }
      // O hook ja mostrou o toast com a mensagem do backend.
      // O carrinho e mantido para o operador corrigir e tentar de novo.
    }
  }

  useHotkeys({
    F2: () => {
      searchInputRef.current?.focus();
      searchInputRef.current?.select();
    },
    F10: () => setCustomerPickerOpen(true),
    F12: () => {
      if (confirmOpen) {
        void finishSale();
        return;
      }
      openConfirm();
    },
    Escape: () => {
      // Esc so limpa a busca quando nao ha modal aberto — senao o Radix fecha o modal.
      if (confirmOpen || clearOpen || customerPickerOpen) return;
      searchInputRef.current?.focus();
    },
  });

  return (
    // Sai do container do dashboard: o PDV ocupa a tela inteira.
    <div className="-mx-4 -my-6 min-h-[calc(100vh-56px)] bg-pdv-bg sm:-mx-6">
      {/* Altura travada so a partir de `lg`, onde busca e carrinho ficam lado a
          lado e cada painel rola por dentro. Abaixo disso os dois empilham: com
          altura fixa eles dividiriam a mesma tela e o carrinho sobraria com
          duas linhas visiveis. */}
      <div className="mx-auto flex min-h-[calc(100vh-56px)] max-w-container flex-col gap-4 p-4 sm:p-6 lg:h-[calc(100vh-56px)]">
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-semibold text-text-primary">Ponto de venda</h1>
            <CashChip
              open={Boolean(cashRegister.data)}
              registerNumber={cashRegister.data?.registerNumber}
            />
          </div>
          <div className="hidden items-center gap-3 text-xs text-text-muted lg:flex">
            <span className="flex items-center gap-1.5">
              <KeyHint>F2</KeyHint> buscar
            </span>
            <span className="flex items-center gap-1.5">
              <KeyHint>F10</KeyHint> cliente
            </span>
            <span className="flex items-center gap-1.5">
              <KeyHint>F12</KeyHint> finalizar
            </span>
          </div>
        </div>

        <OfflineBanner />

        <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[3fr_2fr]">
          <section className="min-h-[22rem] lg:min-h-0" aria-label="Busca de produtos">
            <ProductSearch
              onPick={handlePick}
              cartQuantities={cartQuantities}
              inputRef={searchInputRef}
            />
          </section>

          <section className="min-h-[30rem] lg:min-h-0" aria-label="Carrinho">
            <CartPanel
              customerPickerOpen={customerPickerOpen}
              onCustomerPickerOpenChange={setCustomerPickerOpen}
              onFinish={openConfirm}
              onRequestClear={() => setClearOpen(true)}
              finishing={createSale.isPending}
            />
          </section>
        </div>
      </div>

      {paymentMethod ? (
        <SaleConfirmModal
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          items={items}
          customerName={customerName}
          participants={participants}
          paymentMethod={paymentMethod}
          subtotal={subtotal}
          totalDiscount={totalDiscount}
          total={total}
          notes={notes}
          loading={createSale.isPending}
          onConfirm={() => void finishSale()}
        />
      ) : null}

      <ReceiptDialog sale={lastSale} open={receiptOpen} onOpenChange={setReceiptOpen} />

      <ConfirmDialog
        open={clearOpen}
        onOpenChange={setClearOpen}
        title="Limpar carrinho?"
        description="Todos os itens adicionados serão removidos. Esta ação não pode ser desfeita."
        confirmLabel="Limpar"
        onConfirm={() => {
          clear();
          setClearOpen(false);
          searchInputRef.current?.focus();
        }}
      />
    </div>
  );
}
