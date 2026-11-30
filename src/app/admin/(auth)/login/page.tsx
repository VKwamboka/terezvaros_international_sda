import { redirect } from "next/navigation";
import { getSession } from "@/lib/api/session";
import { isApiConfigured } from "@/lib/api/config";
import { AuthCard, Notice } from "@/components/admin/AuthCard";
import { SignInForm } from "@/components/admin/AuthForms";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await getSession()) redirect("/admin");
  return (
    <AuthCard title="Sign in" intro="The website dashboard, for the church communications department.">
      {isApiConfigured ? null : <Notice tone="error">Sign-in isn&apos;t connected yet: API_URL is missing from the website settings.</Notice>}
      <SignInForm />
    </AuthCard>
  );
}
