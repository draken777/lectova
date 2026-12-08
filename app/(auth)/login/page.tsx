import PageShell from "@/components/PageShell";
import AuthForm from "@/components/AuthForm";
import { login } from "@/app/(auth)/actions";
import AuthErrorNotice from "@/components/AuthErrorNotice";

export default function LoginPage() {
  return (
    <PageShell title="Log in" backHref="/">
      <AuthErrorNotice />
      <AuthForm mode="login" action={login} />
    </PageShell>
  );
}
