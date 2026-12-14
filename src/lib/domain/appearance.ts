export const iconIds = ['none', 'link', 'phone', 'instagram', 'contact', 'calendar', 'location', 'website', 'email', 'video', 'content', 'care'] as const;
export type IconId = typeof iconIds[number];
export const colorKeys = ['button', 'buttonText', 'text', 'heading'] as const;
export type ExtraColors = Partial<Record<typeof colorKeys[number], string>>;
const hex = /^#[a-f0-9]{6}$/i;
export function validTheme(value: unknown): boolean {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const t = value as Record<string, unknown>;
  return Object.keys(t).every(k => ['primary','background','font','cards',...colorKeys].includes(k)) &&
    ['primary','background',...colorKeys.filter(k => k in t)].every(k => typeof t[k] === 'string' && hex.test(t[k] as string)) &&
    ['sans','serif'].includes(String(t.font)) && ['rounded','square'].includes(String(t.cards));
}
export function contrastRatio(a: string, b: string) {
  const luminance = (c: string) => {
    const rgb = [1,3,5].map(i => parseInt(c.slice(i,i+2),16)/255).map(n => n <= .04045 ? n/12.92 : ((n+.055)/1.055)**2.4);
    return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
  };
  if (!hex.test(a) || !hex.test(b)) return 0;
  const x=luminance(a), y=luminance(b);
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
