"use client";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="no-print inline-flex min-h-11 items-center rounded-sm border border-navy-800 px-5 text-[0.9375rem] font-semibold text-navy-800 hover:bg-navy-100"
    >
      Print as A4 bulletin
    </button>
  );
}
