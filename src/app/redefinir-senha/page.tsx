import { AuthShell } from "@/components/auth-shell";
import { brandMetadata } from "@/lib/brand-metadata";
export const metadata = { ...brandMetadata, title: "Redefinir senha | Linkapsi" };
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PasswordForm } from "../auth/password-form";
export default async function ResetPassword() {
  const client = await createClient();
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user) redirect("/recuperar-senha");
  return <AuthShell title="Redefinir sua senha" description="Escolha uma nova senha para acessar sua conta."><PasswordForm reset /></AuthShell>;
}
