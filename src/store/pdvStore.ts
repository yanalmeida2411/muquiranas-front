"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { roundMoney } from "@/lib/utils/currency";
import { uuid } from "@/lib/utils/id";
import type { DiscountType, PaymentMethod, ProductUnit } from "@/types/common";
import type { Product } from "@/types/product";
import type { CreateSalePayload } from "@/types/sale";

export interface CartItem {
  productId: string;
  name: string;
  sku: string;
  unit: ProductUnit;
  unitPrice: number;
  quantity: number;
  /** Estoque disponivel no momento em que o item entrou — trava o botao de somar. */
  availableStock: number;
  discount: number;
  discountType: DiscountType;
  /** Desconto ja resolvido em reais. */
  discountAmount: number;
  /** unitPrice * quantity - discountAmount */
  subtotal: number;
}

interface Totals {
  subtotal: number;
  totalDiscount: number;
  total: number;
}

/** Um acompanhante da venda compartilhada, guardado so com o que a tela mostra. */
export interface CartParticipant {
  id: string;
  name: string;
}

interface PDVState extends Totals {
  items: CartItem[];
  customerId: string | null;
  customerName: string | null;
  /**
   * Acompanhantes da venda — os clientes ALEM do principal.
   *
   * O cliente principal nao entra nesta lista: ele ja e `customerId`, e o
   * backend o coloca na frente do rateio sozinho. Guardar os dois aqui faria a
   * tela ter que se lembrar de nao mandar o principal duas vezes.
   */
  participants: CartParticipant[];
  paymentMethod: PaymentMethod | null;
  discount: number;
  discountType: DiscountType;
  notes: string;
  /** productId do ultimo item mexido — dispara a animacao de destaque. */
  lastTouchedId: string | null;
  /**
   * Chave de idempotencia da tentativa de venda em curso.
   *
   * Nasce no primeiro `toSalePayload()` e sobrevive a quantas retentativas
   * forem necessarias — e isso que faz o backend reconhecer o reenvio como a
   * MESMA venda em vez de cobrar de novo. Qualquer alteracao no carrinho a
   * descarta: mudou o que esta sendo vendido, e outra venda.
   */
  saleAttemptKey: string | null;

  addItem: (product: Product, quantity?: number) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  incrementQuantity: (productId: string, delta: number) => void;
  updateItemDiscount: (productId: string, discount: number, type: DiscountType) => void;
  setCustomer: (id: string | null, name: string | null) => void;
  addParticipant: (id: string, name: string) => void;
  removeParticipant: (id: string) => void;
  setPaymentMethod: (method: PaymentMethod | null) => void;
  setDiscount: (value: number, type: DiscountType) => void;
  setNotes: (notes: string) => void;
  clear: () => void;
  clearLastTouched: () => void;
  /** Monta o payload de POST /sales — sem precos, o backend recalcula. */
  toSalePayload: () => CreateSalePayload | null;
}

/** Resolve um desconto (fixo ou percentual) em reais, nunca acima da base. */
export function resolveDiscount(base: number, discount: number, type: DiscountType): number {
  if (!discount || discount <= 0 || base <= 0) return 0;
  const amount = type === "PERCENT" ? (base * discount) / 100 : discount;
  return roundMoney(Math.min(amount, base));
}

function buildItem(item: Omit<CartItem, "discountAmount" | "subtotal">): CartItem {
  const gross = roundMoney(item.unitPrice * item.quantity);
  const discountAmount = resolveDiscount(gross, item.discount, item.discountType);
  return { ...item, discountAmount, subtotal: roundMoney(gross - discountAmount) };
}

/**
 * Totais recalculados a cada mutacao.
 * Sao apenas para exibicao imediata — quem fecha a conta e o backend.
 */
function computeTotals(items: CartItem[], discount: number, discountType: DiscountType): Totals {
  const subtotal = roundMoney(items.reduce((sum, item) => sum + item.subtotal, 0));
  const totalDiscount = resolveDiscount(subtotal, discount, discountType);
  return { subtotal, totalDiscount, total: roundMoney(subtotal - totalDiscount) };
}

const emptyCart = {
  items: [] as CartItem[],
  customerId: null as string | null,
  customerName: null as string | null,
  participants: [] as CartParticipant[],
  paymentMethod: null as PaymentMethod | null,
  discount: 0,
  discountType: "FIXED" as DiscountType,
  notes: "",
  lastTouchedId: null as string | null,
  saleAttemptKey: null as string | null,
  subtotal: 0,
  totalDiscount: 0,
  total: 0,
};

