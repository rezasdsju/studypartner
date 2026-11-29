import type { PaginationMeta } from "@/types";

const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000").replace(/\/$/, "");

export class ApiRequestError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(message: string, status: number, code = "REQUEST_FAILED", details?: unknown) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

interface Envelope<T> {
  success: boolean;
  data?: T;
  meta?: PaginationMeta;
  error?: { code?: string; message?: string; details?: unknown };
}

async function request<T>(path: string, init: RequestInit = {}): Promise<Envelope<T>> {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers,
      credentials: "include",
      cache: "no-store",
    });
  } catch {
    throw new ApiRequestError(
      "Could not reach the StudyPartner API. Make sure the server is running.",
      0,
      "NETWORK_ERROR",
    );
  }

  const payload = (await response.json().catch(() => null)) as Envelope<T> | null;

  if (!response.ok || !payload?.success) {
    throw new ApiRequestError(
      payload?.error?.message ?? "Something went wrong. Please try again.",
      response.status,
      payload?.error?.code ?? "REQUEST_FAILED",
      payload?.error?.details,
    );
  }

  return payload;
}

export async function apiGet<T>(path: string): Promise<T> {
  const payload = await request<T>(path);
  return payload.data as T;
}

export async function apiSend<T>(
  path: string,
  method: "POST" | "PATCH" | "PUT" | "DELETE",
  body?: unknown,
): Promise<T> {
  const payload = await request<T>(path, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return payload.data as T;
}

export interface ListResult<T> {
  items: T[];
  meta: PaginationMeta;
}

export async function apiList<T>(path: string): Promise<ListResult<T>> {
  const payload = await request<T[]>(path);
  return {
    items: payload.data ?? [],
    meta: payload.meta ?? { page: 1, limit: 12, total: 0, totalPages: 1 },
  };
}

export function buildQuery(
  params: Record<string, string | number | boolean | null | undefined>,
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "" || value === false) continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}

export async function apiUpload(file: File): Promise<{ url: string; provider: string }> {
  const form = new FormData();
  form.append("file", file);
  const payload = await request<{ url: string; provider: string }>("/api/uploads", {
    method: "POST",
    body: form,
  });
  return payload.data as { url: string; provider: string };
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiRequestError) return error.message;
  if (error instanceof Error) return error.message;
  return "Something went wrong. Please try again.";
}
