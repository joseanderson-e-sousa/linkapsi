'use client';
import { useEffect, useState } from 'react';
import { Button } from './ui/button';

export function ImageUpload({ kind, path, onChange, onBusy }: { kind: 'photo'|'logo'; path?: string|null; onChange: (path: string|null)=>void; onBusy: (busy: boolean)=>void }) {
  const [file,setFile]=useState<File>();
  const [url,setUrl]=useState('');
  const [size,setSize]=useState({width:1,height:1});
  const [zoom,setZoom]=useState(1);
  const [x,setX]=useState(50), [y,setY]=useState(50);
  const [busy,setBusy]=useState(false), [error,setError]=useState('');
  useEffect(()=>()=>{if(url)URL.revokeObjectURL(url);},[url]);
  const label=kind==='photo'?'Fotografia profissional':'Logotipo';
  const ratio=kind==='photo'?4/5:1;
  const cw=Math.min(size.width,size.height*ratio)/zoom, ch=cw/ratio;
  const crop={left:(size.width-cw)*x/100/size.width,top:(size.height-ch)*y/100/size.height,width:cw/size.width,height:ch/size.height};
  async function upload() {
    if(!file)return;
    setBusy(true);onBusy(true);setError('');
    try {
      const params=new URLSearchParams({kind});
      if(kind==='photo')params.set('crop',JSON.stringify(crop));
      const response=await fetch(`/api/assets?${params}`,{method:'POST',headers:{'Content-Type':file.type},body:file});
      if(!response.ok)throw new Error(response.status===503?'Upload aguardando configuração e homologação deste ambiente.':response.status===401?'Sessão expirada. Entre novamente.':'Não foi possível enviar. Use JPEG, PNG ou WebP estático, até 5 MiB e 4096 × 4096 pixels.');
      const result=await response.json();onChange(result.path);setFile(undefined);setUrl('');
    } catch(e){setError(e instanceof Error?e.message:'Falha de upload. Tente novamente.');}
    finally {setBusy(false);onBusy(false);}
  }
  return <fieldset className="image-upload" disabled={busy}><legend>{label}</legend><label className="grid gap-2"><span>{path?'Substituir imagem':'Selecionar imagem'}</span><input aria-label={label} type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{const next=e.target.files?.[0];setError('');if(next && (next.size>5242880 || !['image/jpeg','image/png','image/webp'].includes(next.type))){setError('Use JPEG, PNG ou WebP até 5 MiB.');return;}setFile(next);setUrl(next?URL.createObjectURL(next):'');setZoom(1);setX(50);setY(50);}}/></label>
    {(url||path) && <div className="upload-crop" style={{aspectRatio:kind==='photo'?'4 / 5':'1',overflow:'hidden',position:'relative',maxWidth:260,margin:'16px auto'}}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url||`/api/assets?draft=true&path=${encodeURIComponent(path!)}`} alt={`Prévia: ${label}`} onLoad={e=>setSize({width:e.currentTarget.naturalWidth,height:e.currentTarget.naturalHeight})} style={url&&kind==='photo'?{position:'absolute',maxWidth:'none',width:`${100/crop.width}%`,height:`${100/crop.height}%`,left:`${-crop.left/crop.width*100}%`,top:`${-crop.top/crop.height*100}%`}:{width:'100%',height:'100%',objectFit:kind==='logo'?'contain':'cover'}}/>
    </div>}
    {file && <>{kind==='photo' && <div className="grid gap-3">{[['Zoom',zoom,setZoom,1,3,.05],['Posição horizontal',x,setX,0,100,1],['Posição vertical',y,setY,0,100,1]].map(([label,value,set,min,max,step])=><label key={String(label)}>{String(label)}<input className="w-full" type="range" min={Number(min)} max={Number(max)} step={Number(step)} value={Number(value)} onChange={e=>(set as typeof setX)(Number(e.target.value))}/></label>)}</div>}<Button type="button" onClick={upload} loading={busy}>Usar imagem</Button><Button type="button" variant="ghost" onClick={()=>{setFile(undefined);setUrl('');}}>Cancelar</Button></>}
    {path && <Button type="button" variant="ghost" onClick={()=>{onChange(null);setFile(undefined);setUrl('');}}>Remover {kind==='photo'?'fotografia':'logotipo'}</Button>}
    <p className="text-sm text-text-secondary">JPEG, PNG ou WebP · até 5 MiB. A imagem só fica pública ao publicar. Logotipos preservam transparência e proporção.</p><p role="status">{busy?'Processando imagem…':error}</p>
  </fieldset>;
}
