"use client";

import * as React from "react";
import { AlertOctagon, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  children: React.ReactNode;
  /** Nome da secao, usado na mensagem: "Não foi possível carregar o dashboard". */
  section?: string;
  fallback?: React.ReactNode;
}

interface State {
  error: Error | null;
}

/**
 * Isola falhas de render por secao para nao derrubar a tela inteira.
 * Precisa ser class component — React nao expoe getDerivedStateFromError em hooks.
 */
export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("[ErrorBoundary]", this.props.section ?? "app", error, info.componentStack);
  }

  private reset = () => this.setState({ error: null });

  render() {
    if (!this.state.error) return this.props.children;
    if (this.props.fallback) return this.props.fallback;

    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-danger/20 bg-danger-subtle/40 px-6 py-10 text-center">
        <AlertOctagon className="h-6 w-6 text-danger" />
        <div className="space-y-1">
          <p className="text-sm font-medium text-text-primary">
            Não foi possível exibir {this.props.section ?? "esta seção"}
          </p>
          <p className="text-xs text-text-secondary">{this.state.error.message}</p>
        </div>
        <Button variant="secondary" size="sm" onClick={this.reset}>
          <RotateCcw />
          Tentar novamente
        </Button>
      </div>
    );
  }
}
