import { usePageTitle } from "@/hooks/usePageTitle";
import { AuthForm } from "@/organisms/AuthForm";

export function LoginPage() {
  usePageTitle("Sign in");
  return <AuthForm mode="login" />;
}
