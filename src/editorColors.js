import { recordCharacterEdits } from './characterProject';

const pixelColors = new WeakMap();

export function brushOpacity(color) {
  return color ? color.length === 9 ? Math.round(parseInt(color.slice(7), 16) / 255 * 100) : 100 : 0;
}

export function colorWithOpacity(color, opacity) {
  const hex = color.slice(0, 7);
  return opacity === 100 ? hex : hex + Math.round(opacity / 100 * 255).toString(16).padStart(2, '0');
}

export function normalizedColor(color) {
  if (!color) return null;
  const lower = color.toLowerCase();
  if (lower.length === 7) return lower;
  if (lower.endsWith('00')) return null;
  return lower.endsWith('ff') ? lower.slice(0, 7) : lower;
}

export function collectColors(frames, layers) {
  const counts = new Map();
  for (const frame of frames) {
    for (const { id } of layers) {
      const pixels = frame.pixels[id];
      if (!pixelColors.has(pixels)) {
        const used = new Map();
        for (const pixel of pixels) {
          const color = normalizedColor(pixel);
          if (color) used.set(color, (used.get(color) || 0) + 1);
        }
        pixelColors.set(pixels, used);
      }
      for (const [color, count] of pixelColors.get(pixels)) counts.set(color, (counts.get(color) || 0) + count);
    }
  }
  return [...counts].sort((a, b) => b[1] - a[1]);
}

export function replaceArtworkColor(project, frameList, layers, source, target) {
  const from = normalizedColor(source), to = normalizedColor(target);
  const targets = new Set(frameList);
  return {
    ...project,
    animations: project.animations.map(clip => {
      if (!clip.frames.some(frame => targets.has(frame))) return clip;
      const frames = clip.frames.map(frame => {
        if (!targets.has(frame)) return frame;
        const changes = {};
        for (const { id } of layers) {
          const pixels = frame.pixels[id];
          if (pixels.some(pixel => normalizedColor(pixel) === from))
            changes[id] = pixels.map(pixel => normalizedColor(pixel) === from ? to : pixel);
        }
        if (!Object.keys(changes).length) return frame;
        const linked = project.character?.layerId;
        const metadata = changes[linked] ? recordCharacterEdits(project, frame, linked, changes[linked]) : {};
        return { ...frame, ...metadata, pixels: { ...frame.pixels, ...changes } };
      });
      return { ...clip, frames };
    }),
  };
}
