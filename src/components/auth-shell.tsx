import Image from 'next/image';
import type { ReactNode } from 'react';
import { Brand } from './brand/brand';
import { Card } from './ui/feedback';

export function AuthShell({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return <div className="institutional auth-experience min-h-dvh">
    <a href="#conteudo" className="skip-link">Pular para o conteúdo</a>
    <aside className="auth-brand-panel"><Brand/><div><p className="mb-5 text-sm font-semibold text-primary">PROFISSIONALISMO SEM COMPLEXIDADE</p><h2>Sua presença profissional em um único link.</h2><p className="mt-6 max-w-md leading-7 text-text-secondary">Um espaço para apresentar seu trabalho, com a sua identidade.</p></div><Image src="/brand/graphics/grafismo-fita.svg" alt="" width={600} height={300} className="w-full"/><p className="text-xs text-text-secondary">Seu trabalho merece ser bem apresentado.</p></aside>
    <div className="auth-form-panel"><header className="auth-mobile-brand"><Brand/></header><main id="conteudo" className="w-full max-w-[480px]"><Card className="p-5 sm:p-8"><h1 className="text-lk-h1 tracking-tight">{title}</h1><p className="mt-3 mb-8 text-sm leading-6 text-text-secondary">{description}</p>{children}</Card></main></div>
  </div>;
}
