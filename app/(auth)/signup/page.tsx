import AuthForm from "@/components/AuthForm";
import AuthShell from "@/components/AuthShell";
import { signup } from "@/app/(auth)/actions";

export default function SignupPage() {
  return (
    <AuthShell title="Create your account" subtitle="Free for students. Takes 30 seconds.">
      <AuthForm mode="signup" action={signup} />
    </AuthShell>
  );
}
