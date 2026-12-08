"use client";
import { useActionState } from "react";
import Link from "next/link";
import { requestPasswordReset, updatePassword, type AuthState } from "./actions";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/fields";
import { PasswordInput } from "@/components/ui/password-input";
import { Alert } from "@/components/ui/feedback";

export function PasswordForm({ reset = false }: { reset?: boolean }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(reset ? updatePassword : requestPasswordReset, {});
  return <form action={action} className="grid w-full max-w-[420px] gap-5" aria-describedby={state.error ? "password-error" : undefined}>
    {reset ? <>
      <div className="grid gap-2"><Label htmlFor="new-password">Nova senha</Label><PasswordInput id="new-password" name="password" autoComplete="new-password" minLength={8} maxLength={128} required aria-describedby="password-hint" /></div>
      <div className="grid gap-2"><Label htmlFor="confirm-password">Confirmar senha</Label><PasswordInput id="confirm-password" name="confirmPassword" autoComplete="new-password" minLength={8} maxLength={128} required aria-describedby="password-hint" /></div>
      <p id="password-hint" className="text-sm text-text-secondary">Use de 8 a 128 caracteres.</p>
    </> : <Label>Email<Input name="email" type="email" autoComplete="email" maxLength={254} required /></Label>}
    {state.error && <Alert id="password-error">{state.error}</Alert>}
    {state.success && <Alert tone="success">{state.success}</Alert>}
    <Button type="submit" loading={pending}>{pending ? "Aguarde…" : reset ? "Salvar nova senha" : "Enviar recuperação"}</Button>
    <Link href="/login" className="lk-link py-2 text-center text-sm">Voltar para entrar</Link>
  </form>;
}
