import { env } from "../config/env.ts";

/**
 * Sends email through Resend's HTTP API. Failures are logged, never thrown:
 * a saved submission is never lost because an email couldn't be sent.
 */
export async function sendEmail(msg: { to: string; subject: string; text: string; replyTo?: string }): Promise<boolean> {
  if (!env.isEmailConfigured) {
    if (env.NODE_ENV !== "test") console.info(`[email not configured] Would send "${msg.subject}" to ${msg.to}`);
    return false;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: [msg.to],
        subject: msg.subject,
        text: msg.text,
        html: toHtml(msg.text),
        ...(msg.replyTo ? { reply_to: msg.replyTo } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error(`Resend refused "${msg.subject}" (${res.status}): ${await res.text()}`);
      return false;
    }
    return true;
  } catch (error) {
    console.error(`Email "${msg.subject}" failed`, error);
    return false;
  }
}

/** Plain text to simple, safe HTML (escapes everything, keeps paragraphs, links URLs). */
export function toHtml(text: string) {
  const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => escape(p).replace(/\n/g, "<br>").replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1">$1</a>'));
  return `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#1a2133;max-width:560px">${paragraphs
    .map((p) => `<p>${p}</p>`)
    .join("")}</div>`;
}

const signature = "Terézváros International SDA Church\nSzékely Bertalan u. 13, 1062 Budapest";

export const emails = {
  registrationWelcome: (firstName: string) => ({
    subject: "Welcome to Terézváros International",
    text: `Dear ${firstName},\n\nThank you for joining our community. We're glad you found us.\n\nSabbath worship is every Saturday from 09:00, and the divine service starts at 11:00. You're always welcome to stay for lunch and the afternoon.\n\nSomeone from the church may get in touch in the way you preferred. If you'd like your details changed or deleted, just reply to this email.\n\n${signature}`,
  }),
  alreadyRegistered: () => ({
    subject: "You're already part of our community",
    text: `Hello,\n\nSomeone (probably you) just tried to join the Terézváros International community with this email address, but it's already registered with us, so nothing has changed.\n\nIf you'd like to update your details, simply reply to this email.\n\n${signature}`,
  }),
  churchNotice: (kind: string, summary: string) => ({
    subject: `New ${kind} on the website`,
    text: `A new ${kind} arrived through the website.\n\n${summary}\n\nSign in to the dashboard to read it: ${env.siteUrl}/admin\n\nFor privacy, personal details are kept in the dashboard and not included in this email.`,
  }),
  newsletterConfirm: (confirmUrl: string, unsubscribeUrl: string) => ({
    subject: "Please confirm your newsletter subscription",
    text: `Thank you for signing up for the Terézváros International newsletter.\n\nPlease confirm your subscription here:\n${confirmUrl}\n\nIf you didn't sign up, ignore this email and you won't hear from us. To remove this address at any time:\n${unsubscribeUrl}\n\n${signature}`,
  }),
  invite: (name: string, url: string) => ({
    subject: "You've been invited to the church website dashboard",
    text: `Hello ${name},\n\nYou've been given access to the Terézváros International website dashboard. Choose your password here (the link works for 7 days):\n${url}\n\nIf you weren't expecting this, you can ignore this email.\n\n${signature}`,
  }),
  passwordReset: (url: string) => ({
    subject: "Reset your dashboard password",
    text: `Someone asked to reset the password for this dashboard account. To choose a new password, open this link within the next hour:\n${url}\n\nIf it wasn't you, ignore this email. Your password stays the same.\n\n${signature}`,
  }),
};
