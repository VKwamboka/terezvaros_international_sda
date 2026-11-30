"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Hides public-site chrome (the footer) inside the admin area. */
export function HideOnAdmin({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return pathname.startsWith("/admin") ? null : <>{children}</>;
}
