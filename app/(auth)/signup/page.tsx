import PageShell from "@/components/PageShell";
import AuthForm from "@/components/AuthForm";
import { signup } from "@/app/(auth)/actions";

export default function SignupPage() {
  return (
    <PageShell title="Create your account" backHref="/">
      <AuthForm mode="signup" action={signup} />
    </PageShell>
  );
}
