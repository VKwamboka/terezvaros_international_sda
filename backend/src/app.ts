import express, { Router } from "express";
import { env } from "./config/env.ts";
import { prisma } from "./db/client.ts";
import { csrfProtection, loadAuth, requireAuth } from "./middleware/auth.ts";
import { requestContext } from "./middleware/context.ts";
import { errorHandler, notFoundHandler, securityHeaders } from "./middleware/errors.ts";
import { authRouter } from "./modules/auth/auth.routes.ts";
import { publicRouter } from "./modules/content/public.routes.ts";
import { contentAdminRouter } from "./modules/content/resources.ts";
import { formsRouter } from "./modules/forms/forms.routes.ts";
import { mediaRouter } from "./modules/media/media.routes.ts";
import { localRoot } from "./modules/media/storage.ts";
import { overviewRouter } from "./modules/overview/overview.routes.ts";
import { settingsRouter } from "./modules/settings/settings.ts";
import { submissionsRouter } from "./modules/submissions/submissions.routes.ts";
import { usersRouter } from "./modules/users/users.routes.ts";

/**
 * Route map (all JSON):
 *   GET  /health
 *   /api/v1/public/*        published content, no auth
 *   /api/v1/forms/*         public form submissions
 *   /api/v1/auth/*          sign-in, sessions, passwords, invitations
 *   /api/v1/admin/*         dashboard (session + CSRF + permissions)
 *   GET  /media/*           uploaded files (local storage driver only)
 *
 * New church-management modules (members, attendance, groups, finances,
 * volunteers, reports, notifications) mount their own routers under
 * /api/v1/admin/<module> with their own permissions.
 */
export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", env.TRUST_PROXY);

  app.get("/health", async (_req, res) => {
    await prisma.$queryRaw`select 1`;
    res.set("Cache-Control", "no-store").json({ ok: true });
  });

  if (env.MEDIA_DRIVER === "local") {
    app.use(
      "/media",
      express.static(localRoot(), {
        immutable: true,
        maxAge: "365d",
        index: false,
        dotfiles: "deny",
        setHeaders: (res) => res.set("X-Content-Type-Options", "nosniff"),
      }),
    );
  }

  const api = Router();
  api.use(securityHeaders);
  api.use(express.json({ limit: "200kb" }));
  api.use(requestContext);
  api.use(loadAuth);
  api.use(csrfProtection);

  api.use("/public", publicRouter);
  api.use("/forms", formsRouter);
  api.use("/auth", authRouter);

  const admin = Router();
  admin.use(requireAuth);
  admin.use(overviewRouter);
  admin.use("/content", contentAdminRouter());
  admin.use("/media", mediaRouter);
  admin.use("/settings", settingsRouter);
  admin.use("/users", usersRouter);
  admin.use("/submissions", submissionsRouter);
  api.use("/admin", admin);

  app.use("/api/v1", api);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
