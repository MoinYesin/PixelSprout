import { paintEnvironment } from './environment';
import { MAX_CANVAS_SIZE } from './canvasGeometry';

export const PALETTE = [
  '#171b26', '#303849', '#536078', '#8b98ae', '#c4ccda', '#edf2f7', '#fff6d8', '#f8cc91',
  '#4b7d3e', '#68a649', '#a8ec72', '#d5fc9a', '#32a69b', '#68d9d1', '#5596e6', '#8881ef',
  '#743e81', '#b65c95', '#ea7ba5', '#f16954', '#fd9961', '#f5cd58', '#a56548', '#693e35',
];

export const id = () => Math.random().toString(36).slice(2, 10);
export const empty = (w, h) => Array(w * h).fill(null);

export function makeFrame(w, h, layers) {
  return { id: id(), pixels: Object.fromEntries(layers.map(layer => [layer.id, empty(w, h)])) };
}

export function makeAnimation(name, frames, fps = 8) {
  return { id: id(), name, frames, fps };
}

export function frameDuration(frame, fps) {
  return frame.delayMs ?? 1000 / fps;
}

export function activeAnimation(project) {
  return project.animations.find(animation => animation.id === project.activeAnimationId);
}

export function changeAnimation(project, animationId, changes) {
  return {
    ...project,
    animations: project.animations.map(animation => animation.id === animationId ? { ...animation, ...changes } : animation),
  };
}

export function mapProjectFrames(project, mapFrame) {
  return project.animations.map(animation => ({ ...animation, frames: animation.frames.map(mapFrame) }));
}

