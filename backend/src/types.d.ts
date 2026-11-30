import type { AuthContext } from "./modules/auth/sessions.ts";

declare global {
  namespace Express {
    interface Request {
      /** Real client IP (from the proxy chain, or from the website server). */
      clientIp: string;
      /** Set when a valid session cookie was sent. */
      auth?: AuthContext;
      /** True when the website server called with the internal API key. */
      isInternal: boolean;
    }
  }
}

export {};
