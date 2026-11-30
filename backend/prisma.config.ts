import { defineConfig } from "prisma/config";

// DATABASE_URL is read from the environment (see .env.example). The fallback
// only lets `prisma generate` run during install, before a database exists.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "node scripts/seed.ts" },
  datasource: { url: process.env.DATABASE_URL ?? "postgresql://localhost:5432/placeholder" },
});
