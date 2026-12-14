"use client";
import { useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { Brand } from "../brand/brand";
import { ButtonLink, IconButton } from "../ui/button";

const links = [["Recursos", "#recursos"], ["Templates", "#templates"], ["Como funciona", "#como-funciona"], ["Dúvidas", "#duvidas"]];
export function LandingHeader() {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  function close() { setOpen(false); trigger.current?.focus(); }
  return <header className="relative z-10 px-4 sm:px-6 lg:px-8" onKeyDown={(event) => { if (event.key === "Escape" && open) close(); }}>
    <div className="mx-auto flex min-h-24 max-w-7xl flex-wrap items-center justify-between gap-4">
      <Brand />
      <nav aria-label="Principal" className="hidden items-center gap-6 xl:flex">{links.map(([label, href]) => <a key={href} href={href} className="rounded py-3 text-sm font-medium hover:text-primary">{label}</a>)}</nav>
      <div className="hidden items-center gap-3 xl:flex"><ButtonLink href="/login" variant="outline">Entrar</ButtonLink><ButtonLink href="/cadastro">Criar minha página gratuita</ButtonLink></div>
      <IconButton ref={trigger} type="button" variant="ghost" aria-label={open ? "Fechar menu" : "Abrir menu"} aria-expanded={open} aria-controls="mobile-navigation" className="xl:hidden" onClick={() => setOpen(!open)}>{open ? <X aria-hidden="true" size={24} /> : <Menu aria-hidden="true" size={24} />}</IconButton>
    </div>
    <nav id="mobile-navigation" aria-label="Principal mobile" hidden={!open} className="mx-auto max-w-7xl border-t border-border pb-6 xl:hidden">
      <div className="grid gap-1 pt-3">{links.map(([label, href]) => <a key={href} href={href} className="rounded-lk-sm px-3 py-3 text-sm font-medium hover:bg-brand-50" onClick={() => setOpen(false)}>{label}</a>)}</div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2"><ButtonLink href="/login" variant="outline">Entrar</ButtonLink><ButtonLink href="/cadastro">Criar minha página gratuita</ButtonLink></div>
    </nav>
  </header>;
}
