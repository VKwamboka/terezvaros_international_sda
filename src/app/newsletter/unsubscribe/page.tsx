import { Suspense } from "react";
import type { Metadata } from "next";
import { unsubscribeNewsletter } from "@/app/actions/forms";
import { Container } from "@/components/ui";
import { TokenActionForm } from "@/components/TokenActionForm";

export const metadata: Metadata = {
  title: "Unsubscribe",
  robots: { index: false, follow: false },
};

async function UnsubscribeForm({ searchParams }: { searchParams: PageProps<"/newsletter/unsubscribe">["searchParams"] }) {
  const { token } = await searchParams;
  if (typeof token !== "string" || !token) {
    return <p className="text-lg text-muted">This link is incomplete. Please open the full link from your email.</p>;
  }
  return <TokenActionForm action={unsubscribeNewsletter} token={token} label="Unsubscribe" pendingLabel="Unsubscribing…" />;
}

export default function UnsubscribePage(props: PageProps<"/newsletter/unsubscribe">) {
  return (
    <Container className="max-w-2xl py-24 sm:py-32">
      <p className="kicker">Newsletter</p>
      <h1 className="mt-2 text-[2.8rem] font-medium sm:text-[3.6rem]">Unsubscribe</h1>
      <p className="mt-4 mb-10 text-lg text-muted">Stop receiving the church newsletter at this address. You can sign up again at any time.</p>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <UnsubscribeForm searchParams={props.searchParams} />
      </Suspense>
    </Container>
  );
}
