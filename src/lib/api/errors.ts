import type { DomainErrorBody, ErrorCode } from "@/types/api";

/**
 * Erro normalizado de qualquer chamada a API.
 * Todo componente pode confiar em `.message` estar em portugues e pronto para o toast.
 */
export class ApiError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly details: Record<string, unknown>;
  readonly requestId: string | null;

  constructor(params: {
    code: ErrorCode;
    message: string;
    status: number;
    details?: Record<string, unknown>;
    requestId?: string | null;
  }) {
    super(params.message);
    this.name = "ApiError";
    this.code = params.code;
    this.status = params.status;
    this.details = params.details ?? {};
    this.requestId = params.requestId ?? null;
  }

  /** true quando `details` mapeia campo -> mensagem (VALIDATION_ERROR). */
  get isValidation(): boolean {
    return this.code === "VALIDATION_ERROR";
  }

  /** Erros de validacao por campo, prontos para setError do React Hook Form. */
  fieldErrors(): Record<string, string> {
    if (!this.isValidation) return {};
    const result: Record<string, string> = {};
    for (const [field, message] of Object.entries(this.details)) {
      if (typeof message === "string") result[field] = message;
    }
    return result;
  }
}

const FALLBACK_MESSAGES: Partial<Record<number, string>> = {
  400: "Requisição inválida.",
  401: "Sessão expirada. Entre novamente.",
  403: "Você não tem permissão para essa ação.",
  404: "Recurso não encontrado.",
  409: "Conflito com um registro existente.",
  422: "Dados inválidos.",
  429: "Muitas tentativas. Aguarde um instante.",
  500: "Erro interno do servidor. Tente novamente.",
  502: "O servidor não respondeu. Verifique se o backend está no ar.",
  503: "Serviço indisponível no momento.",
};

function isDomainErrorBody(value: unknown): value is DomainErrorBody {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as { error?: { code?: unknown; message?: unknown } };
  return (
    typeof candidate.error === "object" &&
    candidate.error !== null &&
    typeof candidate.error.message === "string"
  );
}

/** Converte o corpo de erro da API (ou a ausencia dele) em um ApiError. */
export function toApiError(status: number, body: unknown, requestId?: string | null): ApiError {
  if (isDomainErrorBody(body)) {
    return new ApiError({
      code: body.error.code ?? "INTERNAL_ERROR",
      message: body.error.message,
      status,
      details: body.error.details,
      requestId: body.requestId ?? requestId ?? null,
    });
  }

  return new ApiError({
    code: status === 401 ? "UNAUTHORIZED" : "INTERNAL_ERROR",
    message: FALLBACK_MESSAGES[status] ?? `Erro inesperado (HTTP ${status}).`,
    status,
    requestId: requestId ?? null,
  });
}

export function networkError(cause?: unknown): ApiError {
  return new ApiError({
    code: "NETWORK_ERROR",
    message:
      "Não foi possível falar com o servidor. Verifique sua conexão e se o backend está rodando.",
    status: 0,
    details: cause instanceof Error ? { cause: cause.message } : {},
  });
}

/** Mensagem segura para o toast, venha de onde vier. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return "Algo deu errado. Tente novamente.";
}
