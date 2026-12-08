import type { ReactNode } from "react";
import { Brand } from "./brand/brand";
import { Card } from "./ui/feedback";

export function AuthShell({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return <div className="institutional min-h-dvh px-4 py-6 sm:px-6 sm:py-10">
    <a href="#conteudo" className="skip-link">Pular para o conteúdo</a>
    <header className="mx-auto flex max-w-7xl justify-center sm:justify-start"><Brand /></header>
    <main id="conteudo" className="mx-auto flex max-w-[480px] flex-col py-8 sm:py-12">
      <Card className="p-5 sm:p-8">
        <h1 className="text-lk-h1 tracking-tight">{title}</h1>
        <p className="mt-3 mb-8 text-sm leading-6 text-text-secondary">{description}</p>
        {children}
      </Card>
    </main>
  </div>;
}
