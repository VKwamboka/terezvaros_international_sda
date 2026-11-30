import { Suspense } from "react";
import { AuthCard, Notice } from "@/components/admin/AuthCard";
import { SetPasswordForm } from "@/components/admin/AuthForms";

export const metadata = { title: "Welcome" };

async function Form({ searchParams }: { searchParams: PageProps<"/admin/accept-invite">["searchParams"] }) {
  const { token } = await searchParams;
  if (typeof token !== "string" || token.length < 20) {
    return <Notice tone="error">This link is incomplete. Please open the full link from your email.</Notice>;
  }
  return <SetPasswordForm token={token} kind="invite" />;
}

export default function Page(props: PageProps<"/admin/accept-invite">) {
  return (
    <AuthCard title="Welcome" intro="You've been invited to the church website dashboard. Choose a password to finish setting up your account.">
      <Suspense fallback={null}>
        <Form searchParams={props.searchParams} />
      </Suspense>
    </AuthCard>
  );
}
