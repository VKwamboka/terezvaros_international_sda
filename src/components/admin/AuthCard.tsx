import type { ReactNode } from "react";

/** Centred card used by every sign-in step. */
export function AuthCard({ title, intro, children }: { title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex justify-center px-5 py-16 sm:py-24">
      <div className="w-full max-w-md rounded-lg bg-white p-8 shadow-[0_40px_80px_-50px_rgba(10,20,38,0.5)] sm:p-10">
        <h1 className="text-[2.4rem] font-medium">{title}</h1>
        {intro ? <div className="mt-3 mb-8 text-[0.9375rem] text-muted">{intro}</div> : <div className="mb-8" />}
        {children}
      </div>
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "error"; children: ReactNode }) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={`mb-6 rounded-md px-4 py-3 text-[0.9375rem] ${tone === "error" ? "bg-red-50 text-red-900" : "bg-gold-300/25 text-navy-800"}`}
    >
      {children}
    </p>
  );
}
