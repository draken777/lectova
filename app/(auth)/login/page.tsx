import AuthForm from "@/components/AuthForm";
import AuthShell from "@/components/AuthShell";
import { login } from "@/app/(auth)/actions";
import AuthErrorNotice from "@/components/AuthErrorNotice";
import { getT } from "@/lib/i18n/server";

export default async function LoginPage() {
  const t = await getT();
  return (
    <AuthShell title={t.auth.loginTitle} subtitle={t.auth.loginSubtitle}>
      <AuthErrorNotice />
      <AuthForm mode="login" action={login} />
    </AuthShell>
  );
}
