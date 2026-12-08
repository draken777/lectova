import AuthForm from "@/components/AuthForm";
import AuthShell from "@/components/AuthShell";
import { login } from "@/app/(auth)/actions";
import AuthErrorNotice from "@/components/AuthErrorNotice";

export default function LoginPage() {
  return (
    <AuthShell title="Welcome back" subtitle="Log in to see your notes.">
      <AuthErrorNotice />
      <AuthForm mode="login" action={login} />
    </AuthShell>
  );
}
