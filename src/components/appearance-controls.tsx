'use client';
import { useState } from 'react';
import { Input, Label } from './ui/fields';
import type { Theme, Template } from '@/lib/domain/page';
import { contrastRatio, colorKeys } from '@/lib/domain/appearance';
import { contrastText } from '@/lib/domain/editor';
import { templatePresets } from '@/lib/template-presets';

function ColorControl({ label, value, onChange }: { label: string; value: string; onChange: (value: string)=>void }) {
  const [entry,setEntry]=useState<string>();
  const invalid=entry !== undefined && !/^#[a-f0-9]{6}$/i.test(entry);
  return <fieldset className="color-control"><legend className="mb-2 text-sm font-medium">{label}</legend><Input aria-label={label} type="color" value={value} onChange={e=>{setEntry(undefined);onChange(e.target.value);}}/><Label><span className="sr-only">HEX · {label}</span><Input value={entry ?? value.toUpperCase()} maxLength={7} aria-invalid={invalid} onChange={e=>{setEntry(e.target.value);if(/^#[a-f0-9]{6}$/i.test(e.target.value))onChange(e.target.value);}} onBlur={()=>setEntry(undefined)}/></Label>{invalid && <small role="status">Use # e seis caracteres de 0–9 ou A–F. Valor ainda não aplicado.</small>}</fieldset>;
}
export function AppearanceControls({ theme, template, extended, onChange }: { theme: Theme; template: Template; extended: boolean; onChange: (theme: Theme)=>void }) {
  const preset=templatePresets[template];
  const text=theme.text || (theme.background.toLowerCase()===preset.theme.background.toLowerCase()?preset.text:contrastText(theme.background));
  const button=theme.button || theme.primary;
  const buttonText=theme.buttonText || contrastText(button);
  const colors={primary:theme.primary,background:theme.background,button,buttonText,text,heading:theme.heading || text};
  const labels={primary:'Cor principal',background:'Cor de fundo',button:'Cor dos botões',buttonText:'Texto dos botões',text:'Cor dos textos',heading:'Cor dos títulos'};
  const ratios=[contrastRatio(button,buttonText),contrastRatio(theme.background,text),contrastRatio(theme.background,colors.heading)];
  return <><div className="grid gap-4">{(['primary','background',...(extended?colorKeys:[])] as (keyof typeof colors)[]).map(key=><ColorControl key={`${template}-${key}`} label={labels[key]} value={colors[key]} onChange={value=>onChange({...theme,[key]:value})}/>)}</div>{extended && <p role="status" className="text-sm text-text-secondary">{Math.min(...ratios)<4.5?'Contraste insuficiente: ajuste texto e fundo antes de publicar.':'Contraste de texto adequado nas combinações selecionadas.'} Mínimo: {Math.min(...ratios).toFixed(2)}:1 (meta 4,5:1). As cores escolhidas são preservadas.</p>}{!extended && <p className="text-sm text-text-secondary">Cores independentes dos botões e textos e novos ícones aguardam habilitação neste ambiente.</p>}</>;
}
