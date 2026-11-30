import { Suspense } from "react";
import { AuthCard, Notice } from "@/components/admin/AuthCard";
import { SetPasswordForm } from "@/components/admin/AuthForms";

export const metadata = { title: "Choose a new password" };

async function Form({ searchParams }: { searchParams: PageProps<"/admin/reset-password">["searchParams"] }) {
  const { token } = await searchParams;
  if (typeof token !== "string" || token.length < 20) {
    return <Notice tone="error">This link is incomplete. Please open the full link from your email.</Notice>;
  }
  return <SetPasswordForm token={token} kind="reset" />;
}

export default function Page(props: PageProps<"/admin/reset-password">) {
  return (
    <AuthCard title="Choose a new password" intro="Your new password replaces the old one and signs you out everywhere else.">
      <Suspense fallback={null}>
        <Form searchParams={props.searchParams} />
      </Suspense>
    </AuthCard>
  );
}
