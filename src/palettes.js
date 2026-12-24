import { PALETTE } from './studio';

const STORAGE = 'pixelsprout.palettes.v1';
const LEGACY = 'pixelsprout.palette.v1';
const HEX = /^#[0-9a-f]{6}$/i;
export const DEFAULT_PALETTE = { id: 'default', name: 'PixelSprout', colors: PALETTE };
export const IMPORT_COLOR_LIMIT = 256;

export function loadPaletteLibrary() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE));
    if (Array.isArray(saved?.palettes)) {
      const palettes = saved.palettes.filter(item => item && typeof item.id === 'string' && item.id !== DEFAULT_PALETTE.id &&
        typeof item.name === 'string' && Array.isArray(item.colors) && item.colors.every(color => HEX.test(color)));
      return { palettes, activeId: palettes.some(item => item.id === saved.activeId) ? saved.activeId : DEFAULT_PALETTE.id };
    }
    const old = JSON.parse(localStorage.getItem(LEGACY));
    if (Array.isArray(old) && old.some(color => HEX.test(color))) {
      const palette = { id: 'legacy-colors', name: 'My colors', colors: [...new Set([...PALETTE, ...old.filter(color => HEX.test(color))])] };
      return { palettes: [palette], activeId: palette.id };
    }
  } catch {}
  return { palettes: [], activeId: DEFAULT_PALETTE.id };
}

export function savePaletteLibrary(library) {
  try {
    localStorage.setItem(STORAGE, JSON.stringify(library));
    return true;
  } catch {
    return false;
  }
}

function rgbHex(r, g, b) {
  return '#' + [r, g, b].map(channel => channel.toString(16).padStart(2, '0')).join('');
}

function rgbLine(line) {
  const match = line.match(/^(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})(?:\s|$)/);
  if (!match) return null;
  const channels = match.slice(1, 4).map(Number);
  return channels.every(channel => channel <= 255) ? rgbHex(...channels) : null;
}

export function parsePalette(text, fallbackName) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const gpl = /^GIMP Palette$/i.test(lines[0] || '');
  const jasc = /^JASC-PAL$/i.test(lines[0] || '');
  const nameLine = gpl && lines.find(line => /^Name:/i.test(line));
  const name = (nameLine && nameLine.slice(5).trim() || fallbackName || 'Imported palette').slice(0, 60);
  const rows = jasc ? lines.slice(3) : lines;
  const colors = rows.map(line => {
    if (gpl || jasc) return rgbLine(line);
    const hex = line.match(/^#?(?:[0-9a-f]{2})?([0-9a-f]{6})$/i);
    return hex ? '#' + hex[1].toLowerCase() : rgbLine(line);
  }).filter(Boolean);
  if (!colors.length) throw new Error('No colors found. Choose a GPL, PAL, hex text file, or image.');
  if (colors.length > IMPORT_COLOR_LIMIT) throw new Error('Choose a palette with 256 colors or fewer.');
  return { name, colors };
}

export async function importPaletteFile(file) {
  const name = file.name.replace(/\.[^.]+$/, '').slice(0, 60);
  if (!/\.(png|jpe?g|webp)$/i.test(file.name) && !file.type.startsWith('image/'))
    return parsePalette(await file.text(), name);
  const bitmap = await createImageBitmap(file);
  try {
    if (bitmap.width * bitmap.height > 16777216) throw new Error('Choose a smaller palette image.');
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(bitmap, 0, 0);
    const { data } = context.getImageData(0, 0, bitmap.width, bitmap.height);
    const colors = new Set();
    for (let i = 0; i < data.length; i += 4) {
      if (!data[i + 3]) continue;
      colors.add((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]);
      if (colors.size > IMPORT_COLOR_LIMIT) throw new Error('Choose an image with 256 distinct colors or fewer.');
    }
    if (!colors.size) throw new Error('This image has no visible colors.');
    return { name: name || 'Image palette', colors: Array.from(colors, color => '#' + color.toString(16).padStart(6, '0')) };
  } finally {
    bitmap.close();
  }
}

export function exportPaletteText(palette) {
  const rows = palette.colors.map(color => [1, 3, 5].map(index => parseInt(color.slice(index, index + 2), 16)).join(' '));
  return ['GIMP Palette', 'Name: ' + palette.name.replace(/[\r\n]/g, ' '), 'Columns: 8', '#', ...rows, ''].join('\n');
}
