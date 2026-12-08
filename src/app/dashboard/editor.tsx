"use client";
import { useActionState, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label, Input, Textarea } from '@/components/ui/fields';
import { Alert, Card } from '@/components/ui/feedback';
import { PublicPage } from '@/components/public-page';
import { editorSnapshot, type EditorData } from '@/lib/domain/editor';
import { textFields } from './profile-data';
import { saveEditor } from './editor-actions';

export function Editor({ initial, revision, isNew }: { initial: EditorData; revision: number; isNew: boolean }) {
  const [data, setData] = useState(initial);
  const [state, action, pending] = useActionState(saveEditor, { revision, saved: JSON.stringify(initial) });
  const [step, setStep] = useState(isNew ? 1 : 3);
  const [preview, setPreview] = useState(false);
  const serialized = JSON.stringify(data);
  const dirty = (state.saved ?? JSON.stringify(initial)) !== serialized;
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  const patchBlock = (id: string, patch: Partial<EditorData['blocks'][number]>) => setData({ ...data, blocks: data.blocks.map(b => b.id === id ? { ...b, ...patch } : b) });
  const move = (index: number, delta: number) => {
    const blocks = [...data.blocks]; [blocks[index], blocks[index + delta]] = [blocks[index + delta], blocks[index]]; setData({ ...data, blocks });
  };
  return <div className="grid gap-6">
    <p className="text-sm text-text-secondary">Interface e templates Alpha provisórios. Salve ao concluir cada etapa para retomar depois. Não inclua dados de pacientes.</p>
    <nav aria-label="Etapas de configuração" className="flex flex-wrap gap-2">{['Informações profissionais','Template','Personalização'].map((label,i) => <Button key={label} type="button" variant={step === i+1 ? 'primary' : 'outline'} aria-current={step === i+1 ? 'step' : undefined} onClick={() => setStep(i+1)}>{i+1}. {label}</Button>)}</nav>
    <div className="flex gap-2 lg:hidden"><Button type="button" variant={!preview ? 'primary' : 'outline'} aria-pressed={!preview} onClick={() => setPreview(false)}>Editar</Button><Button type="button" variant={preview ? 'primary' : 'outline'} aria-pressed={preview} onClick={() => setPreview(true)}>Prévia</Button></div>
    <div className="grid min-w-0 gap-6 lg:grid-cols-2">
      <Card className={`${preview ? 'hidden lg:block' : ''} min-w-0`}>
        <form action={action} className="grid gap-5" noValidate aria-describedby={state.errors ? 'editor-errors' : undefined}>
          <input type="hidden" name="editor" value={serialized}/><input type="hidden" name="revision" value={state.revision ?? revision}/>
          <fieldset disabled={pending} className="grid min-w-0 gap-5">
          {step !== 2 && <><h2 className="text-lk-h2">{step === 1 ? 'Seu perfil profissional' : 'Conteúdo e aparência'}</h2>{textFields.filter(([f]) => step === 1 ? ['professional_name','crp','slug','bio','service_modes','city'].includes(f) : !['professional_name','crp','slug','bio','service_modes','city'].includes(f)).map(([field,label]) => <Label key={field}><span>{label}</span>{['bio','areas_of_practice','audience','service_modes'].includes(field) ? <><Textarea value={data.values[field]} rows={3} onChange={e => setData({...data, values:{...data.values,[field]:e.target.value}})}/>{field !== 'bio' && <small>Um item por linha.</small>}</> : <Input value={data.values[field]} type={field.endsWith('_url') ? 'url' : field === 'whatsapp' ? 'tel' : 'text'} onChange={e => setData({...data, values:{...data.values,[field]:e.target.value}})}/>}</Label>)}</>}
          {step === 2 && <><h2 className="text-lk-h2">Escolha seu template</h2>{([['elegance','Elegance','Editorial, com apresentação lateral.'],['minimal','Minimal','Centralizado, direto e organizado.'],['essence','Essence','Orgânico, com contato em destaque.']] as const).map(([value,label,description]) => <label key={value} className="flex min-h-16 cursor-pointer gap-3 rounded-lk-lg border border-input-border p-4"><input type="radio" name="template-choice" checked={data.template === value} onChange={() => setData({...data,template:value})}/><span><strong>{label}</strong><span className="block text-sm text-text-secondary">{description}</span></span></label>)}</>}
          {step === 3 && <>
            {(['positioning','approach'] as const).map(key => <Label key={key}><span>{key === 'positioning' ? 'Posicionamento' : 'Abordagem'}</span><Textarea maxLength={300} value={data[key]} onChange={e => setData({...data,[key]:e.target.value})}/></Label>)}
            <h3 className="text-lk-h3">Aparência</h3><div className="grid grid-cols-2 gap-3">{(['primary','background'] as const).map(key => <Label key={key}><span>{key === 'primary' ? 'Cor principal' : 'Cor de fundo'}</span><Input type="color" value={data.theme[key]} onChange={e => setData({...data,theme:{...data.theme,[key]:e.target.value}})}/></Label>)}</div><p className="text-sm text-text-secondary">A cor dos textos se ajusta para manter contraste com o fundo e os botões.</p>
            <Label><span>Tipografia</span><select className="lk-control" value={data.theme.font} onChange={e => setData({...data,theme:{...data.theme,font:e.target.value as 'sans'|'serif'}})}><option value="sans">Inter</option><option value="serif">Georgia</option></select></Label>
            <Label><span>Formato dos cards e botões</span><select className="lk-control" value={data.theme.cards} onChange={e => setData({...data,theme:{...data.theme,cards:e.target.value as 'rounded'|'square'}})}><option value="rounded">Arredondado</option><option value="square">Reto</option></select></Label>
            <p className="rounded-lk-md bg-warning-background p-4 text-sm text-warning">Fotografia e logo indisponíveis neste Alpha enquanto a segurança do upload é homologada. Sua página usa iniciais.</p>
            <h3 className="text-lk-h3">Blocos e links ({data.blocks.length}/50)</h3>
            {data.blocks.map((b,i) => <fieldset key={b.id} className="grid min-w-0 gap-3 rounded-lk-lg border border-border p-4"><legend className="px-1 font-medium">Bloco {i+1}</legend><Label><span>Título</span><Input maxLength={120} value={b.title} onChange={e => patchBlock(b.id,{title:e.target.value})}/></Label><Label><span>Descrição</span><Textarea maxLength={500} value={b.description} onChange={e => patchBlock(b.id,{description:e.target.value})}/></Label><Label><span>URL</span><Input type="url" value={b.url} onChange={e => patchBlock(b.id,{url:e.target.value})}/></Label><Label><span>Ícone</span><select className="lk-control" value={b.icon} onChange={e => patchBlock(b.id,{icon:e.target.value as typeof b.icon})}>{['none','link','phone','instagram'].map((icon,j) => <option key={icon} value={icon}>{['Sem ícone','Link','Telefone','Instagram'][j]}</option>)}</select></Label><label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={b.is_active} onChange={e => patchBlock(b.id,{is_active:e.target.checked})}/>Exibir bloco</label><div className="flex flex-wrap gap-2"><Button type="button" variant="outline" disabled={i === 0} aria-label={`Subir bloco ${i+1}`} onClick={() => move(i,-1)}>Subir</Button><Button type="button" variant="outline" disabled={i === data.blocks.length-1} aria-label={`Descer bloco ${i+1}`} onClick={() => move(i,1)}>Descer</Button><Button type="button" variant="ghost" onClick={() => { if (window.confirm('Remover este bloco do rascunho? A página publicada será preservada.')) setData({...data,blocks:data.blocks.filter(x => x.id !== b.id)}); }}>Remover</Button></div></fieldset>)}
            <Button type="button" variant="outline" disabled={data.blocks.length >= 50} onClick={() => setData({...data,blocks:[...data.blocks,{id:crypto.randomUUID(),title:'',description:'',url:'',icon:'link',is_active:true}]})}>Adicionar bloco</Button>
          </>}
          <div className="flex flex-wrap gap-3"><Button type="submit" name="intent" value="draft" variant="outline">Salvar rascunho</Button>{step < 3 ? <Button type="button" onClick={() => setStep(step+1)}>Próxima etapa</Button> : <><Button type="submit" name="intent" value="publish">Salvar e publicar</Button><Button type="submit" name="intent" value="unpublish" variant="ghost" onClick={e => { if (!window.confirm('Retirar a página do ar? Alterações não salvas permanecerão apenas neste editor.')) e.preventDefault(); }}>Despublicar</Button></>}</div>
          </fieldset>
          <p className="text-sm text-text-secondary" role="status">{pending ? 'Salvando…' : dirty ? 'Há alterações não salvas.' : 'Nenhuma alteração pendente.'}</p>
          {state.errors && <Alert id="editor-errors"><ul>{state.errors.map((e,i) => <li key={i}>{e}</li>)}</ul></Alert>}{state.success && <Alert tone="success">{state.success}</Alert>}
        </form>
      </Card>
      <section aria-label="Prévia privada" className={`${preview ? '' : 'hidden lg:block'} min-w-0`}><div className="mb-3 flex justify-between"><h2 className="text-lk-h2">Prévia privada</h2></div><p className="mb-4 text-sm text-text-secondary">Alterações só ficam públicas ao publicar.</p><div className="overflow-hidden rounded-lk-lg border border-border"><PublicPage snapshot={editorSnapshot(data)}/></div></section>
    </div>
  </div>;
}
