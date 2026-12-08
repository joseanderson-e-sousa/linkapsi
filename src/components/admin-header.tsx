import type { ReactNode } from "react";
import { Brand } from "./brand/brand";

// A reusable shell only: no unapproved dashboard navigation or new routes.
export function AdminHeader({ children }: { children: ReactNode }) {
  return <header className="border-b border-border bg-surface px-4 sm:px-6">
    <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-2 py-2">
      <Brand /><nav aria-label="Conta">{children}</nav>
    </div>
  </header>;
}
