import { PasswordForm } from "@/app/auth/password-form";
import { AuthShell } from "@/components/auth-shell";
import { brandMetadata } from "@/lib/brand-metadata";
export const metadata = { ...brandMetadata, title: "Recuperar sua senha | Linkapsi" };
export default function Page() {
  return <AuthShell title="Recuperar sua senha" description="Informe o email da sua conta para receber as instruções de recuperação."><PasswordForm /></AuthShell>;
}
