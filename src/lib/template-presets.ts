import type { Template, Theme } from './domain/page';

// Presets are explicit draft edits; never rewrite existing snapshots or themes.
export const templatePresets: Record<Template, { name: string; description: string; theme: Theme; text: string; surface: string; detail: string }> = {
  elegance: { name: 'Elegance', description: 'Foto ampla, curvas suaves e composição editorial.', theme: { primary: '#681E2C', background: '#F8EEE5', font: 'serif', cards: 'rounded' }, text: '#3B2226', surface: '#F8EEE5', detail: '#681E2C' },
  minimal: { name: 'Minimal', description: 'Retrato circular, respiro e leitura limpa.', theme: { primary: '#292E2C', background: '#FAF8F7', font: 'sans', cards: 'rounded' }, text: '#292E2C', surface: '#FAF8F7', detail: '#CFC4B9' },
  essence: { name: 'Essence', description: 'Retrato em arco e formas orgânicas acolhedoras.', theme: { primary: '#485322', background: '#FAF3E7', font: 'serif', cards: 'rounded' }, text: '#343D1D', surface: '#F3ECD8', detail: '#8B9258' },
};
