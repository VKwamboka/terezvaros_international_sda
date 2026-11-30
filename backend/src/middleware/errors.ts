import type { ErrorRequestHandler, RequestHandler } from "express";
import { HttpError } from "../lib/errors.ts";

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({ error: { code: "not_found", message: "Not found." } });
};

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  if (err instanceof HttpError) {
    if (err.headers) res.set(err.headers);
    res.status(err.status).json({ error: { code: err.code, message: err.message, ...(err.fields ? { fields: err.fields } : {}) } });
    return;
  }
  // Body parser / multer errors
  const status = typeof err?.status === "number" ? err.status : typeof err?.statusCode === "number" ? err.statusCode : 500;
  if (err?.code === "LIMIT_FILE_SIZE") {
    res.status(413).json({ error: { code: "too_large", message: "That file is too large." } });
    return;
  }
  if (err?.type === "entity.too.large") {
    res.status(413).json({ error: { code: "too_large", message: "The request is too large." } });
    return;
  }
  if (status >= 400 && status < 500) {
    res.status(status).json({ error: { code: "invalid_request", message: "The request could not be read." } });
    return;
  }
  // Prisma unique / foreign-key errors that slipped through
  if (err?.code === "P2002") {
    res.status(409).json({ error: { code: "conflict", message: "Something with that value already exists." } });
    return;
  }
  if (err?.code === "P2025") {
    res.status(404).json({ error: { code: "not_found", message: "Not found." } });
    return;
  }
  console.error(`[${req.method} ${req.originalUrl}]`, err);
  res.status(500).json({ error: { code: "server_error", message: "Something went wrong on our side. Please try again." } });
};

/** JSON-only API: lock down what browsers may do with responses. */
export const securityHeaders: RequestHandler = (_req, res, next) => {
  res.set({
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Cross-Origin-Resource-Policy": "same-site",
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
    "Cache-Control": "no-store",
  });
  next();
};