function art(kind, phase) {
  const pixels = empty(32, 32);
  const outline = '#182a2c';
  const dark = '#326449';
  const green = '#61a951';
  const bright = '#a8ec72';
  const light = '#d6fa9a';
  const cream = '#fff2c3';
  const red = '#e9644c';
  const highRed = '#ff9a60';
  const dy = (kind === 'Knight' ? [0, 0, -1, 0] : [0, -1, -2, -1])[phase];
  const box = (x, y, w, h, color) => {
    for (let j = y + dy; j < y + dy + h; j++)
      for (let i = x; i < x + w; i++) pixels[j * 32 + i] = color;
  };
  if (kind === 'Knight') {
    const ink = '#202438';
    const shade = '#455475';
    const steel = '#7789ad';
    const silver = '#b3c6df';
    const gleam = '#eaf3fa';
    const gold = '#f6ce75';
    const bronze = '#a87346';
    const crimson = '#9c3b59';
    const coral = '#ef6573';
    const plume = phase % 2;

    // Plume and cape.
    box(10, 4 + plume, 8, 3, ink); box(14, 3 + plume, 7, 3, ink);
    box(19, 4 + plume, 4, 4, ink); box(14, 6, 7, 3, ink);
    box(12, 5 + plume, 6, 1, crimson); box(15, 4 + plume, 5, 2, coral);
    box(18, 5 + plume, 4, 2, coral); box(18, 7, 3, 1, crimson);
    box(8, 18, 15, 9, ink); box(6, 23, 14, 5, ink);
    box(8, 21, 12, 5, crimson); box(7, 25, 10, 2, crimson);
    box(9, 21, 3, 4, coral);

    // Boots, armor, belt, and sword hand.
    box(10, 24, 6, 5, ink); box(17, 24, 7, 5, ink);
    box(11, 26, 4, 2, steel); box(18, 26, 5, 2, shade);
    box(11, 27, 3, 1, silver); box(20, 27, 3, 1, steel);
    box(10, 18, 13, 7, ink); box(11, 19, 11, 5, shade);
    box(13, 19, 7, 3, steel); box(13, 19, 2, 2, silver);
    box(12, 23, 9, 1, bronze); box(16, 22, 3, 2, gold);
    box(21, 19, 5, 4, ink); box(22, 20, 3, 2, silver);

    // Rounded helmet with a dark visor and warm eye slits.
    box(12, 7, 8, 2, ink); box(10, 8, 12, 3, ink);
    box(8, 10, 16, 7, ink); box(9, 17, 14, 3, ink);
    box(11, 9, 10, 8, steel); box(9, 11, 14, 5, steel);
    box(10, 16, 12, 3, shade); box(10, 11, 3, 6, silver);
    box(12, 9, 7, 2, silver); box(13, 8, 6, 1, gleam);
    box(11, 10, 3, 1, gleam); box(10, 12, 2, 2, gleam);
    box(13, 12, 10, 4, ink); box(14, 16, 8, 1, ink);
    box(14, 13, 2, 1, gold); box(19, 13, 3, 1, gold);
    box(12, 17, 2, 1, silver); box(16, 17, 1, 1, steel);

    // Shield and upright blade.
    box(5, 18, 7, 2, ink); box(4, 19, 9, 6, ink); box(6, 25, 5, 2, ink);
    box(5, 20, 7, 5, bronze); box(6, 19, 5, 5, gold);
    box(6, 20, 5, 4, shade); box(8, 20, 1, 5, gold); box(7, 21, 3, 1, gold);
    box(7, 25, 3, 1, bronze);
    box(26, 9, 2, 2, ink); box(25, 11, 4, 8, ink); box(24, 18, 6, 3, ink);
    box(26, 10, 1, 8, gleam); box(27, 11, 1, 7, silver);
    box(25, 19, 4, 1, gold); box(26, 20, 2, 4, ink); box(26, 21, 1, 2, bronze);
    return pixels;
  }
  if (kind === 'Star') {
    const shape = [
      '.........##.........', '........####........', '........####........',
      '.......######.......', '.......######.......', '####################',
      '.##################.', '..################..', '...##############...',
      '....############....', '....############....', '...##############...',
      '...##############...', '..######....######..', '..####........####..',
      '..##............##..',
    ];
    shape.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch === '.') return;
      const edge = row[x - 1] !== '#' || row[x + 1] !== '#' || shape[y - 1]?.[x] !== '#' || shape[y + 1]?.[x] !== '#';
      box(x + 6, y + 7, 1, 1, edge ? '#693e35' : y > 10 ? '#fd9961' : '#f5cd58');
    }));
    box(12, 14, 2, 3, outline);
    box(18, 14, 2, 3, outline);
    box(15, 18, 2, 1, outline);
    return pixels;
  }
  if (kind === 'Slime') {
    box(10, 11, 12, 2, outline); box(7, 13, 18, 3, outline);
    box(5, 16, 22, 9, outline); box(7, 25, 18, 2, outline);
    box(10, 13, 12, 3, '#68d9d1'); box(8, 15, 16, 3, '#68d9d1');
    box(7, 17, 18, 7, '#32a69b'); box(8, 23, 16, 2, '#28796f');
    box(8, 17, 16, 4, '#68d9d1'); box(10, 15, 4, 1, '#e7fff2');
    box(11, 19, 2, 3, outline); box(19, 19, 2, 3, outline); box(15, 22, 2, 1, outline);
    return pixels;
  }

  // Boots, body, and the trailing scarf sit behind the head.
  box(9, 24, 7, 5, outline); box(17, 24, 7, 5, outline);
  box(8, 27, 7, 2, outline); box(19, 27, 6, 2, outline);
  box(10, 26, 5, 2, dark); box(19, 26, 4, 2, dark);
  box(11, 20, 11, 7, outline); box(9, 22, 15, 4, outline);
  box(11, 22, 11, 3, green); box(13, 23, 7, 3, bright);
  box(11, 24, 2, 2, dark); box(20, 24, 2, 2, dark);
  box(14, 24, 5, 2, '#b9d873');

  const tail = phase % 2;
  box(21, 17, 5, 5, outline); box(24, 18 + tail, 5, 4, outline);
  box(27, 17 + tail, 3, 4, outline); box(23, 19, 3, 2, red);
  box(25, 19 + tail, 3, 2, red); box(28, 18 + tail, 1, 2, highRed);
  box(10, 19, 13, 4, outline); box(11, 20, 11, 2, red);
  box(12, 20, 7, 1, highRed); box(20, 20, 2, 3, '#b44338');

  // Broad cheeks, rounded eye ridges, and a one-pixel smile.
  box(7, 5, 6, 2, outline); box(19, 5, 6, 2, outline);
  box(6, 7, 8, 5, outline); box(18, 7, 8, 5, outline);
  box(5, 10, 22, 8, outline); box(6, 18, 20, 2, outline);
  box(8, 20, 16, 1, outline);
  box(8, 6, 4, 2, bright); box(20, 6, 4, 2, bright);
  box(7, 8, 6, 5, green); box(19, 8, 6, 5, green);
  box(7, 11, 18, 7, green); box(6, 13, 20, 3, green);
  box(8, 10, 16, 6, bright); box(7, 13, 18, 3, bright);
  box(8, 16, 16, 2, '#88cb5e'); box(9, 18, 14, 1, green);
  box(8, 7, 4, 1, light); box(20, 7, 4, 1, light);
  box(8, 8, 4, 4, cream); box(20, 8, 4, 4, cream);
  box(10, 9, 2, 3, outline); box(20, 9, 2, 3, outline);
  box(8, 14, 2, 1, '#e9ad83'); box(22, 14, 2, 1, '#e9ad83');
  box(12, 15, 1, 1, dark); box(19, 15, 1, 1, dark);
  box(13, 16, 6, 1, dark);
  return pixels;
}

