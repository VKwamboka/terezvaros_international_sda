"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, setCsrfToken } from "@/lib/api/browser";

export type NavGroup = { label: string; links: { href: string; label: string; count?: number }[] };

/** Sidebar on large screens, a menu button on small ones. Also hands the CSRF token to the API client. */
export function AdminNav({ groups, csrfToken, userName }: { groups: NavGroup[]; csrfToken: string; userName: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  useEffect(() => setCsrfToken(csrfToken), [csrfToken]);

  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`));

  async function signOut() {
    await api("POST", "/auth/logout").catch(() => {});
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <>
      <button
        type="button"
        className="rounded-full border border-white/30 px-4 py-1.5 text-sm whitespace-nowrap text-white lg:hidden"
        aria-expanded={open}
        aria-controls="admin-nav"
        onClick={() => setOpen((o) => !o)}
      >
        {open ? "Close menu" : "Menu"}
      </button>
      <nav
        id="admin-nav"
        aria-label="Dashboard"
        className={`${open ? "block" : "hidden"} absolute inset-x-0 top-16 z-40 max-h-[calc(100svh-4rem)] overflow-y-auto bg-navy-950 px-5 pb-8 lg:static lg:block lg:max-h-none lg:w-60 lg:shrink-0 lg:overflow-visible lg:bg-transparent lg:p-0`}
      >
        {groups.map((g) => (
          <div key={g.label} className="mt-6 first:mt-2 lg:first:mt-0">
            <p className="px-3 text-[0.8125rem] font-semibold tracking-[0.04em] text-gold-300 lg:text-gold-700">{g.label}</p>
            <ul className="mt-1.5">
              {g.links.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    onClick={() => setOpen(false)}
                    aria-current={isActive(l.href) ? "page" : undefined}
                    className="flex items-center justify-between rounded-md px-3 py-1.5 text-[0.9375rem] text-white/85 no-underline hover:bg-white/10 aria-[current=page]:bg-white/15 aria-[current=page]:text-white lg:text-ink lg:hover:bg-white lg:aria-[current=page]:bg-white lg:aria-[current=page]:font-semibold lg:aria-[current=page]:text-navy-800"
                  >
                    {l.label}
                    {l.count ? <span className="rounded-full bg-gold-500 px-2 text-[0.75rem] font-semibold text-navy-950 tabular-nums">{l.count}</span> : null}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div className="mt-8 border-t border-white/15 px-3 pt-4 text-sm text-white/70 lg:border-line lg:text-muted">
          <p>Signed in as {userName}</p>
          <button type="button" onClick={signOut} className="mt-2 underline hover:text-navy-800">
            Sign out
          </button>
        </div>
      </nav>
    </>
  );
}
