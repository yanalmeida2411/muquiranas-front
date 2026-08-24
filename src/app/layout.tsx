import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { Providers } from "@/components/providers";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Muquiranas Bar — PDV",
    template: "%s · Muquiranas Bar",
  },
  description: "Sistema de ponto de venda e gestão comercial do Muquiranas Bar.",
};

export const viewport: Viewport = {
  // O valor inicial e o do tema claro; `applyTheme` reescreve esta meta quando
  // o tema salvo e escuro. Ver store/uiStore.ts.
  themeColor: "#E8F5E9",
  width: "device-width",
  initialScale: 1,
};

/**
 * Tema aplicado ANTES do primeiro pixel.
 *
 * Sem este script o React so descobre o tema salvo depois de hidratar, e quem
 * escolheu escuro leva uma piscada branca de tela cheia a cada navegacao —
 * num bar com luz baixa isso e desconforto real, nao detalhe de acabamento.
 *
 * Le a mesma chave do `persist` do Zustand (`muquiranas.ui`) para nao existir
 * uma segunda fonte de verdade que possa divergir. Envelopado em try/catch
 * porque `localStorage` lanca em janela anonima com cookies bloqueados, e um
 * tema errado e infinitamente melhor do que uma tela em branco.
 */
const themeScript = `
(function () {
  try {
    var raw = localStorage.getItem("muquiranas.ui");
    if (!raw) return;
    var theme = JSON.parse(raw).state.theme;
    if (theme !== "dark") return;
    document.documentElement.classList.add("dark");
    document.documentElement.style.colorScheme = "dark";
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="pt-BR"
      className={`${inter.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen bg-background">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