export function makeProject(kind = 'Knight', w = 32, h = 32) {
  const isBlank = kind === 'Blank';
  const layers = [{ id: id(), name: isBlank ? 'Layer 1' : 'Sprite', visible: true }];
  if (!isBlank) layers.push({ id: id(), name: 'Shadow', visible: true });
  const frames = Array.from({ length: isBlank ? 1 : 4 }, (_, phase) => {
    const frame = makeFrame(w, h, layers);
    if (!isBlank) {
      frame.pixels[layers[0].id] = art(kind, phase);
      const shadow = frame.pixels[layers[1].id];
      for (let x = 8; x < 24; x++) shadow[29 * w + x] = '#313c43';
      for (let x = 10; x < 22; x++) shadow[30 * w + x] = '#263239';
    }
    return frame;
  });
  const animation = makeAnimation(isBlank ? 'Animation 1' : kind === 'Knight' ? 'Idle' : 'Bounce', frames);
  const name = { Knight: 'Tiny Knight', Frog: 'Frog Adventurer', Blank: 'Untitled Sprite' }[kind] || kind + ' Bounce';
  return { name, w, h, layers, animations: [animation], activeAnimationId: animation.id };
}

function paintFrameLayers(context, project, frame, offsetX, offsetY) {
  for (const layer of [...project.layers].reverse()) {
    if (!layer.visible) continue;
    context.globalAlpha = layer.opacity ?? 1;
    frame.pixels[layer.id]?.forEach((color, index) => {
      if (!color) return;
      context.fillStyle = color;
      context.fillRect(offsetX + index % project.w, offsetY + Math.floor(index / project.w), 1, 1);
    });
  }
  context.globalAlpha = 1;
}

let frameCanvas;

export function paintFrame(context, project, frame, {
  offsetX = 0, offsetY = 0, environment = false, time = 0, respectFrameOpacity = true,
} = {}) {
  if (!frame) return;
  const { w, h } = project;
  if (environment) paintEnvironment(context, w, h, project.environment, offsetX, offsetY, time);
  const opacity = respectFrameOpacity ? frame.opacity ?? 1 : 1;
  if (!opacity) return;
  if (opacity === 1) {
    paintFrameLayers(context, project, frame, offsetX, offsetY);
    return;
  }
  frameCanvas ||= document.createElement('canvas');
  if (frameCanvas.width !== w) frameCanvas.width = w;
  if (frameCanvas.height !== h) frameCanvas.height = h;
  const staging = frameCanvas.getContext('2d');
  staging.clearRect(0, 0, w, h);
  paintFrameLayers(staging, project, frame, 0, 0);
  context.globalAlpha = opacity;
  context.drawImage(frameCanvas, offsetX, offsetY);
  context.globalAlpha = 1;
}

let onionCanvas;

