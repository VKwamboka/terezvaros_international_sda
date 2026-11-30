/**
 * Data retention, as described in the privacy notice. Run daily, e.g. as a
 * Render/Railway cron job: `npm run retention`.
 */
import { prisma } from "../src/db/client.ts";

const days = (n: number) => new Date(Date.now() - n * 86_400_000);

try {
  const results = await prisma.$transaction([
    prisma.prayerRequest.deleteMany({ where: { status: "CLOSED", closedAt: { lt: days(90) } } }),
    prisma.contactMessage.deleteMany({ where: { createdAt: { lt: days(365) } } }),
    prisma.visitorFollowUp.deleteMany({
      where: { OR: [{ lastContactedAt: { lt: days(365) } }, { lastContactedAt: null, createdAt: { lt: days(365) } }] },
    }),
    prisma.newsletterSubscriber.deleteMany({ where: { status: "PENDING", updatedAt: { lt: days(7) } } }),
    // Unsubscribed addresses stay only as a suppression record.
    prisma.newsletterSubscriber.updateMany({
      where: { status: "UNSUBSCRIBED", OR: [{ confirmTokenHash: { not: null } }, { consentId: { not: null } }] },
      data: { confirmTokenHash: null, consentId: null },
    }),
    prisma.testimony.deleteMany({ where: { moderation: "REJECTED", updatedAt: { lt: days(30) } } }),
    prisma.rateLimit.deleteMany({ where: { windowStart: { lt: days(1) } } }),
    prisma.session.deleteMany({ where: { expiresAt: { lt: new Date() } } }),
    prisma.authToken.deleteMany({ where: { OR: [{ expiresAt: { lt: days(30) } }, { usedAt: { lt: days(30) } }] } }),
    prisma.consent.deleteMany({ where: { grantedAt: { lt: days(3 * 365) } } }),
    prisma.auditLog.deleteMany({ where: { createdAt: { lt: days(3 * 365) } } }),
  ]);
  const labels = ["closed prayer requests", "contact messages", "visitor follow-ups", "unconfirmed sign-ups", "unsubscribed cleaned", "rejected testimonies", "rate-limit rows", "expired sessions", "old tokens", "consents", "audit entries"];
  results.forEach((r, i) => r.count && console.info(`${labels[i]}: ${r.count}`));
  console.info("Retention run complete.");
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
