import AuthForm from "@/components/AuthForm";
import AuthShell from "@/components/AuthShell";
import { signup } from "@/app/(auth)/actions";
import { getT } from "@/lib/i18n/server";

export default async function SignupPage() {
  const t = await getT();
  return (
    <AuthShell title={t.auth.signupTitle} subtitle={t.auth.signupSubtitle}>
      <AuthForm mode="signup" action={signup} />
    </AuthShell>
  );
}
