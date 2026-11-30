import { Suspense } from "react";
import type { Metadata } from "next";
import { confirmNewsletter } from "@/app/actions/forms";
import { Container } from "@/components/ui";
import { TokenActionForm } from "@/components/TokenActionForm";

export const metadata: Metadata = {
  title: "Confirm your subscription",
  robots: { index: false, follow: false },
};

async function ConfirmForm({ searchParams }: { searchParams: PageProps<"/newsletter/confirm">["searchParams"] }) {
  const { token } = await searchParams;
  if (typeof token !== "string" || !token) {
    return <p className="text-lg text-muted">This link is incomplete. Please open the full link from your email.</p>;
  }
  return <TokenActionForm action={confirmNewsletter} token={token} label="Confirm my subscription" pendingLabel="Confirming…" />;
}

export default function ConfirmPage(props: PageProps<"/newsletter/confirm">) {
  return (
    <Container className="max-w-2xl py-24 sm:py-32">
      <p className="kicker">Newsletter</p>
      <h1 className="mt-2 text-[2.8rem] font-medium sm:text-[3.6rem]">One last step</h1>
      <p className="mt-4 mb-10 text-lg text-muted">
        Confirm that you&apos;d like to receive the Terézváros International newsletter at this address.
      </p>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <ConfirmForm searchParams={props.searchParams} />
      </Suspense>
    </Container>
  );
}
