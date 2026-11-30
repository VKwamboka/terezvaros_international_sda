import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { asUser } from "./server";
import { isApiConfigured } from "./config";
import { ApiError } from "./errors";

export type SessionUser = { id: string; email: string; name: string; roles: string[]; permissions: string[] };
export type Session = { user: SessionUser; csrfToken: string };

/** The signed-in dashboard user, or null. Always rendered per request. */
export async function getSession(): Promise<Session | null> {
  await connection();
  if (!isApiConfigured) return null;
  try {
    return await asUser<Session>("/auth/session");
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export async function requireSession(): Promise<Session> {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  return session;
}

/** Dashboard data for the signed-in user; sends them to sign-in if the session has ended. */
export async function adminGet<T>(path: string): Promise<T> {
  try {
    return await asUser<T>(`/admin${path}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/admin/login");
    throw error;
  }
}

export const can = (session: Session, permission: string) => session.user.permissions.includes(permission);
