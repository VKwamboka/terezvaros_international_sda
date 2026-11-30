import { z } from "zod";

/**
 * All configuration comes from environment variables, validated once at
 * start-up. The process refuses to start with a missing or weak secret
 * rather than running insecurely. See .env.example for descriptions.
 */
const bool = (fallback: boolean) =>
  z
    .enum(["true", "false", "1", "0"])
    .optional()
    .transform((v) => (v === undefined ? fallback : v === "true" || v === "1"));

const optionalString = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : undefined));

const schema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().positive().default(4000),
    DATABASE_URL: z.string().url(),

    /** Public website origin(s), comma-separated. First one is canonical. */
    APP_ORIGIN: z.string().min(1),
    /** Hops of reverse proxies in front of the API (Render/Railway/Fly: 1). */
    TRUST_PROXY: z.coerce.number().int().min(0).default(1),

    SESSION_TTL_HOURS: z.coerce.number().positive().default(12),
    SESSION_IDLE_MINUTES: z.coerce.number().positive().default(120),
    COOKIE_SECURE: optionalString,

    /** Secret used to hash IP addresses (rate limits, sessions). 32+ chars. */
    HASH_SECRET: z.string().min(32, "HASH_SECRET must be at least 32 characters"),
    /** Shared secret between the website server and this API. 32+ chars. */
    INTERNAL_API_KEY: z.string().min(32, "INTERNAL_API_KEY must be at least 32 characters"),

    TURNSTILE_SECRET_KEY: optionalString,
    RESEND_API_KEY: optionalString,
    EMAIL_FROM: z.string().default("Terézváros International <onboarding@resend.dev>"),
    CHURCH_NOTIFY_EMAIL: z.string().email().default("terezvarosinternational@gmail.com"),

    MEDIA_DRIVER: z.enum(["local", "s3"]).default("local"),
    MEDIA_LOCAL_DIR: z.string().default("./uploads"),
    /** Where uploaded files are served from: "/media" (local) or a CDN/bucket URL. */
    MEDIA_PUBLIC_BASE_URL: z.string().default("/media"),
    MAX_UPLOAD_MB: z.coerce.number().positive().max(50).default(8),
    S3_ENDPOINT: optionalString,
    S3_REGION: z.string().default("auto"),
    S3_BUCKET: optionalString,
    S3_ACCESS_KEY_ID: optionalString,
    S3_SECRET_ACCESS_KEY: optionalString,

    /** Website endpoint that refreshes cached pages after content changes. */
    REVALIDATE_URL: optionalString,
  })
  .superRefine((v, ctx) => {
    if (v.MEDIA_DRIVER === "s3") {
      for (const key of ["S3_ENDPOINT", "S3_BUCKET", "S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY"] as const) {
        if (!v[key]) ctx.addIssue({ code: "custom", path: [key], message: `${key} is required when MEDIA_DRIVER=s3` });
      }
    }
    if (v.NODE_ENV === "production" && v.COOKIE_SECURE === "false") {
      ctx.addIssue({ code: "custom", path: ["COOKIE_SECURE"], message: "Cookies must be Secure in production" });
    }
  });

function load() {
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Invalid environment configuration:\n${lines}`);
  }
  const v = parsed.data;
  const origins = v.APP_ORIGIN.split(",").map((s) => s.trim().replace(/\/$/, "")).filter(Boolean);
  const cookieSecure = v.COOKIE_SECURE === undefined ? v.NODE_ENV === "production" : bool(false).parse(v.COOKIE_SECURE);
  return {
    ...v,
    isProduction: v.NODE_ENV === "production",
    allowedOrigins: origins,
    siteUrl: origins[0]!,
    cookieSecure,
    /** __Host- cookies can't be overwritten by subdomains; they require Secure. */
    sessionCookieName: cookieSecure ? "__Host-tz_session" : "tz_session",
    isEmailConfigured: Boolean(v.RESEND_API_KEY),
    isTurnstileConfigured: Boolean(v.TURNSTILE_SECRET_KEY),
  };
}

export const env = load();
export type Env = typeof env;
