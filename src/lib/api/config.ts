import "server-only";

/**
 * Where the church API lives. Server-side only: the browser always talks to
 * the API through this site's own /api/v1 path (see next.config.ts), so the
 * API address and the internal key never reach the browser.
 */
export const apiConfig = {
  url: (process.env.API_URL ?? "").replace(/\/$/, ""),
  internalKey: process.env.INTERNAL_API_KEY ?? "",
};

export const isApiConfigured = Boolean(apiConfig.url);
