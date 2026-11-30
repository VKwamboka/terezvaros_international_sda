import { AuthCard } from "@/components/admin/AuthCard";
import { ForgotForm } from "@/components/admin/AuthForms";

export const metadata = { title: "Reset your password" };

export default function ForgotPage() {
  return (
    <AuthCard title="Reset your password" intro="Enter your email address and we'll send you a link to choose a new password.">
      <ForgotForm />
    </AuthCard>
  );
}
