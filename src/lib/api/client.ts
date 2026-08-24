import type { APIResponse, PaginatedResponse, QueryParams } from "@/types/api";
import { ApiError, networkError, toApiError } from "./errors";
import { notifyUnauthorized, tokenStorage } from "./token";
import { filenameFromContentDisposition } from "@/lib/utils/download";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080/api/v1";

type HttpMethod = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

interface RequestOptions {
  params?: QueryParams;
  body?: unknown;
  signal?: AbortSignal;
  /** Rotas publicas (login/refresh) nao devem mandar Authorization. */
  skipAuth?: boolean;
}

/** Monta a query string ignorando null, undefined e string vazia. */
function buildQuery(params?: QueryParams): string {
  if (!params) return "";
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === null || value === undefined || value === "") continue;
    search.append(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}

function buildHeaders(options: RequestOptions, hasBody: boolean): Headers {
  const headers = new Headers({ Accept: "application/json" });
  if (hasBody) headers.set("Content-Type", "application/json");

  if (!options.skipAuth) {
    const token = tokenStorage.getAccess();
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }
  return headers;
}

async function parseJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

/**
 * Executa a chamada e ja desembrulha o envelope { success, data, meta }.
 * Em 401 limpa o token e avisa o app, que redireciona para /login.
 */
async function request<T>(
  method: HttpMethod,
  path: string,
  options: RequestOptions = {},
): Promise<APIResponse<T>> {
  const hasBody = options.body !== undefined;
  const url = `${API_URL}${path}${buildQuery(options.params)}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: buildHeaders(options, hasBody),
      body: hasBody ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
      cache: "no-store",
    });
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === "AbortError") throw cause;
    throw networkError(cause);
  }

  const requestId = response.headers.get("X-Request-Id");

  if (response.status === 401 && !options.skipAuth) {
    tokenStorage.clear();
    notifyUnauthorized();
  }

  const payload = await parseJson(response);

  if (!response.ok) {
    throw toApiError(response.status, payload, requestId);
  }

  // 204 e afins: nao ha envelope para desembrulhar.
  if (payload === null) {
    return { success: true, data: null as T };
  }

  return payload as APIResponse<T>;
}

/**
 * Converte um objeto de filtros tipado em QueryParams.
 * Interfaces do TS nao sao atribuiveis a Record<string, ...> sem isso —
 * este e o unico ponto do codebase que precisa do cast.
 */
export function toQuery(params?: object): QueryParams | undefined {
  return params as QueryParams | undefined;
}

export const api = {
  async get<T>(path: string, params?: QueryParams, signal?: AbortSignal): Promise<T> {
    const result = await request<T>("GET", path, { params, signal });
    return result.data;
  },

  /** GET de listagem paginada — devolve data e meta juntos. */
  async getPaginated<T>(
    path: string,
    params?: QueryParams,
    signal?: AbortSignal,
  ): Promise<PaginatedResponse<T>> {
    const result = await request<T[]>("GET", path, { params, signal });
    return {
      data: result.data ?? [],
      meta: result.meta ?? {
        page: 1,
        limit: result.data?.length ?? 0,
        total: result.data?.length ?? 0,
        totalPages: 1,
      },
    };
  },

  async post<T>(path: string, body?: unknown, params?: QueryParams): Promise<T> {
    const result = await request<T>("POST", path, { body: body ?? {}, params });
    return result.data;
  },

  async patch<T>(path: string, body?: unknown): Promise<T> {
    const result = await request<T>("PATCH", path, { body: body ?? {} });
    return result.data;
  },

  async put<T>(path: string, body?: unknown): Promise<T> {
    const result = await request<T>("PUT", path, { body: body ?? {} });
    return result.data;
  },

  async delete<T = null>(path: string): Promise<T> {
    const result = await request<T>("DELETE", path);
    return result.data;
  },

  /** Rotas publicas — sem Authorization. */
  async postPublic<T>(path: string, body: unknown): Promise<T> {
    const result = await request<T>("POST", path, { body, skipAuth: true });
    return result.data;
  },

  /**
   * Baixa um arquivo binario (relatorios PDF).
   * Se o backend responder JSON, e porque deu erro — converte em ApiError.
   */
  async download(
    path: string,
    params?: QueryParams,
    fallbackFilename = "relatorio.pdf",
  ): Promise<{ blob: Blob; filename: string }> {
    const url = `${API_URL}${path}${buildQuery(params)}`;
    const headers = new Headers({ Accept: "application/pdf" });
    const token = tokenStorage.getAccess();
    if (token) headers.set("Authorization", `Bearer ${token}`);

    let response: Response;
    try {
      response = await fetch(url, { method: "GET", headers, cache: "no-store" });
    } catch (cause) {
      throw networkError(cause);
    }

    if (response.status === 401) {
      tokenStorage.clear();
      notifyUnauthorized();
    }

    if (!response.ok) {
      const payload = await parseJson(response);
      throw toApiError(response.status, payload, response.headers.get("X-Request-Id"));
    }

    const contentType = response.headers.get("Content-Type") ?? "";
    if (contentType.includes("application/json")) {
      const payload = await parseJson(response);
      throw toApiError(response.status, payload);
    }

    const blob = await response.blob();
    const filename =
      filenameFromContentDisposition(response.headers.get("Content-Disposition")) ??
      fallbackFilename;

    return { blob, filename };
  },
};

export { ApiError };
export { API_URL };
