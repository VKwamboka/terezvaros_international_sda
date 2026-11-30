import { createApp } from "./app.ts";
import { env } from "./config/env.ts";
import { prisma } from "./db/client.ts";
import { deleteExpiredSessions } from "./modules/auth/sessions.ts";

const app = createApp();
const server = app.listen(env.PORT, () => {
  console.info(`Church API listening on port ${env.PORT} (${env.NODE_ENV})`);
});

// Light housekeeping; the full retention job runs separately (npm run retention).
const sweep = setInterval(() => deleteExpiredSessions().catch((e) => console.error("Session sweep failed", e)), 3_600_000);
sweep.unref();

function shutdown(signal: string) {
  console.info(`${signal} received, shutting down`);
  server.close(() => {
    prisma.$disconnect().finally(() => process.exit(0));
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
