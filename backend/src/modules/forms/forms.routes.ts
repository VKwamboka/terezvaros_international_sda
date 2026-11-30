import { Router, type Request, type RequestHandler } from "express";
import { env } from "../../config/env.ts";
import { prisma, type Tx } from "../../db/client.ts";
import { hashIp, newToken, sha256 } from "../../lib/crypto.ts";
import { emails, sendEmail } from "../../lib/email.ts";
import { HttpError } from "../../lib/errors.ts";
import { assertWithinLimit } from "../../lib/rate-limit.ts";
import { verifyTurnstile } from "../../lib/turnstile.ts";
import { parse } from "../../lib/validate.ts";
import { consentText, PRIVACY_POLICY_VERSION, type ConsentPurpose } from "./consent.ts";
import { contactSchema, followUpSchema, joinSchema, newsletterSchema, prayerSchema, testimonySchema, tokenSchema } from "./validation.ts";

/**
 * Public form submissions. Each handler:
 *   1. drops obvious bots silently (hidden honeypot field "website"),
 *   2. validates every field,
 *   3. verifies Cloudflare Turnstile (when configured),
 *   4. applies a per-IP rate limit (IPs are hashed, never stored),
 *   5. stores the submission with the exact consent wording, in one transaction,
 *   6. sends emails (an email failure never loses the submission).
 * Responses never reveal whether an email address is already known.
 */
export const formsRouter = Router();

const LIMITS = {
  join: [5, 600],
  contact: [5, 600],
  prayer: [5, 600],
  testimony: [3, 600],
  followup: [5, 600],
  newsletter: [5, 600],
  newsletter_link: [20, 600],
} as const;

type FormName = keyof typeof LIMITS;

const ok = (message: string) => ({ ok: true, message });

/** Bots fill every field; people never see this one. Pretend success so bots learn nothing. */
const honeypot: RequestHandler = (req, res, next) => {
  if (typeof req.body?.website === "string" && req.body.website.length > 0) {
    res.json(ok("Thank you."));
    return;
  }
  next();
};

async function guard(req: Request, form: FormName, { checkHuman = true } = {}) {
  if (checkHuman) {
    const token = req.body?.turnstileToken ?? req.body?.["cf-turnstile-response"];
    if (!(await verifyTurnstile(typeof token === "string" ? token : undefined, req.clientIp))) {
      throw new HttpError(400, "not_human", "We couldn't confirm you're not a robot. Please wait for the check to finish, then send again.");
    }
  }
  const [max, windowSeconds] = LIMITS[form];
  await assertWithinLimit(
    `form:${form}:${hashIp(req.clientIp)}`,
    max,
    windowSeconds,
    "You've sent this form several times in a short while. Please wait 10 minutes and try again.",
  );
}

const recordConsent = (tx: Pick<Tx, "consent">, purpose: ConsentPurpose, email?: string | null) =>
  tx.consent.create({
    data: { purpose, subjectEmail: email ?? null, policyVersion: PRIVACY_POLICY_VERSION, wording: consentText[purpose] },
  });

const looksLikeEmail = (s?: string) => (s && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? s.toLowerCase() : null);
const notify = (kind: string, summary: string) => sendEmail({ to: env.CHURCH_NOTIFY_EMAIL, ...emails.churchNotice(kind, summary) });

formsRouter.use(honeypot);

// ---------------------------------------------------------------------------
formsRouter.post("/join", async (req, res) => {
  const v = parse(joinSchema, req.body);
  await guard(req, "join");
  const message = "Thank you for joining our community. We've sent a welcome email, and someone from the church may get in touch.";

  const alreadyRegistered = async () => {
    // Same answer on the page; the explanation goes only to the address's owner.
    await sendEmail({ to: v.email, ...emails.alreadyRegistered(), replyTo: env.CHURCH_NOTIFY_EMAIL });
    res.json(ok(message));
  };
  if (await prisma.communityRegistration.findUnique({ where: { email: v.email }, select: { id: true } })) {
    await alreadyRegistered();
    return;
  }
  try {
    await prisma.$transaction(async (tx) => {
    const consent = await recordConsent(tx, "COMMUNITY_REGISTRATION", v.email);
    await tx.communityRegistration.create({
      data: {
        fullName: v.full_name,
        email: v.email,
        phone: v.phone,
        memberStatus: v.status === "student" ? "STUDENT" : "WORKING",
        institution: v.status === "student" ? v.institution : null,
        workplace: v.status === "working" ? v.workplace : null,
        country: v.country,
        contactMethod: v.contact_method ? (v.contact_method.toUpperCase() as "EMAIL" | "PHONE" | "WHATSAPP") : null,
        ministryInterests: v.ministry_interests,
        source: v.source,
        consentId: consent.id,
      },
    });
    });
  } catch (error) {
    // Two sign-ups with the same address at the same moment
    if ((error as { code?: string }).code === "P2002") {
      await alreadyRegistered();
      return;
    }
    throw error;
  }
  const firstName = v.full_name.split(" ")[0] ?? v.full_name;
  await Promise.all([
    sendEmail({ to: v.email, ...emails.registrationWelcome(firstName), replyTo: env.CHURCH_NOTIFY_EMAIL }),
    notify("community registration", `Status: ${v.status}.`),
  ]);
  res.json(ok(message));
});

