"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Wordmark } from "./Brand";

export const navItems = [
  { href: "/about", label: "About" },
  { href: "/sabbath", label: "Sabbath" },
  { href: "/events", label: "Events" },
  { href: "/sermons", label: "Sermons" },
  { href: "/blog", label: "News" },
  { href: "/contact", label: "Contact" },
];

const menuExtras = [
  { href: "/visit", label: "Plan your visit" },
  { href: "/ministries", label: "Ministries" },
  { href: "/gallery", label: "Photos" },
  { href: "/verse", label: "Daily verse" },
  { href: "/prayer", label: "Prayer request" },
];

/** Pages whose first section is a dark photograph, so the header can sit on top of it. */
function hasDarkTop(pathname: string) {
  const depth = pathname.split("/").filter(Boolean).length;
  return depth <= 1 || pathname === "/verse/archive";
}

export function SiteHeader() {
  const pathname = usePathname();
  const overlay = hasDarkTop(pathname);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    const raf = requestAnimationFrame(onScroll);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // Lock page scroll and listen for Escape while the menu is open
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const solid = !overlay || scrolled;

  // The admin area has its own header.
  if (pathname.startsWith("/admin")) return null;

  return (
    <header
      className={`no-print inset-x-0 top-0 z-40 transition-[background-color,box-shadow,backdrop-filter] duration-500 ${
        overlay ? "fixed" : "sticky"
      } ${
        open
          ? "bg-navy-950"
          : solid
          ? "bg-navy-950/92 shadow-[0_1px_0_rgba(198,163,91,0.28),0_18px_40px_-28px_rgba(0,0,0,0.7)] backdrop-blur-md"
          : "bg-gradient-to-b from-navy-950/55 to-transparent"
      }`}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-sm focus:bg-gold-500 focus:px-4 focus:py-2 focus:text-navy-950"
      >
        Skip to content
      </a>
      <div
        className={`mx-auto flex w-full max-w-7xl items-center justify-between gap-6 px-5 transition-[height] duration-500 sm:px-8 ${
          solid ? "h-[4.5rem]" : "h-[5.5rem]"
        }`}
      >
        <Link href="/" className="relative z-50 no-underline" aria-label="Terézváros International SDA Church, home" onClick={() => setOpen(false)}>
          <Wordmark />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-8 xl:flex">
          <ul className="flex items-center gap-7">
            {navItems.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`link-grow text-[0.9375rem] tracking-[0.01em] no-underline transition-colors hover:text-white ${
                      active ? "text-white [background-size:100%_1px]" : "text-white/80 [background-size:0%_1px] hover:[background-size:100%_1px]"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="flex items-center gap-2.5">
            <Link
              href="/join"
              className="rounded-full border border-white/45 px-5 py-2.5 text-[0.9375rem] font-medium text-white no-underline transition-colors duration-300 hover:border-white hover:bg-white/10"
            >
              Get involved
            </Link>
            <Link
              href="/visit"
              className="rounded-full bg-gold-500 px-5 py-2.5 text-[0.9375rem] font-semibold text-navy-950 no-underline transition-colors duration-300 hover:bg-gold-300"
            >
              Plan your visit
            </Link>
          </div>
        </nav>

        <button
          type="button"
          aria-expanded={open}
          aria-controls="site-menu"
          onClick={() => setOpen((v) => !v)}
          className="relative z-50 flex min-h-11 items-center gap-3 rounded-full border border-white/45 py-2 pr-4 pl-4 text-[0.9375rem] font-medium text-white xl:hidden"
        >
          <span aria-hidden="true" className="relative block h-3 w-5">
            <span className={`absolute left-0 h-px w-5 bg-current transition-transform duration-300 ${open ? "top-1.5 rotate-45" : "top-0"}`} />
            <span className={`absolute left-0 top-1.5 h-px w-5 bg-current transition-opacity duration-300 ${open ? "opacity-0" : ""}`} />
            <span className={`absolute left-0 h-px w-5 bg-current transition-transform duration-300 ${open ? "top-1.5 -rotate-45" : "top-3"}`} />
          </span>
          {open ? "Close" : "Menu"}
        </button>
      </div>

      {/* Full-screen menu for tablet and mobile */}
      <div
        id="site-menu"
        hidden={!open}
        className="fixed inset-0 z-40 overflow-y-auto bg-navy-950 xl:hidden"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_85%_10%,rgba(198,163,91,0.18),transparent_55%)]"
        />
        <nav aria-label="Main" className="relative mx-auto flex min-h-full max-w-7xl flex-col px-5 pt-28 pb-10 sm:px-8">
          <ul className="hero-rise space-y-1">
            {[...navItems, ...menuExtras.slice(1)].map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  aria-current={pathname === item.href ? "page" : undefined}
                  className="block py-1.5 font-display text-[2.4rem] leading-tight font-medium text-white no-underline transition-colors hover:text-gold-300 aria-[current=page]:text-gold-300 sm:text-5xl"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-auto flex flex-col gap-3 pt-12 sm:flex-row">
            <Link
              href="/visit"
              onClick={() => setOpen(false)}
              className="rounded-full bg-gold-500 px-6 py-3.5 text-center font-semibold text-navy-950 no-underline"
            >
              Plan your visit
            </Link>
            <Link
              href="/join"
              onClick={() => setOpen(false)}
              className="rounded-full border border-white/45 px-6 py-3.5 text-center font-medium text-white no-underline"
            >
              Get involved
            </Link>
          </div>
          <p className="mt-8 text-sm text-white/60">Székely Bertalan u. 13, 1062 Budapest. Saturdays from 09:00.</p>
        </nav>
      </div>
    </header>
  );
}
