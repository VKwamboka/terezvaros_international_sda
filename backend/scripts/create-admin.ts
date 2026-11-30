/**
 * Creates a dashboard user (administrator by default) and prints a one-time
 * link for them to choose a password. No password ever passes through the
 * command line, shell history or environment.
 *
 *   npm run admin:create -- --email someone@example.com --name "Full Name" [--role editor]
 */
import { parseArgs } from "node:util";
import { z } from "zod";
import { env } from "../src/config/env.ts";
import { prisma } from "../src/db/client.ts";
import { audit } from "../src/lib/audit.ts";
import { issueToken } from "../src/modules/auth/tokens.ts";

const { values } = parseArgs({
  options: { email: { type: "string" }, name: { type: "string" }, role: { type: "string", default: "admin" } },
});

const input = z
  .object({ email: z.string().trim().toLowerCase().email(), name: z.string().trim().min(2).max(120), role: z.string().min(1) })
  .safeParse(values);

if (!input.success) {
  console.error('Usage: npm run admin:create -- --email someone@example.com --name "Full Name" [--role admin|editor]');
  process.exit(1);
}

try {
  const { email, name, role } = input.data;
  const roleRow = await prisma.role.findUnique({ where: { key: role } });
  if (!roleRow) throw new Error(`Role "${role}" not found. Run "npm run db:seed" first.`);
  const token = await prisma.$transaction(async (tx) => {
    const existing = await tx.user.findUnique({ where: { email } });
    if (existing?.passwordHash) throw new Error(`${email} already has an account. Use "Forgot password" on the sign-in page.`);
    const user =
      existing ??
      (await tx.user.create({ data: { email, name, roles: { create: { roleId: roleRow.id } } } }));
    await audit(tx, null, "user.invited", "user", user.id, `Created from the command line (${role})`);
    return issueToken(tx, user.id, "INVITE");
  });
  console.info(`\nAccount ready for ${email} (${role}).`);
  console.info(`Send them this one-time link to choose a password (valid for 7 days):\n\n  ${env.siteUrl}/admin/accept-invite?token=${token}\n`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
