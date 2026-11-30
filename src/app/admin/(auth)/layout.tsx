import Link from "next/link";
import { Wordmark } from "@/components/Brand";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="bg-navy-950">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <Link href="/" className="no-underline" aria-label="Back to the website">
            <Wordmark />
          </Link>
        </div>
      </header>
      {children}
    </>
  );
}