export const usePDVStore = create<PDVState>()(
  persist(
    (set, get) => {
      /**
       * Aplica a mudanca nos itens e ja reprocessa os totais.
       * Descarta a chave de idempotencia: outro carrinho, outra venda.
       */
      const commit = (items: CartItem[], touchedId: string | null) =>
        set((state) => ({
          items,
          lastTouchedId: touchedId,
          saleAttemptKey: null,
          ...computeTotals(items, state.discount, state.discountType),
        }));

      return {
        ...emptyCart,

        addItem(product, quantity = 1) {
          const items = [...get().items];
          const index = items.findIndex((item) => item.productId === product.id);

          if (index >= 0) {
            // Produto ja no carrinho incrementa a quantidade, nunca duplica a linha.
            const current = items[index];
            const desired = current.quantity + quantity;
            const nextQuantity =
              product.stockQuantity > 0 ? Math.min(desired, product.stockQuantity) : desired;

            items[index] = buildItem({
              ...current,
              quantity: nextQuantity,
              unitPrice: product.salePrice,
              availableStock: product.stockQuantity,
            });
          } else {
            items.push(
              buildItem({
                productId: product.id,
                name: product.name,
                sku: product.sku,
                unit: product.unit,
                unitPrice: product.salePrice,
                quantity,
                availableStock: product.stockQuantity,
                discount: 0,
                discountType: "FIXED",
              }),
            );
          }

          commit(items, product.id);
        },

        removeItem(productId) {
          commit(
            get().items.filter((item) => item.productId !== productId),
            null,
          );
        },

        updateQuantity(productId, quantity) {
          if (quantity <= 0) {
            get().removeItem(productId);
            return;
          }
          const items = get().items.map((item) =>
            item.productId === productId ? buildItem({ ...item, quantity }) : item,
          );
          commit(items, productId);
        },

        incrementQuantity(productId, delta) {
          const item = get().items.find((entry) => entry.productId === productId);
          if (!item) return;
          get().updateQuantity(productId, item.quantity + delta);
        },

        updateItemDiscount(productId, discount, type) {
          const items = get().items.map((item) =>
            item.productId === productId
              ? buildItem({ ...item, discount, discountType: type })
              : item,
          );
          commit(items, productId);
        },

        // Cliente, pagamento, desconto e observacao fazem parte do que sera
        // cobrado — mexer neles tambem invalida a chave da tentativa anterior.
        setCustomer(id, name) {
          // Trocar (ou tirar) o cliente principal descarta os acompanhantes: eles
          // foram escolhidos para dividir a conta DAQUELA pessoa, e manter a lista
          // deixaria participantes orfaos de uma venda que mudou de dono.
          set({ customerId: id, customerName: name, participants: [], saleAttemptKey: null });
        },

        addParticipant(id, name) {
          const state = get();
          // O principal ja participa por definicao; repetir alguem daria a essa
          // pessoa duas parcelas de pontos.
          if (id === state.customerId) return;
          if (state.participants.some((participant) => participant.id === id)) return;
          set({ participants: [...state.participants, { id, name }], saleAttemptKey: null });
        },

        removeParticipant(id) {
          set((state) => ({
            participants: state.participants.filter((participant) => participant.id !== id),
            saleAttemptKey: null,
          }));
        },

        setPaymentMethod(method) {
          set({ paymentMethod: method, saleAttemptKey: null });
        },

        setDiscount(value, type) {
          set((state) => ({
            discount: value,
            discountType: type,
            saleAttemptKey: null,
            ...computeTotals(state.items, value, type),
          }));
        },

        setNotes(notes) {
          set({ notes, saleAttemptKey: null });
        },

        clear() {
          set({ ...emptyCart });
        },

        clearLastTouched() {
          set({ lastTouchedId: null });
        },

        toSalePayload() {
          const state = get();
          if (state.items.length === 0 || !state.paymentMethod) return null;

          // A chave e criada uma vez por tentativa e reaproveitada enquanto o
          // carrinho nao mudar. Sem isso, o retry apos um timeout viraria uma
          // segunda venda — o cenario que a idempotencia existe para evitar.
          let key = state.saleAttemptKey;
          if (!key) {
            key = uuid();
            set({ saleAttemptKey: key });
          }

          return {
            idempotencyKey: key,
            customerId: state.customerId,
            // Omitido em venda normal: o backend so trata a venda como
            // compartilhada quando o campo vem preenchido.
            participantIds:
              state.participants.length > 0
                ? state.participants.map((participant) => participant.id)
                : undefined,
            items: state.items.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              discount: item.discount || undefined,
              discountType: item.discount ? item.discountType : undefined,
            })),
            discount: state.discount || undefined,
            discountType: state.discount ? state.discountType : undefined,
            paymentMethod: state.paymentMethod,
            notes: state.notes.trim(),
          };
        },
      };
    },
    {
      name: "muquiranas.pdv-cart",
      storage: createJSONStorage(() => localStorage),
      // Sobrevive a um F5 acidental no meio do atendimento.
      partialize: (state) => ({
        items: state.items,
        customerId: state.customerId,
        customerName: state.customerName,
        participants: state.participants,
        discount: state.discount,
        discountType: state.discountType,
        notes: state.notes,
        // A chave viaja com o carrinho: se o operador der F5 logo apos um
        // timeout, a retentativa continua sendo a MESMA venda.
        saleAttemptKey: state.saleAttemptKey,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        const totals = computeTotals(state.items, state.discount, state.discountType);
        state.subtotal = totals.subtotal;
        state.totalDiscount = totals.totalDiscount;
        state.total = totals.total;
      },
    },
  ),
);

export const selectItemCount = (state: PDVState) =>
  state.items.reduce((sum, item) => sum + item.quantity, 0);
