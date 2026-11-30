import { Suspense } from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s | Dashboard" },
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="min-h-[100svh] bg-stone/50">
      <Suspense fallback={<p className="px-8 py-16 text-center text-muted">Loading…</p>}>{children}</Suspense>
    </div>
  );
}
