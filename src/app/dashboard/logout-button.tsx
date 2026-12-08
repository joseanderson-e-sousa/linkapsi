"use client";

import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { useActionState } from "react";
import { logout, type AuthState } from "@/app/auth/actions";

export function LogoutButton() {
  const [state, action, pending] = useActionState<AuthState>(logout, {});
  return (
    <form action={action} className="grid gap-2">
      <Button type="submit" loading={pending} variant="outline">{pending ? "Saindo…" : "Sair"}</Button>
      {state.error && <Alert>{state.error}</Alert>}
    </form>
  );
}
