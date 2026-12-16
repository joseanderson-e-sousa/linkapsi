'use client';
import { useActionState, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Eye, Globe, LayoutTemplate, Link2, Monitor, Palette, Plus, Save, Smartphone, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label, Input, Textarea } from '@/components/ui/fields';
import { Alert } from '@/components/ui/feedback';
import { PreviewFrame } from '@/components/preview-frame';
import { TemplateThumbnail } from '@/components/template-thumbnail';
import { templateExample } from '@/components/landing/template-demo';
import { AppearanceControls } from '@/components/appearance-controls';
import { BlockIcon, iconCatalog } from '@/components/block-icon';
import { iconIds } from '@/lib/domain/appearance';
import { ImageUpload } from '@/components/image-upload';
import { CopyLink } from '@/components/copy-link';
import { editorSnapshot, validateEditor, type EditorData } from '@/lib/domain/editor';
import { templatePresets } from '@/lib/template-presets';
import { textFields, type Field } from './profile-data';
import { saveEditor } from './editor-actions';

type Category = 'profile' | 'appearance' | 'templates' | 'blocks' | 'publication';
const categories = [{id:'profile',label:'Perfil profissional',icon:UserRound},{id:'appearance',label:'Aparência',icon:Palette},{id:'templates',label:'Templates',icon:LayoutTemplate},{id:'blocks',label:'Blocos e links',icon:Link2},{id:'publication',label:'Publicação',icon:Globe}] as const;
const profileFields: Field[] = ['professional_name','crp','bio','service_modes','city','areas_of_practice','audience'];
export function Editor({ initial, revision, isNew, publishedSlug, publicOrigin, onBack, uploadsAvailable, extendedAppearance }: { initial: EditorData; revision: number; isNew: boolean; publishedSlug: string | null; publicOrigin: string | null; onBack: () => void; uploadsAvailable: boolean; extendedAppearance: boolean }) {
  const [data, setData] = useState(initial);
  const [uploadBusy,setUploadBusy]=useState(false);
  const applyTemplate = (template: EditorData["template"], reset = false) => {
    const original=templatePresets[data.template].theme;
    const customized=(Object.keys(data.theme) as (keyof typeof original)[]).some(key=>original[key]!==data.theme[key]);
    if(reset && customized && !window.confirm("Substituir suas personalizações pelo estilo original? Seus dados, imagens, links e publicação serão preservados."))return;
    setData({...data,template,theme:reset || (isNew && state.revision===0 && !customized) ? {...templatePresets[template].theme} : data.theme});
  };
  const [state, action, pending] = useActionState(saveEditor, { revision, saved: JSON.stringify(initial) });
  const [wizard, setWizard] = useState(isNew);
  const [step, setStep] = useState(0);
  const [category, setCategory] = useState<Category>('profile');
  const [preview, setPreview] = useState(false);
  const [device, setDevice] = useState<'mobile'|'desktop'>('mobile');
  const [stepErrors, setStepErrors] = useState<string[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const serialized = JSON.stringify(data);
  const dirty = (state.saved ?? JSON.stringify(initial)) !== serialized;
  const errors = state.errors ?? [];
  const snapshot = editorSnapshot(data);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  useEffect(() => { if (state.errors?.length || stepErrors.length) feedback.current?.focus(); }, [state.errors, stepErrors]);
  const chooseCategory = (next: Category) => { if(uploadBusy || pending)return; setCategory(next); setPreview(false); setStepErrors([]); requestAnimationFrame(() => heading.current?.focus()); };
  const patchBlock = (id: string, patch: Partial<EditorData['blocks'][number]>) => setData({ ...data, blocks: data.blocks.map(b => b.id === id ? { ...b, ...patch } : b) });
  const move = (index: number, delta: number) => { const blocks = [...data.blocks]; [blocks[index], blocks[index + delta]] = [blocks[index + delta], blocks[index]]; setData({ ...data, blocks }); };
  const field = ([key,label]: typeof textFields[number]) => {
    const error = errors.find(e => e.toLowerCase().includes(label.toLowerCase()) || (key === 'slug' && e.includes('slug')));
    const multiline = ['bio','areas_of_practice','audience','service_modes'].includes(key);
    const props = { id: `editor-${key}`, value: data.values[key], 'aria-invalid': Boolean(error), 'aria-describedby': error ? `error-${key}` : key === 'slug' ? 'slug-help' : undefined, onChange: (e: React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement>) => setData({...data, values:{...data.values,[key]:e.target.value}}) };
    return <Label key={key} htmlFor={`editor-${key}`}><span>{key === 'slug' ? 'Endereço da sua página' : label}</span>{multiline ? <Textarea {...props} rows={key === 'bio' ? 5 : 2}/> : <Input {...props} type={key.endsWith('_url') ? 'url' : key === 'whatsapp' ? 'tel' : 'text'}/>}{multiline && key !== 'bio' && <small className="text-text-secondary">Um item por linha.</small>}{key === 'slug' && <small id="slug-help" className="text-text-secondary">Use letras minúsculas, números e hífens. Ex.: ana-silva.</small>}{error && <small id={`error-${key}`} className="text-error">{error}</small>}</Label>;
  };
  const nextStep = () => {
    const validation = validateEditor(data, false);
    const relevant = step === 1 ? validation.filter(e => /Nome profissional|CRP|Apresentação|Modalidade|Cidade|Listas/.test(e)) : step === 2 ? validation : [];
    if (relevant.length) { setStepErrors(relevant); return; }
    setStepErrors([]); setStep(Math.min(3,step+1)); requestAnimationFrame(() => heading.current?.focus());
  };
  const templates = <div className="template-options">{(Object.keys(templatePresets) as (keyof typeof templatePresets)[]).map(value => { const preset=templatePresets[value]; return <label key={value} className={`template-option ${data.template===value?'is-selected':''}`}><TemplateThumbnail snapshot={templateExample(value)} demonstration/><span className="flex items-center justify-between gap-2 p-4"><span><strong>{preset.name}</strong><small className="mt-1 block text-text-secondary">{preset.description}</small></span><input type="radio" name="template-choice" checked={data.template===value} onChange={() => applyTemplate(value)}/></span></label>; })}</div>;
  const active = wizard ? (['templates','profile','blocks','publication'] as Category[])[step] : category;
  return <div className="editor-experience">
    <header className="editor-header"><div className="flex min-w-0 items-center gap-3"><Button type="button" variant="ghost" aria-label="Voltar ao painel" disabled={uploadBusy || pending} onClick={onBack}><ArrowLeft size={20}/></Button><div><h1 className="text-lk-h2">{wizard ? 'Crie sua página' : 'Editar página'}</h1><p className="text-sm text-text-secondary">Sua presença profissional, do seu jeito.</p></div></div><div className="flex flex-wrap items-center gap-2"><span role="status" className="editor-save-status">{pending ? 'Salvando…' : dirty ? 'Alterações não salvas' : !state.revision ? 'Novo rascunho' : <><Check size={16}/>Tudo salvo</>}</span><Button type="button" variant="outline" onClick={() => setPreview(!preview)} aria-pressed={preview}><Eye size={18}/>Prévia</Button><Button type="submit" form="page-editor" name="intent" value="draft" variant="outline" loading={pending || uploadBusy}><Save size={18}/>Salvar</Button><Button type="submit" form="page-editor" name="intent" value="publish" disabled={pending || uploadBusy} onClick={e=>{if(!window.confirm('Salvar e publicar esta versão? Ela ficará disponível no endereço da página.'))e.preventDefault();}}><Globe size={18}/>Publicar</Button></div></header>
    {wizard && <nav aria-label="Etapas de criação" className="onboarding-steps">{['Template','Informações','Conteúdo','Revisão'].map((label,i) => <span key={label} aria-current={i===step?'step':undefined} className={i===step?'is-current':''}><span>{i+1}</span>{label}</span>)}<p>Etapa {step+1} de 4</p></nav>}
    <div className="editor-workspace">
      {!wizard && <nav aria-label="Categorias do editor" className="editor-categories">{categories.map(({id,label,icon:Icon}) => <button key={id} type="button" aria-current={category===id?'page':undefined} onClick={() => chooseCategory(id)}><Icon size={20}/><span>{label}</span></button>)}</nav>}
      <div className="editor-mobile-toggle"><Button type="button" variant={!preview?'primary':'outline'} aria-pressed={!preview} onClick={()=>setPreview(false)}>Editar</Button><Button type="button" variant={preview?'primary':'outline'} aria-pressed={preview} onClick={()=>setPreview(true)}>Prévia</Button></div>
      <div className={`editor-properties ${preview ? 'mobile-hidden':''}`}>
        <form id="page-editor" action={action} noValidate aria-describedby={errors.length?'editor-errors':undefined}>
          <input type="hidden" name="editor" value={serialized}/><input type="hidden" name="revision" value={state.revision ?? revision}/>
          <fieldset disabled={pending || uploadBusy} className="grid min-w-0 gap-5">
            <div><h2 ref={heading} tabIndex={-1} className="text-lk-h2">{wizard && step===3 ? 'Revise sua página' : categories.find(c=>c.id===active)?.label}</h2><p className="mt-2 text-sm text-text-secondary">{active==='appearance' ? 'Defina cores, fonte e formato dos elementos.' : active==='templates' ? 'Escolha a composição que combina com você. Seus textos e links serão preservados.' : active==='publication' ? 'Salvar o rascunho não altera a versão publicada.' : 'Preencha apenas informações profissionais. Não inclua dados de pacientes.'}</p></div>
            {active==='templates' && <>{templates}<p className="text-sm text-text-secondary">Conteúdo demonstrativo. A troca de composição preserva seus dados, imagens e personalizações. Para aplicar as cores do modelo, use “Restaurar estilo original” em Aparência.</p></>}
            {active==='profile' && <>{textFields.filter(([f])=>profileFields.includes(f)).map(field)}{(['positioning','approach'] as const).map(key=><Label key={key}><span>{key==='positioning'?'Frase de apresentação':'Abordagem'}</span><Textarea maxLength={300} value={data[key]} onChange={e=>setData({...data,[key]:e.target.value})}/><small className="text-text-secondary">{data[key].length}/300</small></Label>)}<ImageUpload enabled={uploadsAvailable} kind="photo" path={data.photo_path} onBusy={setUploadBusy} onChange={path=>setData(current=>({...current,photo_path:path}))}/><ImageUpload enabled={uploadsAvailable} kind="logo" path={data.logo_path} onBusy={setUploadBusy} onChange={path=>setData(current=>({...current,logo_path:path}))}/></>}
            {active==='appearance' && <><h3 className="font-semibold">Cores do tema</h3><AppearanceControls theme={data.theme} template={data.template} extended={extendedAppearance} onChange={theme=>setData({...data,theme})}/><Button type="button" variant="secondary" onClick={()=>applyTemplate(data.template,true)}>Restaurar estilo original · {templatePresets[data.template].name}</Button><p className="text-sm text-text-secondary">Aplica a paleta, fonte e cards do modelo. O texto se ajusta ao contraste das cores personalizadas.</p><Label><span>Fonte dos títulos</span><select className="lk-control" value={data.theme.font} onChange={e=>setData({...data,theme:{...data.theme,font:e.target.value as 'sans'|'serif'}})}><option value="sans">Inter · contemporânea</option><option value="serif">Georgia · editorial</option></select></Label><fieldset><legend className="mb-3 text-sm font-medium">Formato dos cards</legend><div className="grid grid-cols-2 gap-3">{(['square','rounded'] as const).map(cards=><label className="card-choice" key={cards}><span style={{borderRadius:cards==='square'?4:18}}/><input type="radio" name="cards" checked={data.theme.cards===cards} onChange={()=>setData({...data,theme:{...data.theme,cards}})}/>{cards==='square'?'Reto':'Arredondado'}</label>)}</div></fieldset></>}
            {active==='blocks' && <>{textFields.filter(([f])=>!profileFields.includes(f)).map(field)}<h3 className="text-lk-h3">Blocos e links ({data.blocks.length}/50)</h3>{data.blocks.map((b,i)=><fieldset key={b.id} className="block-editor"><legend>Bloco {i+1}</legend><Label><span>Título</span><Input maxLength={120} value={b.title} onChange={e=>patchBlock(b.id,{title:e.target.value})}/></Label><Label><span>Descrição</span><Textarea maxLength={500} value={b.description} onChange={e=>patchBlock(b.id,{description:e.target.value})}/></Label><Label><span>URL</span><Input type="url" value={b.url} onChange={e=>patchBlock(b.id,{url:e.target.value})}/></Label><fieldset><legend className="mb-2 text-sm font-medium">Ícone</legend><div className="icon-options">{iconIds.filter(icon=>extendedAppearance || ['none','link','phone','instagram'].includes(icon) || icon===b.icon).map(icon=><label key={icon} title={iconCatalog[icon].label}><input type="radio" name={`icon-${b.id}`} checked={b.icon===icon} onChange={()=>patchBlock(b.id,{icon})}/><BlockIcon id={icon} size={20}/><span>{iconCatalog[icon].label}</span></label>)}</div></fieldset><label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={b.is_active} onChange={e=>patchBlock(b.id,{is_active:e.target.checked})}/>Exibir bloco</label><div className="flex flex-wrap gap-2"><Button type="button" variant="outline" disabled={i===0} aria-label={`Subir bloco ${i+1}`} onClick={()=>move(i,-1)}>Subir</Button><Button type="button" variant="outline" disabled={i===data.blocks.length-1} aria-label={`Descer bloco ${i+1}`} onClick={()=>move(i,1)}>Descer</Button><Button type="button" variant="ghost" onClick={()=>{if(window.confirm('Remover este bloco do rascunho? A publicação será preservada.'))setData({...data,blocks:data.blocks.filter(x=>x.id!==b.id)});}}>Remover</Button></div></fieldset>)}<Button type="button" variant="outline" disabled={data.blocks.length>=50} onClick={()=>setData({...data,blocks:[...data.blocks,{id:crypto.randomUUID(),title:'',description:'',url:'',icon:'link',is_active:true}]})}><Plus size={18}/>Adicionar bloco</Button></>}
            {active==='publication' && <>{wizard && <p className="text-sm">Confira sua prévia antes de publicar. Você também pode continuar no editor e publicar depois.</p>}{field(textFields[2])}<div className="rounded-lk-lg bg-surface-muted p-4"><p className="font-semibold">{publishedSlug?'Sua página está publicada':'Sua página ainda não está publicada'}</p>{publishedSlug && <><p className="my-3 break-all text-sm">{publicOrigin ?? ''}/p/{publishedSlug}</p><CopyLink path={`/p/${publishedSlug}`} origin={publicOrigin}/></>}<p className="mt-3 text-sm text-text-secondary">{publishedSlug && publishedSlug!==data.values.slug?'O endereço publicado será alterado apenas ao republicar.':'Publicar cria uma versão independente do rascunho.'}</p></div><Button type="submit" name="intent" value="publish" onClick={e=>{if(!window.confirm('Salvar e publicar esta versão? Ela ficará disponível no endereço da página.'))e.preventDefault();}}><Globe size={18}/>{publishedSlug?'Salvar e republicar':'Salvar e publicar'}</Button>{publishedSlug && <Button type="submit" name="intent" value="unpublish" variant="destructive" onClick={e=>{if(!window.confirm('Retirar a página do ar? Alterações não salvas permanecerão neste editor.'))e.preventDefault();}}>Despublicar</Button>}{wizard && <Button type="button" variant="outline" onClick={()=>{setWizard(false);chooseCategory('profile');}}>Continuar no editor</Button>}</>}
            {wizard && <div className="flex flex-wrap gap-3">{step>0 && <Button type="button" variant="outline" onClick={()=>{setStep(step-1);setStepErrors([]);}}>Voltar</Button>}{step<3 && <Button type="button" onClick={nextStep}>Continuar</Button>}</div>}
            <Button type="submit" name="intent" value="draft" loading={pending || uploadBusy} variant="outline"><Save size={18}/>Salvar rascunho</Button>
          </fieldset>
          <div ref={feedback} tabIndex={-1} className="grid gap-3">
          {stepErrors.length>0 && <Alert><ul>{stepErrors.map(e=><li key={e}>{e}</li>)}</ul></Alert>}
          {errors.length>0 && <Alert id="editor-errors"><ul>{errors.map((e,i)=><li key={i}>{e}</li>)}</ul></Alert>}{state.success && (!dirty || state.success === "Página despublicada.") && <Alert tone="success">{state.success}</Alert>}</div>
        </form>
      </div>
      <section aria-label="Prévia privada" className={`editor-preview ${preview?'':'mobile-hidden'}`}><div className="preview-toolbar"><span className="text-sm font-medium">Prévia privada</span><div className="flex gap-1"><Button type="button" variant={device==='mobile'?'secondary':'ghost'} aria-pressed={device==='mobile'} onClick={()=>setDevice('mobile')}><Smartphone size={18}/><span>Celular</span></Button><Button type="button" variant={device==='desktop'?'secondary':'ghost'} aria-pressed={device==='desktop'} onClick={()=>setDevice('desktop')}><Monitor size={18}/><span>Computador</span></Button></div></div><PreviewFrame snapshot={snapshot} device={device}/><p className="mt-4 text-center text-xs text-text-secondary">Prévia do rascunho · Alterações só ficam públicas ao publicar.</p></section>
    </div>
  </div>;
}
