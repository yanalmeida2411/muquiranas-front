import {
  BarChart3,
  Boxes,
  ClipboardList,
  Truck,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { LogoMark } from "@/components/layout/Logo";

/** O que o sistema controla. Seis itens: a lista e argumento, nao inventario. */
const MODULES: { icon: LucideIcon; label: string }[] = [
  { icon: ClipboardList, label: "Vendas e comandas" },
  { icon: Wallet, label: "Caixa e financeiro" },
  { icon: Boxes, label: "Estoque" },
  { icon: Users, label: "Clientes e fidelidade" },
  { icon: Truck, label: "Fornecedores" },
  { icon: BarChart3, label: "Desempenho" },
];

/** Alturas da coluna decorativa, em % — sobe, mas nao em linha reta. */
const GROWTH = [38, 52, 44, 63, 71, 66, 84, 100];

/**
 * Painel institucional do login.
 *
 * NAO le os tokens de tema. As duas telas de dentro do sistema trocam de cor
 * com o modo claro/escuro; esta superficie e a marca, e no modo escuro o
 * `--accent` vira verde medio — o mesmo `text-white` que aqui da 8,6:1 cairia
 * para 2,2:1 e o painel inteiro ficaria ilegivel. Verde escuro fixo, entao, nos
 * dois temas: e a cor da identidade (#1B5E20) e a unica superficie do produto
 * que nunca muda.
 *
 * O grafico e ORNAMENTO, e esta marcado como tal para o leitor de tela. Ele nao
 * tem eixo, numero nem legenda de proposito: um grafico com valores na tela de
 * login seria dado inventado — e o sistema inteiro foi construido para nunca
 * mostrar numero que nao veio do banco.
 */
export function BrandPanel() {
  return (
    <section className="relative hidden w-2/5 max-w-[520px] flex-col justify-between overflow-hidden bg-[#164E1A] bg-gradient-to-br from-[#1B5E20] via-[#164E1A] to-[#0C2E10] p-10 lg:flex">
      {/* Halos de luz: quebram o retangulo chapado sem virar textura. */}
      <div
        className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#66BB6A]/25 blur-[100px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-40 -right-20 h-96 w-96 rounded-full bg-[#A5D6A7]/15 blur-[110px]"
        aria-hidden="true"
      />

      <div className="relative flex items-center gap-3">
        <LogoMark className="h-10 w-10 bg-white/15 text-white" />
        <div className="leading-tight">
          <p className="text-lg font-semibold text-white">Muquiranas Bar</p>
          <p className="text-xs uppercase tracking-[0.2em] text-white/60">Ponto de venda</p>
        </div>
      </div>

      <div className="relative space-y-7">
        <div className="space-y-3">
          <h2 className="max-w-sm text-[2rem] font-semibold leading-[1.15] text-white">
            Controle o balcão.
            <br />
            Entenda os números.
          </h2>
          <p className="max-w-sm text-sm leading-relaxed text-white/70">
            Venda, comanda, caixa e estoque no mesmo lugar — e o relatório do mês pronto sem ninguém
            abrir planilha.
          </p>
        </div>

        <GrowthOrnament />

        <ul className="grid max-w-sm grid-cols-2 gap-x-4 gap-y-2.5">
          {MODULES.map(({ icon: Icon, label }) => (
            <li key={label} className="flex items-center gap-2 text-[13px] text-white/85">
              <Icon className="h-3.5 w-3.5 shrink-0 text-[#A5D6A7]" aria-hidden="true" />
              <span className="truncate">{label}</span>
            </li>
          ))}
        </ul>
      </div>

      <p className="relative text-xs text-white/50">© {new Date().getFullYear()} Muquiranas Bar</p>
    </section>
  );
}

/** Colunas ascendentes atras de um vidro fosco. Decorativo, sem escala. */
function GrowthOrnament() {
  return (
    <div
      className="flex h-24 max-w-sm items-end gap-1.5 rounded-lg border border-white/10 bg-white/[0.06] p-3 backdrop-blur-sm"
      aria-hidden="true"
    >
      {GROWTH.map((height, index) => (
        <div
          key={index}
          className="flex-1 rounded-[3px] bg-gradient-to-t from-[#66BB6A]/40 to-[#A5D6A7]"
          style={{ height: `${height}%` }}
        />
      ))}
    </div>
  );
}
