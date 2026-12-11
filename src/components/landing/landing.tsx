import Image from "next/image";
import { ArrowDown, ArrowRight, Check, ChevronDown, Laptop, Link2, Paintbrush, Sparkles, Zap } from "lucide-react";
import { LandingHeader } from "./header";
import { ButtonLink } from "../ui/button";
import { Badge } from "../ui/feedback";
import { Brand } from "../brand/brand";
import { TemplateDemo } from './template-demo';
import { alphaEditorEnabled } from '@/lib/release';

const features = [
  { icon: Laptop, title: "Presença profissional", text: "Um espaço para apresentar sua atuação, sua abordagem e seus canais de contato." },
  { icon: Paintbrush, title: "Sua identidade", text: "Seu nome, sua apresentação e suas informações profissionais em destaque." },
  { icon: Zap, title: "Criação simples", text: "Preencha seus dados e publique sua página, sem precisar programar." },
  { icon: Link2, title: "Tudo em um link", text: "Reúna suas informações e facilite o acesso aos seus canais de atendimento." },
];
const templates = [
  { name: "Elegance", text: "Uma direção editorial, com fotografia em destaque e apresentação elegante." },
  { name: "Minimal", text: "Uma direção limpa, com espaço para o essencial e leitura descomplicada." },
  { name: "Essence", text: "Uma direção acolhedora, com formas orgânicas e composição humanizada." },
];
const questions = [
  ["O Linkapsi é gratuito?", "Sim. A proposta do Linkapsi é oferecer uma página profissional gratuita por conta, sem assinatura da plataforma na página pública."],
  ["Preciso saber programar?", "Não. Você preenche seus dados profissionais no formulário e publica sua página pelo painel."],
  ["Quais informações preciso para publicar?", "Nome profissional, CRP, apresentação, modalidade de atendimento e WhatsApp ou um botão de contato com endereço válido. Se usar um endereço no botão principal, informe também seu texto."],
  ["Os três templates já estão disponíveis?", "Ainda não. Elegance, Minimal e Essence estão em preparação. Neste momento, você pode criar sua conta e usar a página profissional disponível."],
];
export function Landing() {
  const templatesAvailable = alphaEditorEnabled();
  return <div className="institutional min-h-dvh">
    <a href="#conteudo" className="skip-link">Pular para o conteúdo</a>
    <div className="mx-auto max-w-[1536px] bg-surface/60 sm:m-4 sm:rounded-lk-xl sm:border sm:border-white lg:mx-auto lg:my-6">
      <LandingHeader />
      <main id="conteudo">
        <section className="mx-auto grid max-w-7xl items-center gap-8 px-4 pt-8 pb-12 sm:px-6 sm:pt-12 lg:grid-cols-[1.15fr_1fr] lg:gap-12 lg:px-8 lg:pt-16 lg:pb-20" aria-labelledby="hero-title">
          <div>
            <Badge>PLATAFORMA PARA PSICÓLOGOS</Badge>
            <h1 id="hero-title" className="mt-6 max-w-[640px] text-lk-display tracking-[-0.04em] text-balance">Sua presença digital profissional em um <span className="text-primary">único link.</span></h1>
            <p className="mt-6 max-w-[520px] text-base leading-7 text-text-secondary">Crie uma página profissional para apresentar seu trabalho e facilitar o contato com pessoas interessadas nos seus atendimentos.</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <ButtonLink href="/cadastro" size="large">Criar minha página gratuita <ArrowRight size={20} aria-hidden="true" /></ButtonLink>
              <ButtonLink href="#como-funciona" size="large" variant="outline"><ArrowDown size={18} aria-hidden="true" /> Ver como funciona</ButtonLink>
            </div>
            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-3 text-xs sm:text-sm">{["Gratuito", "Fácil de usar", "Seu espaço"].map(text => <li key={text} className="flex items-center gap-2"><span className="rounded-full bg-brand-100 p-1 text-primary"><Check size={14} aria-hidden="true" /></span>{text}</li>)}</ul>
          </div>
          <div className="landing-preview relative isolate flex min-h-[440px] items-center justify-center sm:min-h-[500px]">
            <Image src="/brand/graphics/grafismo-moldura.svg" alt="" fill className="object-contain" sizes="(max-width: 1023px) 90vw, 500px" priority />
            <TemplateDemo template="minimal" phone/>
            <span className="absolute right-0 bottom-14 rounded-lk-lg border border-border bg-surface p-4 text-sm font-medium shadow-lk-md">Seu espaço profissional</span>
            <p className="absolute -bottom-6 text-xs text-text-secondary">Demonstração ilustrativa do template</p>
          </div>
        </section>
        <section id="recursos" aria-labelledby="features-title" className="mx-auto max-w-7xl scroll-mt-6 px-4 pb-12 sm:px-6 lg:px-8 lg:pb-16">
          <h2 id="features-title" className="sr-only">Seu trabalho, bem apresentado</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">{features.map(({ icon: Icon, title, text }) => <article key={title} className="flex items-start gap-4 rounded-lk-lg bg-brand-50/60 p-4 lg:block lg:bg-transparent lg:p-0">
            <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-lk-md bg-brand-100 text-primary"><Icon size={24} aria-hidden="true" /></span>
            <div><h3 className="text-lg leading-7 font-semibold lg:mt-4">{title}</h3><p className="mt-2 text-sm leading-6 text-text-secondary">{text}</p></div>
          </article>)}</div>
        </section>
        <section id="templates" aria-labelledby="templates-title" className="mx-auto max-w-7xl scroll-mt-6 px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 rounded-lk-xl border border-border bg-brand-50/60 p-5 sm:p-8 lg:grid-cols-[1fr_2fr]">
            <div><p className="text-xs font-semibold tracking-wide text-primary">TEMPLATES PROFISSIONAIS</p><h2 id="templates-title" className="mt-4 text-lk-h1 tracking-tight">Três estilos.<br />A sua identidade.</h2><p className="mt-4 text-sm leading-6 text-text-secondary">{templatesAvailable ? 'Escolha a composição que mais combina com seu trabalho.' : 'Conheça os três modelos. A seleção de templates ainda não está liberada neste ambiente.'}</p><p className="mt-3 text-xs text-text-muted">Prévias ilustrativas, sem dados de profissionais.</p></div>
            <div className="grid gap-4 sm:grid-cols-3">{templates.map(({ name, text }) => <article key={name} className="flex flex-col overflow-hidden rounded-lk-lg border border-border bg-surface shadow-lk-sm">
              <TemplateDemo template={name.toLowerCase() as 'minimal'|'elegance'|'essence'}/><div className="p-4"><h3 className="text-xl font-semibold">{name}</h3><p className="mt-3 text-sm leading-6 text-text-secondary">{text}</p></div>
            </article>)}</div>
          </div>
        </section>
        <section id="como-funciona" aria-labelledby="steps-title" className="mx-auto grid max-w-7xl scroll-mt-6 gap-8 px-4 py-14 sm:px-6 lg:grid-cols-[1fr_2fr] lg:px-8 lg:py-20">
          <div><p className="text-xs font-semibold tracking-wide text-primary">DO SEU JEITO, SEM COMPLICAR</p><h2 id="steps-title" className="mt-4 text-lk-h1 tracking-tight">Como funciona</h2><p className="mt-4 text-sm leading-6 text-text-secondary">Um caminho simples para colocar sua presença profissional no ar.</p></div>
          <ol className="grid gap-8 sm:grid-cols-3">{[
            ["Crie sua conta", "Cadastre seu email e escolha uma senha para começar."],
            ["Apresente seu trabalho", "Preencha seus dados profissionais e canais de contato."],
            ["Publique e compartilhe", "Revise suas informações, publique e compartilhe seu link."],
          ].map(([title, text], index) => <li key={title}><span className="inline-flex size-11 items-center justify-center rounded-lk-md bg-brand-100 text-xl font-semibold text-primary">{index + 1}</span><h3 className="mt-4 text-base font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-text-secondary">{text}</p></li>)}</ol>
        </section>
        <section id="duvidas" aria-labelledby="faq-title" className="mx-auto max-w-3xl scroll-mt-6 px-4 pb-14 sm:px-6 lg:pb-20">
          <h2 id="faq-title" className="mb-8 text-center text-lk-h1 tracking-tight">Dúvidas frequentes</h2>
          <div className="divide-y divide-border border-y border-border">{questions.map(([title, text]) => <details key={title} className="group py-1">
            <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 rounded px-1 py-4 text-sm font-semibold [&::-webkit-details-marker]:hidden">{title}<ChevronDown size={20} aria-hidden="true" className="group-open:rotate-180" /></summary><p className="px-1 pb-5 text-sm leading-6 text-text-secondary">{title === 'Os três templates já estão disponíveis?' ? templatesAvailable ? 'Sim. Você pode escolher Elegance, Minimal ou Essence no editor e revisar sua página antes de publicar.' : 'A seleção dos três templates ainda não está liberada neste ambiente. O painel apresenta os recursos disponíveis para sua conta.' : text}</p>
          </details>)}</div>
        </section>
        <section aria-labelledby="cta-title" className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:px-8">
          <div className="relative isolate overflow-hidden rounded-lk-xl bg-brand-800 px-6 py-10 text-white sm:px-10 lg:flex lg:items-center lg:justify-between lg:gap-8">
            <Image src="/brand/graphics/grafismo-fita.svg" alt="" fill className="-z-10 object-cover opacity-15" sizes="100vw" />
            <div><Sparkles size={24} aria-hidden="true" className="mb-4" /><h2 id="cta-title" className="text-lk-h1 tracking-tight">Comece agora. É gratuito.</h2><p className="mt-3 max-w-xl text-sm leading-6">Dê ao seu trabalho um espaço para se apresentar.</p></div>
            <ButtonLink href="/cadastro" variant="secondary" size="large" className="mt-6 w-full shrink-0 lg:mt-0 lg:w-auto">Criar minha página gratuita <ArrowRight aria-hidden="true" size={20} /></ButtonLink>
          </div>
        </section>
      </main>
      <footer className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6 lg:px-8"><Brand /><p className="text-center text-xs leading-5 text-text-secondary">Profissionalismo sem complexidade.</p></footer>
    </div>
  </div>;
}
