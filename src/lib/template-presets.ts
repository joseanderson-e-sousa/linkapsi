import type { Template, Theme } from './domain/page';

// Presets are explicit draft edits; never rewrite existing snapshots or themes.
export const templatePresets: Record<Template, { name: string; description: string; theme: Theme; text: string; surface: string; detail: string }> = {
  elegance: { name: 'Elegance', description: 'Editorial, expressivo e elegante.', theme: { primary: '#934C30', background: '#FAEEDF', font: 'serif', cards: 'rounded' }, text: '#33241D', surface: '#F4E3D2', detail: '#D9B99D' },
  minimal: { name: 'Minimal', description: 'Leve, centralizado e essencial.', theme: { primary: '#68264F', background: '#FCF7F9', font: 'serif', cards: 'rounded' }, text: '#26232E', surface: '#F4E8EF', detail: '#E8D6E2' },
  essence: { name: 'Essence', description: 'Orgânico, próximo e acolhedor.', theme: { primary: '#8A4C32', background: '#F7EEDD', font: 'serif', cards: 'rounded' }, text: '#34492B', surface: '#E4E9D8', detail: '#78865F' },
};
