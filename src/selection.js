import { normalizedColor } from './editorColors';
import { linePoints } from './studio';

export function selectionRectangle(start, end) {
  return {
    left: Math.min(start[0], end[0]), top: Math.min(start[1], end[1]),
    right: Math.max(start[0], end[0]), bottom: Math.max(start[1], end[1]),
  };
}

export function includesPixel(rectangle, x, y) {
  return rectangle && x >= rectangle.left && x <= rectangle.right && y >= rectangle.top && y <= rectangle.bottom;
}

export function selectionPixels(frame, layerIds, width, height, rectangle, mask) {
  const area = rectangle || { left: 0, top: 0, right: width - 1, bottom: height - 1 };
  const bounds = { left: width, top: height, right: -1, bottom: -1 };
  const layers = [];
  for (const layerId of layerIds) {
    const source = frame.pixels[layerId];
    const pixels = [];
    for (let y = area.top; y <= area.bottom; y++) {
      for (let x = area.left; x <= area.right; x++) {
        if (mask && !mask.has(y * width + x)) continue;
        const color = source[y * width + x];
        if (!color) continue;
        pixels.push({ x, y, color });
        bounds.left = Math.min(bounds.left, x);
        bounds.top = Math.min(bounds.top, y);
        bounds.right = Math.max(bounds.right, x);
        bounds.bottom = Math.max(bounds.bottom, y);
      }
    }
    if (pixels.length) layers.push({ layerId, pixels });
  }
  return layers.length ? { bounds, layers } : null;
}

function maskBounds(mask, width) {
  if (!mask.size) return null;
  const rectangle = { left: width, top: Infinity, right: -1, bottom: -1 };
  for (const index of mask) {
    const x = index % width, y = Math.floor(index / width);
    rectangle.left = Math.min(rectangle.left, x);
    rectangle.right = Math.max(rectangle.right, x);
    rectangle.top = Math.min(rectangle.top, y);
    rectangle.bottom = Math.max(rectangle.bottom, y);
  }
  return { rectangle, mask };
}

export function lassoSelection(points, width, height) {
  if (points.length < 3) return null;
  const mask = new Set();
  const edges = points.map((point, index) => [point, points[(index + 1) % points.length]]);
  const crossings = Array.from({ length: height }, () => []);
  for (const [start, end] of edges) {
    for (const [x, y] of linePoints(start, end)) mask.add(y * width + x);
    const [a, b] = start[1] <= end[1] ? [start, end] : [end, start];
    for (let y = a[1]; y < b[1]; y++) crossings[y].push(a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
  }
  crossings.forEach((row, y) => {
    row.sort((a, b) => a - b);
    for (let i = 0; i + 1 < row.length; i += 2) {
      for (let x = Math.ceil(row[i]); x <= Math.floor(row[i + 1]); x++) mask.add(y * width + x);
    }
  });
  return maskBounds(mask, width);
}

export function wandSelection(frame, layers, width, height, x, y) {
  function sample(index) {
    for (const id of layers) {
      const color = normalizedColor(frame.pixels[id][index]);
      if (color) return color;
    }
    return null;
  }
  const start = y * width + x;
  const color = sample(start);
  if (!color) return null;
  const mask = new Set([start]);
  const visited = new Set(mask);
  function visit(index) {
    if (visited.has(index)) return;
    visited.add(index);
    if (sample(index) === color) mask.add(index);
  }
  for (const index of mask) {
    if (index % width > 0) visit(index - 1);
    if (index % width < width - 1) visit(index + 1);
    if (index >= width) visit(index - width);
    if (index < (height - 1) * width) visit(index + width);
  }
  return maskBounds(mask, width);
}

export function moveSelectionArea(area, width, height, offset) {
  if (!area.mask) return { rectangle: moveSelectionRectangle(area.rectangle, width, height, offset) };
  const [dx, dy] = offset;
  const mask = new Set();
  for (const index of area.mask) {
    const x = index % width + dx, y = Math.floor(index / width) + dy;
    if (x >= 0 && x < width && y >= 0 && y < height) mask.add(y * width + x);
  }
  return maskBounds(mask, width);
}

export function selectionOffset(content, width, height, dx, dy) {
  const { bounds } = content;
  return [
    Math.max(-bounds.left, Math.min(width - 1 - bounds.right, dx)),
    Math.max(-bounds.top, Math.min(height - 1 - bounds.bottom, dy)),
  ];
}

export function moveSelectedPixels(frame, content, width, [dx, dy]) {
  const changes = clearSelectedPixels(frame, content, width);
  for (const { layerId, pixels } of content.layers) {
    for (const { x, y, color } of pixels) changes[layerId][(y + dy) * width + x + dx] = color;
  }
  return changes;
}

export function clearSelectedPixels(frame, content, width) {
  return Object.fromEntries(content.layers.map(({ layerId, pixels }) => {
    const result = frame.pixels[layerId].slice();
    for (const { x, y } of pixels) result[y * width + x] = null;
    return [layerId, result];
  }));
}

export function pasteSelectedPixels(frame, content, { w, h }, destinationLayer, target, preserveLayers) {
  const { bounds, layers } = content;
  const [dx, dy] = selectionOffset(content, w, h, target.left - bounds.left, target.top - bounds.top);
  const changes = {};
  for (const { layerId, pixels } of preserveLayers ? layers : [flattenSelection(content, destinationLayer)]) {
    const result = changes[layerId] ||= frame.pixels[layerId].slice();
    for (const { x, y, color } of pixels) {
      const px = x + dx, py = y + dy;
      if (px >= 0 && px < w && py >= 0 && py < h) result[py * w + px] = color;
    }
  }
  return { changes, rectangle: moveSelectionRectangle(bounds, w, h, [dx, dy]) };
}

function flattenSelection({ bounds, layers }, layerId) {
  if (layers.length === 1) return { layerId, pixels: layers[0].pixels };
  const canvas = document.createElement('canvas');
  canvas.width = bounds.right - bounds.left + 1;
  canvas.height = bounds.bottom - bounds.top + 1;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  for (const layer of [...layers].reverse()) {
    for (const { x, y, color } of layer.pixels) {
      context.fillStyle = color;
      context.fillRect(x - bounds.left, y - bounds.top, 1, 1);
    }
  }
  const rgba = context.getImageData(0, 0, canvas.width, canvas.height).data;
  const pixels = [];
  for (let i = 0; i < rgba.length; i += 4) {
    if (!rgba[i + 3]) continue;
    const color = '#' + Array.from(rgba.slice(i, i + (rgba[i + 3] === 255 ? 3 : 4)),
      value => value.toString(16).padStart(2, '0')).join('');
    pixels.push({ x: bounds.left + i / 4 % canvas.width, y: bounds.top + Math.floor(i / 4 / canvas.width), color });
  }
  return { layerId, pixels };
}

export function moveSelectionRectangle(rectangle, width, height, [dx, dy]) {
  return {
    left: Math.max(0, rectangle.left + dx), top: Math.max(0, rectangle.top + dy),
    right: Math.min(width - 1, rectangle.right + dx), bottom: Math.min(height - 1, rectangle.bottom + dy),
  };
}