// ---------------------------------------------------------------------------
formsRouter.post("/contact", async (req, res) => {
  const v = parse(contactSchema, req.body);
  await guard(req, "contact");
  await prisma.$transaction(async (tx) => {
    await recordConsent(tx, "CONTACT_MESSAGE", v.email);
    await tx.contactMessage.create({ data: { name: v.name, email: v.email, subject: v.subject, message: v.message } });
  });
  await sendEmail({
    to: env.CHURCH_NOTIFY_EMAIL,
    subject: `Website message: ${v.subject ?? "no subject"}`,
    text: `From: ${v.name} <${v.email}>\n\n${v.message}\n\nReply to this email to answer ${v.name.split(" ")[0]} directly.`,
    replyTo: v.email,
  });
  res.json(ok("Message sent. The communications team will reply by email."));
});

// ---------------------------------------------------------------------------
// Prayer requests: the content is never emailed.
formsRouter.post("/prayer", async (req, res) => {
  const v = parse(prayerSchema, req.body);
  await guard(req, "prayer");
  const email = looksLikeEmail(v.contact);
  await prisma.$transaction(async (tx) => {
    const consent = await recordConsent(tx, "PRAYER_REQUEST", email);
    if (v.share) await recordConsent(tx, "PRAYER_TEAM_SHARING", email);
    await tx.prayerRequest.create({
      data: { name: v.name, contact: v.contact, request: v.request, shareWithTeam: v.share, consentId: consent.id },
    });
  });
  await notify("prayer request", "The request is kept private in the dashboard.");
  res.json(ok("Your prayer request has been received. You are not alone."));
});

// ---------------------------------------------------------------------------
formsRouter.post("/testimony", async (req, res) => {
  const v = parse(testimonySchema, req.body);
  await guard(req, "testimony");
  await prisma.$transaction(async (tx) => {
    const consent = await recordConsent(tx, "TESTIMONY_PUBLICATION", v.email);
    await tx.testimony.create({
      data: {
        name: v.name,
        email: v.email,
        display: v.display.toUpperCase() as "FULL" | "FIRST" | "ANONYMOUS",
        body: v.text,
        consentId: consent.id,
      },
    });
  });
  await notify("testimony", "It is waiting for review in the dashboard.");
  res.json(ok("Thank you for sharing your story. The church will read it before it's published."));
});

// ---------------------------------------------------------------------------
formsRouter.post("/followup", async (req, res) => {
  const v = parse(followUpSchema, req.body);
  await guard(req, "followup");
  await prisma.$transaction(async (tx) => {
    const consent = await recordConsent(tx, "VISITOR_FOLLOWUP", looksLikeEmail(v.contact));
    await tx.visitorFollowUp.create({ data: { name: v.name, contact: v.contact, message: v.message, consentId: consent.id } });
  });
  await notify("visitor follow-up request", "A visitor would like someone to get in touch.");
  res.json(ok("Thank you. Someone from the church will contact you soon."));
});

// ---------------------------------------------------------------------------
// Newsletter: double opt-in
formsRouter.post("/newsletter", async (req, res) => {
  const { email } = parse(newsletterSchema, req.body);
  await guard(req, "newsletter");
  const message = "Almost done: check your inbox and confirm your subscription.";
  const existing = await prisma.newsletterSubscriber.findUnique({ where: { email } });
  if (existing?.status === "CONFIRMED") {
    res.json(ok(message));
    return;
  }
  const confirmToken = newToken();
  const unsubscribeToken = newToken();
  const data = {
    status: "PENDING" as const,
    confirmTokenHash: sha256(confirmToken),
    unsubscribeTokenHash: sha256(unsubscribeToken),
    unsubscribedAt: null,
  };
  await prisma.newsletterSubscriber.upsert({ where: { email }, create: { email, ...data }, update: data });
  await sendEmail({
    to: email,
    ...emails.newsletterConfirm(
      `${env.siteUrl}/newsletter/confirm?token=${confirmToken}`,
      `${env.siteUrl}/newsletter/unsubscribe?token=${unsubscribeToken}`,
    ),
  });
  res.json(ok(message));
});

/** Called by the confirm button (a button, so email scanners can't confirm by visiting the link). */
formsRouter.post("/newsletter/confirm", async (req, res) => {
  const { token } = parse(tokenSchema, req.body);
  await guard(req, "newsletter_link", { checkHuman: false });
  const confirmed = await prisma.$transaction(async (tx) => {
    const row = await tx.newsletterSubscriber.findUnique({ where: { confirmTokenHash: sha256(token) } });
    if (!row || row.status !== "PENDING") return false;
    // Pending sign-ups expire after 7 days.
    if (row.updatedAt.getTime() < Date.now() - 7 * 86_400_000) return false;
    const consent = await recordConsent(tx, "NEWSLETTER", row.email);
    await tx.newsletterSubscriber.update({
      where: { id: row.id },
      data: { status: "CONFIRMED", confirmedAt: new Date(), confirmTokenHash: null, consentId: consent.id },
    });
    return true;
  });
  if (!confirmed) {
    throw new HttpError(400, "expired", "This link has expired or was already used. You can sign up again from the website footer.");
  }
  res.json(ok("You're subscribed. Thank you!"));
});

formsRouter.post("/newsletter/unsubscribe", async (req, res) => {
  const { token } = parse(tokenSchema, req.body);
  await guard(req, "newsletter_link", { checkHuman: false });
  await prisma.$transaction(async (tx) => {
    const row = await tx.newsletterSubscriber.findUnique({ where: { unsubscribeTokenHash: sha256(token) } });
    if (!row) return;
    await tx.newsletterSubscriber.update({
      where: { id: row.id },
      data: { status: "UNSUBSCRIBED", unsubscribedAt: new Date(), confirmTokenHash: null },
    });
    if (row.consentId) await tx.consent.update({ where: { id: row.consentId }, data: { withdrawnAt: new Date() } });
  });
  // Same message whether or not the token matched, so links can't be probed.
  res.json(ok("You've been unsubscribed and won't receive the newsletter any more."));
});
