import type { CSSProperties } from 'react';
import { ArrowRight, CalendarDays, MessageCircle, Camera, MapPin } from 'lucide-react';
import type { PublishedSnapshot } from '@/lib/domain/page';
import { defaultTheme, isWebUrl } from '@/lib/domain/page';
import { contrastText } from '@/lib/domain/editor';
import { contrastRatio } from '@/lib/domain/appearance';
import { templatePresets } from '@/lib/template-presets';
import { ProfessionalImage } from './professional-image';
const ArrowUpRight = ArrowRight;
import { BlockIcon } from './block-icon';

export type PageSnapshot = PublishedSnapshot & { positioning?: string; approach?: string };
function Botanical() {
  return <svg className="professional-botanical" aria-hidden="true" viewBox="0 0 160 260" fill="none"><path d="M30 250C80 180 60 100 135 10" stroke="currentColor" strokeWidth="1.5"/>{[0,1,2,3,4].map(i => <g key={i} transform={`translate(${i * 16},${-i * 41})`}><path d="M47 211C12 199 2 170 13 151C40 156 53 181 47 211Z" fill="currentColor" opacity=".32"/><path d="M53 195C91 194 108 176 108 157C78 153 59 168 53 195Z" fill="currentColor" opacity=".24"/></g>)}</svg>;
}
function Waves() {
  return <svg className="professional-waves" aria-hidden="true" viewBox="0 0 1440 180" preserveAspectRatio="none"><path d="M0 55C210-65 280 210 650 135S1020 20 1440 110V180H0Z" fill="currentColor" opacity=".12"/><path d="M0 130C390 225 640 10 930 110S1280 80 1440 15V180H0Z" fill="currentColor" opacity=".18"/><path d="M0 55C210-65 280 210 650 135S1020 20 1440 110" fill="none" stroke="currentColor" opacity=".22"/></svg>;
}
export function PublicPage({ snapshot, draft = false, demoPhoto }: { snapshot: PageSnapshot; draft?: boolean; demoPhoto?: string }) {
  const p = snapshot.content;
  const template = ['elegance','minimal','essence'].includes(snapshot.template) ? snapshot.template : 'minimal';
  const preset = templatePresets[template];
  const sourceTheme = snapshot.theme ?? defaultTheme;
  const t = { ...sourceTheme,
    primary: /^#[a-f0-9]{6}$/i.test(sourceTheme.primary) ? sourceTheme.primary : preset.theme.primary,
    background: /^#[a-f0-9]{6}$/i.test(sourceTheme.background) ? sourceTheme.background : preset.theme.background,
  };
  const standard = t.background.toLowerCase() === preset.theme.background.toLowerCase();
  const textColor = t.text || (standard ? preset.text : contrastText(t.background));
  const name = p.professional_name?.trim() || '';
  const wa = p.whatsapp && /^\d{10,15}$/.test(p.whatsapp) ? `https://wa.me/${p.whatsapp}` : '';
  const cta = p.primary_cta_url && isWebUrl(p.primary_cta_url) ? p.primary_cta_url : wa;
  const style = { '--page-accent-text': contrastRatio(t.primary,t.background)>=4.5?t.primary:textColor, '--page-button': t.button, '--page-button-text': t.buttonText || (t.button ? contrastText(t.button) : undefined), '--page-heading': t.heading, '--page-bg': t.background, '--page-text': t.text || (standard ? preset.text : contrastText(t.background)), '--page-primary': t.primary, '--page-on-primary': contrastText(t.primary), '--page-surface': standard ? preset.surface : t.background, '--page-detail': standard ? preset.detail : contrastText(t.background), '--page-radius': t.cards === 'square' ? '4px' : template === 'minimal' ? '28px' : '18px', '--page-heading-font': t.font === 'serif' ? 'Georgia, serif' : 'var(--font-inter), Arial, sans-serif' } as CSSProperties;
  const asset = (path: string | null) => path ? `/api/assets?${draft ? "draft=true&" : ""}path=${encodeURIComponent(path)}` : undefined;
  const portrait = <ProfessionalImage draft={draft} name={name} src={demoPhoto ?? asset(snapshot.photo_path)}/>;
  const identity = <header className="professional-identity"><ProfessionalImage draft={draft} logo name={name} src={asset(snapshot.logo_path)}/>{name && <h1>{name}</h1>}{p.crp && <p className="professional-credentials">CRP {p.crp}</p>}{snapshot.positioning && <p className="professional-positioning">{snapshot.positioning}</p>}</header>;
  const primary = cta ? <a className="professional-cta" href={cta} target="_blank" rel="noopener noreferrer"><CalendarDays aria-hidden="true" size={22}/><span>{p.primary_cta_label || 'Entrar em contato'}</span><ArrowUpRight aria-hidden="true" size={20}/></a> : null;
  const blocks = snapshot.blocks?.filter(b => isWebUrl(b.url) && b.url !== cta) ?? [];
  const extraWa = wa && wa !== cta && !blocks.some(b => b.url === wa);
  const instagram = p.instagram_url && isWebUrl(p.instagram_url) && p.instagram_url !== cta && !blocks.some(b => b.url === p.instagram_url) ? p.instagram_url : null;
  const links = (blocks.length || extraWa || instagram || primary) ? <nav className="professional-links" aria-label="Links e contato">{primary}
    {blocks.map(b => { return <a key={b.id} href={b.url} target="_blank" rel="noopener noreferrer"><BlockIcon id={b.icon}/><span><strong>{b.title}</strong>{'description' in b && typeof b.description === 'string' && b.description && <small>{b.description}</small>}</span><ArrowUpRight aria-hidden="true" size={20}/></a>; })}
    {extraWa && <a href={wa} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden="true" size={24}/><span>WhatsApp</span><ArrowUpRight aria-hidden="true" size={20}/></a>}
    {instagram && <a href={instagram} target="_blank" rel="noopener noreferrer"><Camera aria-hidden="true" size={24}/><span>Instagram</span><ArrowUpRight aria-hidden="true" size={20}/></a>}
  </nav> : null;
  const about = (p.bio || snapshot.approach) ? <section className="professional-about"><h2>Sobre meu trabalho</h2>{p.bio && <p>{p.bio}</p>}{snapshot.approach && <><h3>Abordagem</h3><p>{snapshot.approach}</p></>}</section> : null;
  const attributes = <div className="professional-attributes">{[['Áreas de atuação',p.areas_of_practice],['Atendimento para',p.audience],['Modalidades',p.service_modes]].map(([label, values]) => Array.isArray(values) && values.length > 0 ? <section key={String(label)}><h3>{label}</h3><ul className="professional-tags">{values.map((v,i) => <li key={i}>{v}</li>)}</ul></section> : null)}{p.city && <p className="professional-city"><MapPin size={16} aria-hidden="true"/>{p.city}</p>}</div>;
  return <article className={`professional-page professional-${template} ${t.button || t.buttonText ? 'professional-custom-buttons' : ''} ${t.text ? 'professional-custom-text' : ''} ${t.heading ? 'professional-custom-heading' : ''}`} style={style}><div className="professional-stage"><Botanical/><Waves/><div className="professional-layout">
    {template === 'minimal' ? <>{portrait}{identity}{links}{about}{attributes}</> : template === 'elegance' ? <><div className="professional-photo-column">{portrait}</div><div className="professional-content">{identity}{links}</div><div className="professional-editorial-details">{about}{attributes}</div></> : <><div className="professional-hero">{portrait}{identity}</div>{links}<div className="professional-details">{about}{attributes}</div></>}
  </div></div></article>;
}
