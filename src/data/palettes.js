// Calm colour themes. Each changes the main colour (buttons, links, highlights) in light and dark.
// Contrast is checked by a unit test so text on them stays easy to read.
export const PALETTES = [
  { id: 'sage', label: 'Sage', light: ['#567557', '#e3ebe1'], dark: ['#9dbb9e', '#2e3a2e'] },
  { id: 'sea', label: 'Sea', light: ['#3b6b80', '#dfeaef'], dark: ['#8fc0d4', '#23343b'] },
  { id: 'lavender', label: 'Lavender', light: ['#6b5c8f', '#e9e4f2'], dark: ['#b9aade', '#332d42'] },
  { id: 'rose', label: 'Rose', light: ['#94505f', '#f4e2e6'], dark: ['#e2a5b3', '#3e2a30'] },
  { id: 'clay', label: 'Clay', light: ['#93583a', '#f3e4d8'], dark: ['#e0a982', '#3d2e24'] },
];
// Not in the list on purpose.
export const LIME = { id: 'lime', label: 'Lime', light: ['#4a7420', '#e5efd5'], dark: ['#a9d46d', '#2f3a20'] };

export const paletteById = (id) => (id === 'lime' ? LIME : PALETTES.find((p) => p.id === id) ?? PALETTES[0]);
export const isLime = (name) => (name ?? '').trim().toLowerCase() === 'lime';
