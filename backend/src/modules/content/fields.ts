import { z } from "zod";
import { fromBudapestLocal, parseDateOnly, toBudapestLocal, dateOnly } from "../../lib/dates.ts";

/** Reusable field validators for admin forms. Empty strings mean "not set". */
const blankToNull = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);

export const text = (max: number, label = "This field") =>
  z.string().trim().min(1, `${label} is required.`).max(max, `Please keep this under ${max} characters.`);

export const optionalText = (max: number) =>
  z.preprocess(blankToNull, z.string().trim().max(max, `Please keep this under ${max} characters.`).nullable().optional()).transform(
    (v) => v ?? null,
  );

export const url = z.preprocess(
  blankToNull,
  z
    .string()
    .trim()
    .max(500)
    .url("Enter a full link starting with https://")
    .refine((v) => /^https?:\/\//i.test(v), "Enter a full link starting with https://")
    .nullable()
    .optional(),
).transform((v) => v ?? null);

export const mediaId = z.preprocess(blankToNull, z.string().uuid("Choose an image from the media library.").nullable().optional()).transform(
  (v) => v ?? null,
);

export const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use 24-hour time, like 09:30.");
export const optionalTime = z.preprocess(blankToNull, time.nullable().optional()).transform((v) => v ?? null);

export const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date like 2026-12-05.")
  .refine((v) => !Number.isNaN(Date.parse(v)), "That date doesn't exist.");

/** A Budapest local date-time from an <input type="datetime-local">, stored as an instant. */
export const localDateTime = z.preprocess(
  (v) => (typeof v === "string" ? blankToNull(v.slice(0, 16)) : v),
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Use a date and time, like 2026-12-05T19:00.")
    .transform((v) => fromBudapestLocal(v))
    .nullable()
    .optional(),
).transform((v) => v ?? null);

/** Paragraphs: either a list, or one text with blank lines between paragraphs. */
export const paragraphs = (maxEach: number) =>
  z
    .union([z.array(z.string()), z.string()])
    .transform((v) => (Array.isArray(v) ? v : v.split(/\n\s*\n/)).map((p) => p.trim()).filter(Boolean))
    .pipe(z.array(z.string().max(maxEach, `Please keep each paragraph under ${maxEach} characters.`)).max(60));

export const lines = (maxEach: number) =>
  z
    .union([z.array(z.string()), z.string()])
    .transform((v) => (Array.isArray(v) ? v : v.split("\n")).map((p) => p.trim()).filter(Boolean))
    .pipe(z.array(z.string().max(maxEach, `Please keep each line under ${maxEach} characters.`)).max(40));

export const status = z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT");

export const position = z.coerce.number().int().min(0).max(1000).default(0);

export const slugField = z.preprocess(
  blankToNull,
  z
    .string()
    .trim()
    .toLowerCase()
    .max(120)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lower-case letters, numbers and hyphens only.")
    .nullable()
    .optional(),
).transform((v) => v ?? null);

export function slugify(input: string) {
  return (
    input
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 100) || "item"
  );
}

/** Schedule fields shared by publishable content. */
export const schedule = {
  status,
  publishAt: localDateTime,
  unpublishAt: localDateTime,
};

export const checkSchedule = (v: { publishAt: Date | null; unpublishAt: Date | null }, ctx: z.RefinementCtx) => {
  if (v.publishAt && v.unpublishAt && v.unpublishAt <= v.publishAt) {
    ctx.addIssue({ code: "custom", path: ["unpublishAt"], message: "The end of publishing must be after the start." });
  }
};

// Output helpers for admin forms
export const localOrNull = (d: Date | null | undefined) => (d ? toBudapestLocal(d) : null);
export const dateOrNull = (d: Date | null | undefined) => (d ? dateOnly(d) : null);
export { parseDateOnly, dateOnly };