export function renderFrame(canvas, project, frame, previous, environment = false, time = 0, next) {
  if (!canvas) return;
  const context = canvas.getContext('2d');
  context.clearRect(0, 0, project.w, project.h);
  if (environment && project.environment?.visible !== false) paintEnvironment(context, project.w, project.h, project.environment, 0, 0, time);
  function ghost(neighbor, tint) {
    if (!neighbor) return;
    onionCanvas ||= document.createElement('canvas');
    if (onionCanvas.width !== project.w) onionCanvas.width = project.w;
    if (onionCanvas.height !== project.h) onionCanvas.height = project.h;
    const ghostContext = onionCanvas.getContext('2d');
    ghostContext.clearRect(0, 0, project.w, project.h);
    paintFrame(ghostContext, project, neighbor);
    ghostContext.globalCompositeOperation = 'source-in';
    ghostContext.fillStyle = tint;
    ghostContext.fillRect(0, 0, project.w, project.h);
    ghostContext.globalCompositeOperation = 'source-over';
    context.globalAlpha = .34;
    context.drawImage(onionCanvas, 0, 0);
    context.globalAlpha = 1;
  }
  ghost(previous, '#ff985e');
  ghost(next, '#69baff');
  paintFrame(context, project, frame);
}

export function linePoints(from, to) {
  const points = [];
  let [x, y] = from;
  const [targetX, targetY] = to;
  const dx = Math.abs(targetX - x);
  const dy = -Math.abs(targetY - y);
  let error = dx + dy;
  while (true) {
    points.push([x, y]);
    if (x === targetX && y === targetY) return points;
    const twiceError = 2 * error;
    if (twiceError >= dy) { error += dy; x += x < targetX ? 1 : -1; }
    if (twiceError <= dx) { error += dx; y += y < targetY ? 1 : -1; }
  }
}

export function flood(pixels, w, h, x, y, color) {
  const seed = y * w + x;
  const old = pixels[seed];
  if (old === color) return;
  const pending = [seed];
  pixels[seed] = color;
  while (pending.length) {
    const index = pending.pop();
    const col = index % w;
    const neighbors = [col > 0 ? index - 1 : -1, col < w - 1 ? index + 1 : -1, index - w, index + w];
    for (const neighbor of neighbors) {
      if (neighbor >= 0 && neighbor < w * h && pixels[neighbor] === old) {
        pixels[neighbor] = color;
        pending.push(neighbor);
      }
    }
  }
}

export function readProject(project) {
  if (!project || typeof project.name !== 'string' ||
      ![project.w, project.h].every(n => Number.isInteger(n) && n > 0 && n <= MAX_CANVAS_SIZE) ||
      !Array.isArray(project.layers) || !project.layers.length) return null;
  if (!project.layers.every(layer => layer && typeof layer.id === 'string' &&
    typeof layer.name === 'string' && typeof layer.visible === 'boolean' &&
    (layer.opacity === undefined || (Number.isFinite(layer.opacity) && layer.opacity >= 0 && layer.opacity <= 1)))) return null;
  if (new Set(project.layers.map(layer => layer.id)).size !== project.layers.length) return null;

  const { frames, fps, ...projectFields } = project;
  if (project.animations === undefined && !Number.isInteger(fps)) return null;
  const animations = project.animations === undefined ? [makeAnimation('Animation 1', frames, fps)] : project.animations;
  if (!Array.isArray(animations) || !animations.length ||
      new Set(animations.map(animation => animation?.id)).size !== animations.length) return null;
  const validAnimations = animations.every(animation => {
    if (!animation || typeof animation.id !== 'string' || typeof animation.name !== 'string' ||
        !Number.isInteger(animation.fps) || animation.fps < 1 || animation.fps > 30 ||
        !Array.isArray(animation.frames) || !animation.frames.length ||
        new Set(animation.frames.map(frame => frame?.id)).size !== animation.frames.length) return false;
    return animation.frames.every(frame => frame && typeof frame.id === 'string' && frame.pixels &&
      (frame.opacity === undefined || (Number.isFinite(frame.opacity) && frame.opacity >= 0 && frame.opacity <= 1)) &&
      (frame.delayMs === undefined || (Number.isInteger(frame.delayMs) && frame.delayMs >= 20 && frame.delayMs <= 655350)) &&
      project.layers.every(layer => {
        const pixels = frame.pixels[layer.id];
        return Array.isArray(pixels) && pixels.length === project.w * project.h &&
          pixels.every(color => color === null || (typeof color === 'string' &&
            (/^#[a-f\d]{6}$/i.test(color) || /^#[a-f\d]{8}$/i.test(color))));
      }));
  });
  if (!validAnimations) return null;
  const activeAnimationId = animations.some(animation => animation.id === project.activeAnimationId)
    ? project.activeAnimationId : animations[0].id;
  return { ...projectFields, animations, activeAnimationId };
}
