"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/fields";
import { PasswordInput } from "@/components/ui/password-input";
import { Alert } from "@/components/ui/feedback";
import { useActionState } from "react";
import { login, signup, type AuthState } from "./actions";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const isSignup = mode === "signup";
  const [state, action, pending] = useActionState<AuthState, FormData>(isSignup ? signup : login, {});


  return (
    <form action={action} className="flex w-full max-w-[420px] flex-col gap-5" aria-describedby={state.error ? "auth-error" : undefined}>
      <Label>
        Email
        <Input name="email" type="email" autoComplete="email" required maxLength={254} />
      </Label>
      <div className="grid gap-2">
        <Label htmlFor="auth-password">Senha</Label>
        <PasswordInput id="auth-password" name="password" autoComplete={isSignup ? "new-password" : "current-password"} required minLength={isSignup ? 8 : undefined} aria-describedby={isSignup ? "signup-password-hint" : undefined} />
      </div>
      {isSignup && (
        <div className="grid gap-2">
          <Label htmlFor="auth-confirm-password">Confirmar senha</Label>
          <PasswordInput id="auth-confirm-password" name="confirmPassword" autoComplete="new-password" required minLength={8} aria-describedby="signup-password-hint" />
          <span id="signup-password-hint" className="text-sm text-text-secondary">Use pelo menos 8 caracteres.</span>
        </div>
      )}
      {state.error && <Alert id="auth-error">{state.error}</Alert>}
      {state.success && <Alert tone="success">{state.success}</Alert>}
      <Button loading={pending} type="submit">
        {pending ? "Aguarde…" : isSignup ? "Criar conta" : "Entrar"}
      </Button>
      <Link className="lk-link py-2 text-center text-sm" href={isSignup ? "/login" : "/cadastro"}>
        {isSignup ? "Já tenho conta: Entrar" : "Criar conta"}
      </Link>
      {!isSignup && <Link className="lk-link py-2 text-center text-sm" href="/recuperar-senha">Esqueci minha senha</Link>}
      <Link className="lk-link py-2 text-center text-sm" href="/">Voltar ao início</Link>
    </form>
  );
}
