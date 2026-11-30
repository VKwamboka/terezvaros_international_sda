import "server-only";
import { cookies, headers } from "next/headers";
import { apiConfig, isApiConfigured } from "./config";
import { ApiError, type ApiErrorBody } from "./errors";

/**
 * The single way server code talks to the church API.
 *  - publicGet: published content, cacheable, no user context.
 *  - asWebsite: form submissions on behalf of a visitor (internal key + visitor IP).
 *  - asUser: dashboard reads, forwarding the signed-in user's session cookie.
 */
async function call<T>(path: string, init: RequestInit & { timeoutMs?: number } = {}): Promise<T> {
  if (!isApiConfigured) throw new ApiError(503, "not_configured", "The church API isn't connected (API_URL is not set).");
  const { timeoutMs = 8_000, ...rest } = init;
  let res: Response;
  try {
    res = await fetch(`${apiConfig.url}/api/v1${path}`, { ...rest, signal: AbortSignal.timeout(timeoutMs) });
  } catch (error) {
    throw new ApiError(503, "unreachable", `The church API could not be reached: ${error instanceof Error ? error.message : error}`);
  }
  const body = (await res.json().catch(() => null)) as (T & ApiErrorBody) | null;
  if (!res.ok) {
    throw new ApiError(res.status, body?.error?.code ?? "error", body?.error?.message ?? `API error ${res.status}`, body?.error?.fields);
  }
  return body as T;
}

export function publicGet<T>(path: string) {
  return call<T>(`/public${path}`, { headers: { Accept: "application/json" } });
}

/** The visitor's IP, as seen by this server (first hop of X-Forwarded-For). */
async function visitorIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

export async function asWebsite<T>(method: "POST", path: string, body: unknown) {
  return call<T>(path, {
    method,
    headers: {
      "Content-Type": "application/json",
      "X-Internal-Key": apiConfig.internalKey,
      "X-Client-IP": await visitorIp(),
    },
    body: JSON.stringify(body),
  });
}

export async function asUser<T>(path: string) {
  const cookieHeader = (await cookies()).toString();
  return call<T>(path, { headers: { Accept: "application/json", Cookie: cookieHeader }, cache: "no-store" });
}
