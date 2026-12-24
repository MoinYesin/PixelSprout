import { activeAnimation, makeFrame, makeProject } from './studio';

export const MAX_SHEET_FRAMES = 256;

export function sheetCells(width, height, { w, h, x = 0, y = 0, gapX = 0, gapY = 0, limit = 0 }) {
  const columns = Math.max(0, Math.floor((width - x + gapX) / (w + gapX)));
  const rows = Math.max(0, Math.floor((height - y + gapY) / (h + gapY)));
  const total = columns * rows;
  const count = limit ? Math.min(total, limit) : total;
  return { columns, rows, count,
    cells: count > MAX_SHEET_FRAMES ? [] : Array.from({ length: count }, (_, index) => ({
      x: x + index % columns * (w + gapX),
      y: y + Math.floor(index / columns) * (h + gapY),
    })),
  };
}

export function pixelsFromImageData(data) {
  return Array.from({ length: data.length / 4 }, (_, index) => {
    const start = index * 4;
    const alpha = data[start + 3];
    if (!alpha) return null;
    return '#' + Array.from(data.slice(start, start + (alpha === 255 ? 3 : 4)), byte => byte.toString(16).padStart(2, '0')).join('');
  });
}

export function sliceSheet(source, name, w, h, cells, skipBlank) {
  const project = makeProject('Blank', w, h);
  project.name = name;
  const layer = project.layers[0];
  const context = source.getContext('2d');
  const frames = [];
  for (const { x, y } of cells) {
    const pixels = pixelsFromImageData(context.getImageData(x, y, w, h).data);
    if (skipBlank && !pixels.some(Boolean)) continue;
    const frame = makeFrame(w, h, project.layers);
    frame.pixels[layer.id] = pixels;
    frames.push(frame);
  }
  if (!frames.length) return null;
  activeAnimation(project).frames = frames;
  return project;
}

export function sheetSize(w, h, count, columns) {
  return { width: w * columns, height: h * Math.ceil(count / columns) };
}
