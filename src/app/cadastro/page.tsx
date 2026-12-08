import { AuthForm } from "@/app/auth/auth-form";
import { AuthShell } from "@/components/auth-shell";
import { brandMetadata } from "@/lib/brand-metadata";
export const metadata = { ...brandMetadata, title: "Criar sua conta | Linkapsi" };
export default function Page() {
  return <AuthShell title="Criar sua conta" description="Comece sua presença digital profissional."><AuthForm mode="signup" /></AuthShell>;
}
