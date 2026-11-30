"use server";

/**
 * Public form handlers. The browser posts to these server actions; they pass
 * the fields to the church API, which validates, checks Turnstile and rate
 * limits (by the visitor's IP), stores the submission with its consent
 * record and sends the emails. The page shows the API's answer.
 */
import { asWebsite } from "@/lib/api/server";
import { isApiConfigured } from "@/lib/api/config";
import { ApiError } from "@/lib/api/errors";

export type FormState = {
  status: "idle" | "success" | "error";
  message: string;
  errors?: Record<string, string>;
};

const CHURCH_EMAIL = "terezvarosinternational@gmail.com";

function fields(data: FormData) {
  const out: Record<string, string> = {};
  for (const [k, v] of data.entries()) if (typeof v === "string") out[k] = v;
  return out;
}

async function submit(path: string, data: FormData | Record<string, string>): Promise<FormState> {
  const body = data instanceof FormData ? fields(data) : data;
  // Bots fill every field; people never see this one.
  if (body.website) return { status: "success", message: "Thank you." };
  if (!isApiConfigured) {
    return { status: "error", message: `This form isn't connected yet. Please email ${CHURCH_EMAIL} instead.` };
  }
  try {
    const res = await asWebsite<{ message: string }>("POST", `/forms${path}`, body);
    return { status: "success", message: res.message };
  } catch (error) {
    if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
      return { status: "error", message: error.message, errors: error.fields };
    }
    console.error(`Form ${path} failed`, error);
    return {
      status: "error",
      message: `Something went wrong on our side and your message wasn't saved. Please try again in a few minutes, or email ${CHURCH_EMAIL}.`,
    };
  }
}

export async function submitJoin(_prev: FormState, data: FormData) {
  return submit("/join", data);
}
export async function submitContact(_prev: FormState, data: FormData) {
  return submit("/contact", data);
}
export async function submitPrayer(_prev: FormState, data: FormData) {
  return submit("/prayer", data);
}
export async function submitTestimony(_prev: FormState, data: FormData) {
  return submit("/testimony", data);
}
export async function submitFollowUp(_prev: FormState, data: FormData) {
  return submit("/followup", data);
}
export async function subscribeNewsletter(_prev: FormState, data: FormData) {
  return submit("/newsletter", data);
}

/** Buttons on the email-link pages (buttons, so email scanners can't act by visiting the link). */
export async function confirmNewsletter(_prev: FormState, data: FormData) {
  const token = String(data.get("token") ?? "");
  if (!token) return { status: "error", message: "This confirmation link is incomplete. Please use the link from your email." } satisfies FormState;
  return submit("/newsletter/confirm", { token });
}
export async function unsubscribeNewsletter(_prev: FormState, data: FormData) {
  const token = String(data.get("token") ?? "");
  if (!token) return { status: "error", message: "This unsubscribe link is incomplete. Please use the link from your email." } satisfies FormState;
  return submit("/newsletter/unsubscribe", { token });
}
