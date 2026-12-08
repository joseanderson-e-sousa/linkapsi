import type { CSSProperties } from 'react';
import { ArrowUpRight, Link as LinkIcon, Phone, Camera } from 'lucide-react';
import type { PublishedSnapshot } from '@/lib/domain/page';
import { defaultTheme, isWebUrl } from '@/lib/domain/page';
import { contrastText } from '@/lib/domain/editor';

type Snapshot = PublishedSnapshot & { positioning?: string; approach?: string };
export function PublicPage({ snapshot }: { snapshot: Snapshot }) {
  const p = snapshot.content;
  const sourceTheme = snapshot.theme ?? defaultTheme;
  // Backfilled snapshots predate strict publication validation.
  const t = { ...sourceTheme,
    primary: /^#[a-f0-9]{6}$/i.test(sourceTheme.primary) ? sourceTheme.primary : defaultTheme.primary,
    background: /^#[a-f0-9]{6}$/i.test(sourceTheme.background) ? sourceTheme.background : defaultTheme.background,
  };
  const template = ['elegance','minimal','essence'].includes(snapshot.template) ? snapshot.template : 'minimal';
  const name = p.professional_name || 'Seu nome profissional';
  const wa = p.whatsapp && /^\d{10,15}$/.test(p.whatsapp) ? `https://wa.me/${p.whatsapp}` : '';
  const cta = p.primary_cta_url && isWebUrl(p.primary_cta_url) ? p.primary_cta_url : wa;
  const style = { '--page-bg': t.background, '--page-text': contrastText(t.background), '--page-primary': t.primary, '--page-on-primary': contrastText(t.primary), '--page-radius': t.cards === 'square' ? '4px' : '20px', fontFamily: t.font === 'serif' ? 'Georgia, serif' : 'var(--font-inter), Arial, sans-serif' } as CSSProperties;
  const identity = <header className="professional-identity"><div className="professional-avatar" aria-hidden="true">{name.split(/\s+/).slice(0,2).map(n => n[0]).join('')}</div><p className="professional-eyebrow">{snapshot.positioning}</p><h1>{name}</h1>{p.crp && <p>CRP {p.crp}</p>}{cta && <a className="professional-cta" href={cta} target="_blank" rel="noopener noreferrer">{p.primary_cta_label || 'Entrar em contato'} <ArrowUpRight aria-hidden="true" size={20}/></a>}</header>;
  const about = <section className="professional-about"><h2>Sobre meu trabalho</h2><p className="whitespace-pre-line">{p.bio || 'Sua apresentação profissional aparecerá aqui.'}</p>{snapshot.approach && <><h3>Abordagem</h3><p>{snapshot.approach}</p></>}{[['Áreas de atuação',p.areas_of_practice],['Atendimento para',p.audience],['Modalidades',p.service_modes]] .map(([label, values]) => Array.isArray(values) && values.length > 0 ? <section key={String(label)}><h3>{label}</h3><ul className="professional-tags">{values.map((v,i) => <li key={i}>{v}</li>)}</ul></section> : null)}{p.city && <p>{p.city}</p>}</section>;
  const links = <nav className="professional-links" aria-label="Links e contato">{snapshot.blocks?.map(b => { const Icon = b.icon === 'phone' ? Phone : b.icon === 'instagram' ? Camera : LinkIcon; return isWebUrl(b.url) ? <a key={b.id} href={b.url} target="_blank" rel="noopener noreferrer">{b.icon !== 'none' && <Icon aria-hidden="true" size={20}/>}<span><strong>{b.title}</strong>{'description' in b && typeof b.description === 'string' && <small>{b.description}</small>}</span><ArrowUpRight aria-hidden="true" size={18}/></a> : null; })}{wa && <a href={wa} target="_blank" rel="noopener noreferrer"><Phone aria-hidden="true" size={20}/>WhatsApp</a>}{p.instagram_url && isWebUrl(p.instagram_url) && <a href={p.instagram_url} target="_blank" rel="noopener noreferrer"><Camera aria-hidden="true" size={20}/>Instagram</a>}</nav>;
  return <article className={`professional-page professional-${template}`} style={style}>{template === 'elegance' ? <div className="professional-layout">{identity}<div>{about}{links}</div></div> : template === 'essence' ? <div className="professional-layout">{identity}{links}{about}</div> : <div className="professional-layout">{identity}{about}{links}</div>}</article>;
}
