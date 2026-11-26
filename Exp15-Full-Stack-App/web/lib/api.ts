export type UserRole = "user" | "admin";

export interface User {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface ApiErrorShape {
  error?: string;
  fields?: Record<string, string>;
  details?: Record<string, string>;
}

export class ApiError extends Error {
  status: number;
  fields?: Record<string, string>;

  constructor(message: string, status: number, fields?: Record<string, string>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fields = fields;
  }
}

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE || "http://localhost:4000/api")
  .replace(/\/+$/, "");
const SESSION_TOKEN_KEY = "aster.session.token";

export function getSessionToken(): string | null {
  return typeof window === "undefined" ? null : window.localStorage.getItem(SESSION_TOKEN_KEY);
}

export function saveSession(token: string): void {
  window.localStorage.setItem(SESSION_TOKEN_KEY, token);
}

export function clearSession(): void {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(SESSION_TOKEN_KEY);
    window.dispatchEvent(new Event("aster:session-cleared"));
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const token = getSessionToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path.startsWith("/") ? path : `/${path}`}`, {
      ...options,
      headers
    });
  } catch {
    throw new ApiError("The API is unavailable. Check your connection and try again.", 0);
  }

  if (response.status === 401) clearSession();
  if (response.status === 204) return undefined as T;

  let payload: ApiErrorShape & T;
  try {
    payload = await response.json() as ApiErrorShape & T;
  } catch {
    if (!response.ok) {
      throw new ApiError("The server returned an unreadable response.", response.status);
    }
    throw new ApiError("The server returned an unreadable response.", response.status);
  }
  if (!response.ok) {
    throw new ApiError(
      payload.error || "The request could not be completed.",
      response.status,
      payload.fields || payload.details
    );
  }
  return payload;
}

export const api = {
  get: <T>(path: string, options?: RequestInit) => request<T>(path, options),
  post: <T>(path: string, body: unknown, options?: RequestInit) =>
    request<T>(path, { ...options, method: "POST", body: JSON.stringify(body) }),
  patch: <T>(path: string, body: unknown, options?: RequestInit) =>
    request<T>(path, { ...options, method: "PATCH", body: JSON.stringify(body) }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" })
};

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}
