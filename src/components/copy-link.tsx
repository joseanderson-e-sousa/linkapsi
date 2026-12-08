"use client";
import { useState } from 'react';
import { Button } from './ui/button';
export function CopyLink({ path, origin }: { path: string; origin: string | null }) {
  const [message,setMessage] = useState('');
  return <div className="grid gap-2"><Button variant="outline" type="button" onClick={async () => { const url = `${origin || window.location.origin}${path}`; try { await navigator.clipboard.writeText(url); setMessage('Link copiado.'); } catch { setMessage(`Copie este endereço: ${url}`); } }}>Copiar link público</Button><p role="status" className="break-all text-sm">{message}</p></div>;
}
