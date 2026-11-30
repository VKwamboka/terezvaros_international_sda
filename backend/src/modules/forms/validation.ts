import { z } from "zod";

/** Server-side rules for every public form. Only these are trusted. */
const trimmed = (max: number) => z.string().trim().max(max, `Please keep this under ${max} characters.`);
const optional = (max: number) =>
  trimmed(max)
    .optional()
    .transform((v) => (v ? v : undefined));
const name = trimmed(120).min(2, "Please enter your name.");
const email = z.string().trim().toLowerCase().max(254).email("Please enter a valid email address, like name@example.com.");
/** HTML checkboxes send "on"; JSON clients may send true. */
const checked = (message: string) => z.unknown().refine((v) => v === "on" || v === true, { message });
const flag = z
  .union([z.string(), z.boolean()])
  .optional()
  .transform((v) => v === "on" || v === true);

export const joinSchema = z
  .object({
    full_name: name,
    email,
    phone: trimmed(32)
      .min(6, "Please enter a phone number, including the country code.")
      .regex(/^[+()\d\s-]+$/, "Use digits, spaces and + only, for example +36 30 123 4567."),
    status: z.enum(["student", "working"], { message: "Please choose whether you are studying or working." }),
    institution: optional(160),
    workplace: optional(160),
    country: optional(80),
    contact_method: z
      .enum(["email", "phone", "whatsapp", ""])
      .optional()
      .transform((v) => (v ? v : undefined)),
    ministry_interests: optional(400),
    source: optional(80),
    consent: checked("Please agree to the privacy terms so we can store your details."),
  })
  .superRefine((v, ctx) => {
    if (v.status === "student" && !v.institution) {
      ctx.addIssue({ code: "custom", path: ["institution"], message: "Please tell us your university or institution." });
    }
  });

export const contactSchema = z.object({
  name,
  email,
  subject: optional(200),
  message: trimmed(5000).min(3, "Please write a message."),
  consent: checked("Please agree so we can store your message and reply."),
});

export const prayerSchema = z.object({
  name: optional(120),
  contact: optional(160),
  request: trimmed(4000).min(3, "Please write your prayer request."),
  share: flag,
  consent: checked("Please agree so we can store your request."),
});

export const testimonySchema = z.object({
  name,
  email,
  display: z.enum(["full", "first", "anonymous"], { message: "Please choose how your name should appear." }),
  text: trimmed(6000).min(20, "Please write at least a few sentences."),
  consent: checked("Please agree so the church may publish your testimony."),
});

export const followUpSchema = z.object({
  name,
  contact: trimmed(160).min(3, "Please give an email address or phone number."),
  message: optional(2000),
  consent: checked("Please agree so someone from the church can contact you."),
});

export const newsletterSchema = z.object({ email });

export const tokenSchema = z.object({ token: z.string().trim().min(20, "This link is incomplete. Please use the link from your email.").max(100) });
