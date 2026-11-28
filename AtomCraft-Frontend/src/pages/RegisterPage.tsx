import { usePageTitle } from "@/hooks/usePageTitle";
import { AuthForm } from "@/organisms/AuthForm";

export function RegisterPage() {
  usePageTitle("Create an account");
  return <AuthForm mode="register" />;
}
