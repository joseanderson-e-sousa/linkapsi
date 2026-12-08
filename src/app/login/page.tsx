import { AuthShell } from "@/components/auth-shell";
import { Alert } from "@/components/ui/feedback";
import { brandMetadata } from "@/lib/brand-metadata";
export const metadata = { ...brandMetadata, title: "Entrar | Linkapsi" };

import { AuthForm } from "@/app/auth/auth-form";

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <AuthShell title="Entrar na sua conta" description="Acesse sua página e continue construindo sua presença digital.">
      {error === "confirmation" && <Alert>Não foi possível concluir a confirmação neste navegador. Se o email já foi confirmado, entre com sua senha. Caso contrário, verifique o link recebido.</Alert>}
      <AuthForm mode="login" />
    </AuthShell>
  );
}
