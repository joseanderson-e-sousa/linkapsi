import { validTheme, iconIds, contrastRatio, type IconId } from './appearance';
import { defaultTheme, isWebUrl, type Theme, type Template, type PublishedSnapshot } from './page';
import { validateProfile, type ProfileValues } from '../../app/dashboard/profile-data';

export type EditorBlock = { id: string; title: string; description: string; url: string; icon: IconId; is_active: boolean };
export type EditorData = { values: ProfileValues; template: Template; theme: Theme; positioning: string; approach: string; blocks: EditorBlock[]; photo_path?: string|null; logo_path?: string|null };
export const editorDefaults = { template: 'minimal' as Template, theme: defaultTheme, positioning: '', approach: '', blocks: [] as EditorBlock[] };

export function validateEditor(input: unknown, publish = false): string[] {
  if (!input || typeof input !== 'object') return ['Editor inválido.'];
  const data = input as EditorData;
  try {
    const errors = validateProfile(data.values, publish).errors;
    for (const kind of ['photo','logo'] as const) {
      const path=data[`${kind}_path`];
      if (path != null && (typeof path !== 'string' || !new RegExp(`^[0-9a-f-]{36}/${kind}/[0-9a-f-]{36}\\.(webp|jpg|png)$`).test(path))) errors.push('Referência de imagem inválida.');
    }
    if (!['elegance', 'minimal', 'essence'].includes(data.template)) errors.push('Selecione um template.');
    if (!validTheme(data.theme)) errors.push('Tema inválido.');
    else if (publish && ((data.theme.text && contrastRatio(data.theme.text,data.theme.background)<4.5) ||
      (data.theme.heading && contrastRatio(data.theme.heading,data.theme.background)<4.5) ||
      (data.theme.buttonText && contrastRatio(data.theme.buttonText,data.theme.button || data.theme.primary)<4.5))) errors.push('Ajuste o contraste das cores personalizadas para pelo menos 4,5:1 antes de publicar.');
    for (const value of [data.positioning, data.approach]) if (typeof value !== 'string' || Array.from(value).length > 300) errors.push('Posicionamento e abordagem: até 300 caracteres.');
    if (!Array.isArray(data.blocks) || data.blocks.length > 50) return [...errors, 'Use até 50 blocos.'];
    if (new Set(data.blocks.map(b => b.id)).size !== data.blocks.length) errors.push('Blocos duplicados.');
    for (const b of data.blocks) if (!/^[0-9a-f-]{36}$/i.test(b.id) || typeof b.title !== 'string' || !b.title.trim() || Array.from(b.title).length > 120 || typeof b.description !== 'string' || Array.from(b.description).length > 500 || !isWebUrl(b.url) || !iconIds.includes(b.icon) || typeof b.is_active !== 'boolean') errors.push('Bloco inválido: confira título, descrição e URL HTTP(S).');
    return errors;
  } catch { return ['Dados do editor inválidos.']; }
}

export function editorSnapshot(data: EditorData): PublishedSnapshot & { positioning: string; approach: string } {
  const { slug: _slug, is_published: _published, ...content } = validateProfile(data.values, false).data;
  void _slug; void _published;
  return { version: 1, content: { ...content, photo_url: null }, template: data.template, theme: data.theme, assets: [], photo_path: data.photo_path ?? null, logo_path: data.logo_path ?? null, positioning: data.positioning, approach: data.approach,
    blocks: data.blocks.filter(b => b.is_active).map((b, position) => ({ ...b, type: 'card', position })) };
}

export function contrastText(hex: string) {
  const c = /^#[a-f0-9]{6}$/i.test(hex) ? hex : '#ffffff';
  const rgb = [1,3,5].map(i => parseInt(c.slice(i,i+2),16) / 255).map(n => n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4);
  return (.2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2]) > .179 ? '#000000' : '#ffffff';
}
