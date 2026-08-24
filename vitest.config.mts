import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

export default defineConfig({
  plugins: [react()],
  test: {
    // O ambiente padrao e "node" de proposito: a maioria dos testes e de logica
    // pura (calculo de dinheiro, mascaras, store, normalizacao de erro) e nao
    // toca no DOM. Subir jsdom para todos custava ~20s por worker neste caminho
    // (OneDrive + acento em "Area de Trabalho") e os workers estouravam timeout.
    // Testes de componente declaram o ambiente no proprio arquivo:
    //   /** @vitest-environment jsdom */
    environment: "node",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
    pool: "threads",
    // Arquivos em serie: o gargalo aqui e I/O de disco, nao CPU, e paralelizar
    // fazia os workers competirem ate o timeout de inicializacao.
    fileParallelism: false,
    // Sem isolamento por arquivo o worker e reaproveitado, e o setupFile roda
    // uma vez em vez de uma por arquivo. Neste caminho (OneDrive) o setup
    // custava ~7s por arquivo e o setimo estourava o timeout de inicializacao.
    // Os testes daqui nao dependem de isolamento: cada suite reseta o proprio
    // store no beforeEach.
    isolate: false,
    testTimeout: 20_000,
    hookTimeout: 30_000,
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
});
