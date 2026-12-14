'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ExternalLink, FilePenLine, Home, Settings, ShieldCheck, Sparkles } from 'lucide-react';
import { Brand } from '@/components/brand/brand';
import { Button, ButtonLink } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/feedback';
import { CopyLink } from '@/components/copy-link';
import { TemplateThumbnail } from '@/components/template-thumbnail';
import { editorSnapshot, type EditorData } from '@/lib/domain/editor';
import { templatePresets } from '@/lib/template-presets';
import { Editor } from './editor';
import { LogoutButton } from './logout-button';

export function DashboardExperience({ initial, revision, isNew, publishedSlug, publicOrigin, email, uploadsAvailable, extendedAppearance }: { initial: EditorData; revision: number; isNew: boolean; publishedSlug: string | null; publicOrigin: string | null; email: string; uploadsAvailable: boolean; extendedAppearance: boolean }) {
  const [screen,setScreen] = useState<'home'|'editor'|'account'>('home');
  const [editorOpened,setEditorOpened] = useState(false);
  const navigate = (next: typeof screen) => { if(next==='editor')setEditorOpened(true); setScreen(next); };
  return <div className="admin-experience institutional min-h-dvh"><a href="#conteudo" className="skip-link">Pular para o conteúdo</a>
    <aside className={`admin-sidebar ${screen==='editor'?'editor-sidebar-hidden':''}`}><div className="admin-brand"><Brand/></div><nav aria-label="Navegação principal">{[{id:'home',label:'Painel',icon:Home},{id:'editor',label:'Minha página',icon:FilePenLine},{id:'account',label:'Configurações',icon:Settings}].map(({id,label,icon:Icon})=><button key={id} type="button" aria-current={screen===id?'page':undefined} onClick={()=>navigate(id as typeof screen)}><Icon size={20}/><span>{label}</span></button>)}</nav><div className="admin-sidebar-footer"><p className="mb-4 break-all text-xs text-text-secondary">{email}</p><LogoutButton/></div></aside>
    <div className={`admin-main ${screen==='editor'?'admin-main-editor':''}`}><header className="admin-topbar"><Brand/><span className="text-sm text-text-secondary">Seu espaço profissional</span><div className="lg:hidden"><LogoutButton/></div></header>
      <main id="conteudo">
        <section hidden={screen!=='home'} className="dashboard-content"><p className="mb-2 text-sm font-medium text-primary">Sua presença profissional</p><h1 className="text-lk-h1">{initial.values.professional_name ? `Olá, ${initial.values.professional_name.split(' ')[0]}!` : 'Boas-vindas ao Linkapsi'}</h1><p className="mt-3 text-text-secondary">Um espaço para cuidar da sua presença digital.</p><h2 className="mt-10 mb-5 text-lk-h2">Minha página</h2>
          {isNew ? <Card className="empty-page"><span className="mb-5 inline-flex rounded-lk-lg bg-brand-50 p-4 text-primary"><Sparkles size={32}/></span><h3 className="text-lk-h2">Sua página começa aqui</h3><p className="mx-auto mt-3 mb-6 max-w-md text-text-secondary">Escolha um template, apresente seu trabalho e revise tudo antes de publicar.</p><Button onClick={()=>navigate('editor')}>Criar minha página</Button></Card> : <Card className="dashboard-page-card"><div className="dashboard-thumbnail"><TemplateThumbnail snapshot={editorSnapshot(initial)}/><span className="block bg-surface-muted px-3 py-2 text-xs text-text-secondary">Prévia do rascunho</span></div><div className="min-w-0 flex-1"><div className="mb-3 flex flex-wrap items-center gap-3"><h3 className="text-lk-h3">{initial.values.professional_name || 'Minha página profissional'}</h3><Badge tone={publishedSlug?'success':'neutral'}>{publishedSlug?'Publicada':'Rascunho'}</Badge></div><p className="text-sm text-text-secondary">Template {templatePresets[initial.template].name}</p>{publishedSlug ? <p className="my-4 break-all text-sm text-primary">{publicOrigin ?? ''}/p/{publishedSlug}</p> : <p className="my-4 text-sm text-text-secondary">Continue a edição e publique quando estiver pronta.</p>}<div className="flex flex-wrap gap-3"><Button onClick={()=>navigate('editor')}><FilePenLine size={18}/>{publishedSlug?'Editar página':'Continuar edição'}</Button>{publishedSlug && <><CopyLink path={`/p/${publishedSlug}`} origin={publicOrigin}/><ButtonLink href={`/p/${publishedSlug}`} variant="ghost" target="_blank" rel="noopener noreferrer"><ExternalLink size={18}/>Abrir página</ButtonLink></>}</div></div></Card>}
          <p className="mt-5 text-sm text-text-secondary">Você tem uma página por conta. Salvar um rascunho preserva sua publicação.</p>
        </section>
        <section hidden={screen!=='account'} className="dashboard-content"><h1 className="text-lk-h1">Configurações da conta</h1><p className="mt-3 mb-8 text-text-secondary">Seus dados de acesso e segurança.</p><div className="account-grid"><Card><h2 className="text-lk-h2">Perfil da conta</h2><dl className="mt-6 grid gap-5"><div><dt className="mb-2 text-sm text-text-secondary">E-mail de acesso</dt><dd className="break-all font-medium">{email}</dd></div>{initial.values.professional_name && <div><dt className="mb-2 text-sm text-text-secondary">Nome profissional</dt><dd>{initial.values.professional_name}</dd></div>}</dl><Button className="mt-6" variant="outline" onClick={()=>navigate('editor')}>Editar perfil profissional</Button></Card><Card><ShieldCheck className="mb-4 text-primary" size={28}/><h2 className="text-lk-h2">Segurança</h2><p className="my-4 text-sm leading-6 text-text-secondary">Atualize sua senha para manter o acesso à conta seguro.</p><ButtonLink href="/redefinir-senha" variant="outline">Alterar senha</ButtonLink><div className="mt-6 border-t border-border pt-5"><LogoutButton/></div></Card></div><Link href="/dashboard" className="lk-link mt-6 inline-block">Recarregar dados da conta</Link></section>
        {editorOpened && <div hidden={screen!=='editor'}><Editor uploadsAvailable={uploadsAvailable} extendedAppearance={extendedAppearance} initial={initial} revision={revision} isNew={isNew} publishedSlug={publishedSlug} publicOrigin={publicOrigin} onBack={()=>navigate('home')}/></div>}
      </main>
    </div>
  </div>;
}
