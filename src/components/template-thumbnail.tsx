import { PublicPage, type PageSnapshot } from './public-page';
export function TemplateThumbnail({ snapshot, demonstration = false }: { snapshot: PageSnapshot; demonstration?: boolean }) {
  return <div className="template-thumbnail" inert aria-hidden="true"><div><PublicPage snapshot={snapshot} draft={!demonstration} demoPhoto={demonstration ? '/demo/professional-synthetic.png' : undefined}/></div>{demonstration && <small className="demo-label">Demonstração · imagem sintética</small>}</div>;
}
