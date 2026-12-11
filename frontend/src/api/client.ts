import type {
  MonthlySummary,
  Page,
  Transaction,
  TransactionFilters,
  TransactionInput,
  User,
} from "./types";

const BASE_URL = "/api";
const TOKEN_KEY = "fintrack.token";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

/** Chamado quando a API responde 401 (token expirado/inválido). */
let onUnauthorized: () => void = () => {};
export function setUnauthorizedHandler(handler: () => void) {
  onUnauthorized = handler;
}

function errorMessage(body: unknown, fallback: string): string {
  const detail = (body as { detail?: unknown } | null)?.detail;
  if (typeof detail === "string") return detail;
  // Erros de validação do FastAPI chegam como lista: [{ loc, msg, ... }]
  if (Array.isArray(detail) && detail.length > 0) {
    return detail.map((d: { msg?: string }) => d.msg ?? "Dado inválido").join("; ");
  }
  return fallback;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const token = tokenStorage.get();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (init.body && typeof init.body === "string") headers.set("Content-Type", "application/json");

  const response = await fetch(`${BASE_URL}${path}`, { ...init, headers });

  if (response.status === 204) return undefined as T;
  const body = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401 && token) onUnauthorized();
    throw new ApiError(response.status, errorMessage(body, `Erro ${response.status}`));
  }
  return body as T;
}

function toQuery(params: Record<string, string | number | undefined>): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") query.set(key, String(value));
  }
  const qs = query.toString();
  return qs ? `?${qs}` : "";
}

export const api = {
  register: (email: string, password: string) =>
    request<User>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  login: (email: string, password: string) =>
    request<{ access_token: string }>("/auth/login", {
      method: "POST",
      // O endpoint segue o padrão OAuth2 (form-urlencoded, campo "username").
      body: new URLSearchParams({ username: email, password }),
    }),

  me: () => request<User>("/auth/me"),

  listTransactions: (filters: TransactionFilters = {}) =>
    request<Page<Transaction>>(`/transactions${toQuery({ ...filters })}`),

  createTransaction: (data: TransactionInput) =>
    request<Transaction>("/transactions", { method: "POST", body: JSON.stringify(data) }),

  updateTransaction: (id: number, data: Partial<TransactionInput>) =>
    request<Transaction>(`/transactions/${id}`, { method: "PATCH", body: JSON.stringify(data) }),

  deleteTransaction: (id: number) =>
    request<void>(`/transactions/${id}`, { method: "DELETE" }),

  monthlySummary: (year: number, month: number) =>
    request<MonthlySummary>(`/reports/monthly${toQuery({ year, month })}`),
};
