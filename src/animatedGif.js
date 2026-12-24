import { GIFEncoder, applyPalette, quantize } from 'gifenc';
import { decompressFrame, parseGIF } from 'gifuct-js';
import { MAX_CANVAS_SIZE } from './canvasGeometry';
import { MAX_SHEET_FRAMES, pixelsFromImageData } from './spriteSheet';
import { activeAnimation, frameDuration, id, makeProject, paintFrame } from './studio';

const MAX_GIF_BYTES = 16 * 1024 * 1024;
const yieldToEditor = () => new Promise(resolve => setTimeout(resolve, 0));

export async function importAnimatedGif(file) {
  if (file.size > MAX_GIF_BYTES) throw new Error('Choose a GIF smaller than 16 MB.');
  const gif = parseGIF(await file.arrayBuffer());
  if (gif.header.signature !== 'GIF' || !['87a', '89a'].includes(gif.header.version))
    throw new Error('This file is not a valid GIF.');
  const { width: w, height: h, backgroundColorIndex } = gif.lsd;
  if (!w || !h || w > MAX_CANVAS_SIZE || h > MAX_CANVAS_SIZE)
    throw new Error('Choose a GIF up to ' + MAX_CANVAS_SIZE + ' × ' + MAX_CANVAS_SIZE + ' pixels.');
  const images = gif.frames.filter(item => item.image);
  if (!images.length) throw new Error('This GIF has no image frames.');
  if (images.length > MAX_SHEET_FRAMES) throw new Error('Choose a GIF with ' + MAX_SHEET_FRAMES + ' frames or fewer.');
  const project = makeProject('Blank', w, h);
  project.name = file.name.replace(/\.gif$/i, '');
  const layerId = project.layers[0].id;
  const clip = activeAnimation(project);
  clip.name = 'GIF animation';
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  const patchCanvas = document.createElement('canvas');
  const patchContext = patchCanvas.getContext('2d');
  const background = gif.gct?.[backgroundColorIndex];

  function restoreBackground(x, y, width, height, transparent) {
    context.clearRect(x, y, width, height);
    if (background && !transparent) {
      context.fillStyle = 'rgb(' + background.join(',') + ')';
      context.fillRect(x, y, width, height);
    }
  }

  const transparent = Boolean(images[0].gce?.extras.transparentColorGiven);
  restoreBackground(0, 0, w, h, transparent);
  const frames = [];
  let duration = 0;
  for (const [index, image] of images.entries()) {
    const { left, top, width, height } = image.image.descriptor;
    if (!width || !height || width > MAX_CANVAS_SIZE || height > MAX_CANVAS_SIZE)
      throw new Error('This GIF contains a frame that is too large.');
    const { patch, disposalType, transparentIndex } = decompressFrame(image, gif.gct, true);
    const previous = disposalType === 3 ? context.getImageData(0, 0, w, h) : null;
    patchCanvas.width = width;
    patchCanvas.height = height;
    patchContext.putImageData(new ImageData(patch, width, height), 0, 0);
    context.drawImage(patchCanvas, left, top);
    // Browsers use a visible delay for zero- and one-centisecond GIF frames.
    const delayMs = image.gce?.delay > 1 ? image.gce.delay * 10 : 100;
    duration += delayMs;
    frames.push({
      id: id(),
      delayMs, pixels: { [layerId]: pixelsFromImageData(context.getImageData(0, 0, w, h).data) },
    });
    if (previous) context.putImageData(previous, 0, 0);
    else if (disposalType === 2) restoreBackground(left, top, width, height, transparentIndex !== undefined);
    if ((index + 1) % 12 === 0) await yieldToEditor();
  }
  clip.frames = frames;
  clip.fps = Math.max(1, Math.min(30, Math.round(1000 * frames.length / duration)));
  return project;
}

function indexPixels(rgba) {
  const indices = new Uint8Array(rgba.length / 4);
  const palette = [[0, 0, 0]];
  const byColor = new Map();
  for (let offset = 0; offset < rgba.length; offset += 4) {
    if (rgba[offset + 3] < 128) continue;
    const r = rgba[offset], g = rgba[offset + 1], b = rgba[offset + 2];
    const key = (r << 16) | (g << 8) | b;
    if (!byColor.has(key)) {
      if (palette.length === 256) {
        const opaque = new Uint8Array(rgba.length);
        let length = 0;
        for (let i = 0; i < rgba.length; i += 4) {
          if (rgba[i + 3] < 128) continue;
          opaque.set(rgba.subarray(i, i + 4), length);
          length += 4;
        }
        const colors = quantize(opaque.subarray(0, length), 255);
        const mapped = applyPalette(rgba, colors);
        for (let i = 0; i < mapped.length; i++) indices[i] = rgba[i * 4 + 3] >= 128 ? mapped[i] + 1 : 0;
        return { indices, palette: [[0, 0, 0], ...colors] };
      }
      byColor.set(key, palette.length);
      palette.push([r, g, b]);
    }
    indices[offset / 4] = byColor.get(key);
  }
  return { indices, palette };
}

export async function exportAnimatedGif(project, { frames, fps }, { loop, environment }) {
  const { w, h } = project;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  const gif = GIFEncoder();
  let time = 0;
  for (const [index, frame] of frames.entries()) {
    context.clearRect(0, 0, w, h);
    paintFrame(context, project, frame, { environment, time });
    const { indices, palette } = indexPixels(context.getImageData(0, 0, w, h).data);
    const delay = frameDuration(frame, fps);
    // Round cumulative time so fixed FPS stays accurate over a loop.
    const roundedDelay = (Math.round((time + delay) / 10) - Math.round(time / 10)) * 10;
    gif.writeFrame(indices, w, h, { palette, repeat: loop ? 0 : -1, delay: roundedDelay, transparent: true, dispose: 2 });
    time += delay;
    if ((index + 1) % 12 === 0) await yieldToEditor();
  }
  gif.finish();
  return new Blob([gif.bytes()], { type: 'image/gif' });
}
