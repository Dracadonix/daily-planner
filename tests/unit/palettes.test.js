import { describe, it, expect } from 'vitest';
import { PALETTES, LIME, paletteById, isLime } from '../../src/data/palettes.js';
import { paletteFor } from '../../src/app/theme.js';

const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

describe('colour themes', () => {
  it('every theme keeps text and buttons readable (WCAG AA, 4.5:1 on cards and the page)', () => {
    for (const p of [...PALETTES, LIME]) {
      for (const bg of ['#fffdf9', '#f6f1e9']) expect(contrast(p.light[0], bg), `${p.id} light on ${bg}`).toBeGreaterThanOrEqual(4.5);
      // Softer panels and selected chips: at least 4:1.
      for (const bg of ['#f0e9dd', p.light[1]]) expect(contrast(p.light[0], bg), `${p.id} light on ${bg}`).toBeGreaterThanOrEqual(4);
      for (const bg of ['#26231f', '#1c1a17', '#302c26']) expect(contrast(p.dark[0], bg), `${p.id} dark on ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('picks the person\'s choice, Sage by default, lime for Lime', () => {
    expect(paletteFor({})).toBe('sage');
    expect(paletteFor({ palette: 'sea' })).toBe('sea');
    expect(paletteFor({ name: ' LiMe ' })).toBe('lime');
    expect(paletteFor({ name: 'Lime', palette: 'rose' })).toBe('rose');
    expect(isLime('Limerick')).toBe(false);
    expect(paletteById('nope').id).toBe('sage');
  });
});
