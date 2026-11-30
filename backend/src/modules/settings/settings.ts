import { Router } from "express";
import { z } from "zod";
import { Prisma, prisma } from "../../db/client.ts";
import { audit } from "../../lib/audit.ts";
import { notFound } from "../../lib/errors.ts";
import { revalidateSite } from "../../lib/revalidate.ts";
import { parse } from "../../lib/validate.ts";
import { requirePermission } from "../../middleware/auth.ts";

/**
 * Site settings, stored one JSON value per key. Each key has a strict schema
 * so the website can rely on the shape. Defaults are the details the church
 * confirmed in November 2026; the seed writes them to the database.
 */
const nullableText = (max: number) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? null : v), z.string().trim().max(max).nullable());
const httpsUrl = z.string().trim().url().max(500).refine((v) => /^https?:\/\//.test(v), "Use a full link starting with https://");
const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use 24-hour time, like 09:30.");

export const SETTINGS = {
  church: z.object({
    name: z.string().trim().min(2).max(160),
    shortName: z.string().trim().min(2).max(80),
    denomination: z.string().trim().min(2).max(120),
    tagline: z.string().trim().min(2).max(400),
    language: z.string().trim().min(2).max(60),
  }),
  address: z.object({
    street: z.string().trim().min(2).max(160),
    postalCode: z.string().trim().min(2).max(20),
    city: z.string().trim().min(2).max(80),
    country: z.string().trim().min(2).max(80),
    countryCode: z.string().trim().length(2).toUpperCase(),
    geo: z.object({ lat: z.coerce.number().min(-90).max(90), lng: z.coerce.number().min(-180).max(180) }).nullable(),
  }),
  contact: z.object({
    email: z.string().trim().toLowerCase().email("Enter a valid email address."),
    phone: nullableText(40),
    whatsapp: nullableText(40),
  }),
  services: z
    .array(z.object({ label: z.string().trim().min(2).max(120), day: z.string().trim().min(2).max(20), start: hhmm, end: hhmm }))
    .max(12),
  social: z.array(z.object({ label: z.string().trim().min(2).max(40), url: httpsUrl })).max(12),
  giving: z
    .object({
      accountHolder: z.string().trim().min(2).max(160),
      accountNumber: z.string().trim().min(8).max(40),
      bank: z.string().trim().min(2).max(80),
    })
    .nullable(),
} as const;

export type SettingKey = keyof typeof SETTINGS;
export type Settings = { [K in SettingKey]: z.output<(typeof SETTINGS)[K]> };

export const DEFAULT_SETTINGS: Settings = {
  church: {
    name: "Terézváros International SDA Church",
    shortName: "Terézváros International",
    denomination: "Seventh-day Adventist Church",
    tagline:
      "An English-speaking Seventh-day Adventist church in central Budapest, made up of students, families and professionals from many countries.",
    language: "English",
  },
  address: { street: "Székely Bertalan u. 13", postalCode: "1062", city: "Budapest", country: "Hungary", countryCode: "HU", geo: null },
  contact: { email: "terezvarosinternational@gmail.com", phone: null, whatsapp: null },
  services: [
    { label: "Morning programme and divine service", day: "Saturday", start: "09:00", end: "12:00" },
    { label: "Afternoon programme", day: "Saturday", start: "14:00", end: "16:30" },
  ],
  social: [
    { label: "Facebook", url: "https://www.facebook.com/profile.php?id=61556484651208" },
    { label: "Instagram", url: "https://www.instagram.com/international_sda_church/" },
  ],
  giving: {
    accountHolder: "Hetednapi Adventista Egyház Terézvárosi Gyülekezet",
    accountNumber: "10404072-50495750-53561009",
    bank: "K&H Bank",
  },
};

const isKey = (k: string): k is SettingKey => k in SETTINGS;

/** Stored values, validated; anything missing or invalid falls back to the default. */
export async function loadSettings(): Promise<Settings> {
  const rows = await prisma.siteSetting.findMany();
  const out = structuredClone(DEFAULT_SETTINGS) as Record<SettingKey, unknown>;
  for (const row of rows) {
    if (!isKey(row.key)) continue;
    const parsed = SETTINGS[row.key].safeParse(row.value);
    if (parsed.success) out[row.key] = parsed.data;
  }
  return out as Settings;
}

/** The shape the website's SiteSettings type expects. */
export function toPublicSite(s: Settings) {
  return {
    ...s.church,
    address: { street: s.address.street, postalCode: s.address.postalCode, city: s.address.city, country: s.address.country, countryCode: s.address.countryCode },
    geo: s.address.geo,
    email: s.contact.email,
    phone: s.contact.phone,
    whatsapp: s.contact.whatsapp,
    services: s.services,
    social: s.social,
    giving: s.giving,
  };
}

export const settingsRouter = Router();

settingsRouter.get("/", requirePermission("content:read"), async (_req, res) => {
  res.json({ settings: await loadSettings() });
});

settingsRouter.put("/:key", requirePermission("settings:write"), async (req, res) => {
  const key = req.params.key as string;
  if (!isKey(key)) throw notFound();
  const value = parse(SETTINGS[key], req.body?.value);
  const json = value === null ? Prisma.JsonNull : (value as Prisma.InputJsonValue);
  await prisma.$transaction(async (tx) => {
    await tx.siteSetting.upsert({
      where: { key },
      create: { key, value: json, updatedById: req.auth!.user.id },
      update: { value: json, updatedById: req.auth!.user.id },
    });
    await audit(tx, req.auth!.user.id, "settings.updated", "setting", key);
  });
  revalidateSite();
  res.json({ settings: await loadSettings() });
});
