'use client';
import { useState } from 'react';

export function ProfessionalImage({ src, name, logo = false, draft = false }: { src?: string; name: string; logo?: boolean; draft?: boolean }) {
  const [failed, setFailed] = useState<string>();
  const words = name.trim().split(/\s+/).filter(Boolean);
  const initials = (words[0]?.[0] ?? '') + (words.length > 1 ? words.at(-1)?.[0] ?? '' : '');
  if (logo && (!src || (failed === src && !draft))) return null;
  return <div className={logo ? 'professional-logo' : 'professional-portrait'}>
    {!logo && <span className="professional-initials" aria-label={`Iniciais de ${name}`}>{initials.toLocaleUpperCase('pt-BR')}</span>}
    {src && failed !== src && (
      // Private immutable images use the existing validating delivery route.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={logo ? `Logotipo de ${name}` : `Foto de ${name}`} onError={() => setFailed(src)} referrerPolicy="no-referrer" decoding="async" />
    )}
    {draft && src && failed === src && <button type="button" className="professional-image-retry" onClick={()=>setFailed(undefined)}>Imagem indisponível. Tentar novamente</button>}
  </div>;
}
