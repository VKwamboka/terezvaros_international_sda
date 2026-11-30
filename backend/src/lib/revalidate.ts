import { env } from "../config/env.ts";

/**
 * Tells the website to refresh its cached pages after content changes.
 * Fire-and-forget: the website also refreshes on its own every few minutes.
 */
export function revalidateSite(tags: string[] = ["content"]) {
  if (!env.REVALIDATE_URL) return;
  fetch(env.REVALIDATE_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Internal-Key": env.INTERNAL_API_KEY },
    body: JSON.stringify({ tags }),
    signal: AbortSignal.timeout(5_000),
  }).catch((error) => console.warn("Site revalidation failed:", error instanceof Error ? error.message : error));
}
