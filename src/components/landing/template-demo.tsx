import { PublicPage, type PageSnapshot } from '../public-page';
import { TemplateThumbnail } from '../template-thumbnail';
import { templatePresets } from '@/lib/template-presets';
import type { Template } from '@/lib/domain/page';

// Explicit, inert product demonstration; never persisted or published as a user.
export function templateExample(template: Template): PageSnapshot {
  return { version: 1, template, theme: templatePresets[template].theme, assets: [], photo_path: null, logo_path: null,
    positioning: 'Um espaço seguro para você se escutar.',
    content: { professional_name: 'Marina Exemplo', crp: '00/00000', bio: template === 'essence' ? 'Perfil demonstrativo. Um espaço para apresentar seu trabalho com cuidado e acolhimento.' : null, areas_of_practice: [], audience: [], service_modes: [], city: null, whatsapp: null, instagram_url: 'https://example.invalid/instagram', primary_cta_label: 'Agende sua sessão', primary_cta_url: 'https://example.invalid', photo_url: null },
    blocks: [{ id: 'demo', title: 'Conheça meu trabalho', url: 'https://example.invalid/trabalho', type: 'card', position: 0, icon: 'link' },{id:'demo-online',title:'Atendimento online',url:'https://example.invalid/online',type:'card',position:1,icon:'link'}],
  };
}
export function TemplateDemo({ template, phone = false }: { template: Template; phone?: boolean }) {
  return phone ? <div className="landing-phone" inert aria-hidden="true"><PublicPage snapshot={templateExample(template)} demoPhoto="/demo/professional-synthetic.png"/></div> : <TemplateThumbnail snapshot={templateExample(template)} demonstration/>;
}
