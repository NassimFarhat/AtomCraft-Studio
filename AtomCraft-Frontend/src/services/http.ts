import type { ApiErrorBody } from "@/types";

/**
 * The API base URL is configurable for local development and external API hosts.
 * Production Services deployments use the same origin, so browser requests are
 * routed to Nest by the root vercel.json without a second public domain.
 */
const configuredApiUrl = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "");
export const API_URL: string = configuredApiUrl ?? (import.meta.env.DEV ? "http://localhost:3000" : "");

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: unknown;
  readonly retryAfter: number | undefined;

  constructor(status: number, body: Partial<ApiErrorBody>, retryAfter?: number) {
    super(body.message ?? `Request failed with status ${status}`);
    this.name = "ApiError";
    this.status = status;
    this.code = body.code ?? "UNKNOWN";
    this.details = body.details;
    this.retryAfter = retryAfter;
  }
}

export interface HttpBindings {
  getToken: () => string | undefined;
  /** Called after a successful silent refresh. */
  onToken: (token: string) => void;
  /** Called when the session cannot be recovered. */
  onAuthFailure: () => void;
}

let bindings: HttpBindings = { getToken: () => undefined, onToken: () => undefined, onAuthFailure: () => undefined };

/** Wires the client to the store without importing it (avoids a circular dependency). */
export const bindHttp = (next: HttpBindings): void => {
  bindings = next;
};

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
  /** Skip the Authorization header and the 401 refresh flow. */
  anonymous?: boolean;
}

let refreshing: Promise<string | undefined> | undefined;

async function refreshToken(): Promise<string | undefined> {
  refreshing ??= fetch(`${API_URL}/auth/refresh`, { method: "POST", credentials: "include" })
    .then(async (response) => {
      if (!response.ok) return undefined;
      const data = (await response.json()) as { accessToken: string };
      bindings.onToken(data.accessToken);
      return data.accessToken;
    })
    .catch(() => undefined)
    .finally(() => {
      refreshing = undefined;
    });
  return refreshing;
}

async function send(path: string, options: RequestOptions, token: string | undefined): Promise<Response> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (token && !options.anonymous) headers.Authorization = `Bearer ${token}`;
  return fetch(`${API_URL}${path}`, {
    method: options.method ?? "GET",
    headers,
    credentials: "include",
    signal: options.signal ?? null,
    body: options.body === undefined ? null : JSON.stringify(options.body),
  });
}

export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  let response: Response;
  try {
    response = await send(path, options, bindings.getToken());
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError(0, {
      code: "NETWORK",
      message: "The server is unreachable. Check your connection and try again.",
    });
  }
  if (response.status === 401 && !options.anonymous && !path.startsWith("/auth/")) {
    const token = await refreshToken();
    if (token) response = await send(path, options, token);
    else bindings.onAuthFailure();
  }
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  const parsed: unknown = text ? safeJson(text) : undefined;
  if (!response.ok) {
    const retry = Number(response.headers.get("Retry-After"));
    throw new ApiError(
      response.status,
      (parsed ?? {}) as Partial<ApiErrorBody>,
      Number.isFinite(retry) && retry > 0 ? retry : undefined,
    );
  }
  return parsed as T;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
