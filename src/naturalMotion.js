import { empty } from './studio';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const round = value => Math.sign(value) * Math.round(Math.abs(value));

// Find a consistent gap between the feet. Give the bottom rows more weight
// so a hand, shield, or cape higher up does not determine the split.
export function inferLegGuides(source, width, bounds) {
  const { left, right, top, bottom, height } = bounds;
  const center = left + Math.ceil(bounds.width / 2);
  const start = top + Math.max(1, Math.floor(height * .74));
  if (height < 3 || bounds.width < 3) return { legStart: Math.min(start, bottom), split: center };

  const scores = Array.from({ length: bounds.width }, () => 0);
  for (let y = bottom; y >= start; y--) {
    for (let x = left; x <= right; x++) {
      if (source[y * width + x]) scores[x - left] += y - start + 1;
    }
  }
  const total = scores.reduce((sum, value) => sum + value, 0);
  const peak = Math.max(...scores, 1);
  let before = 0;
  let split = center;
  let best = Infinity;
  for (let x = left + 1; x <= right; x++) {
    const index = x - left;
    before += scores[index - 1];
    if (Math.min(before, total - before) < total * .14) continue;
    const gap = Math.min(scores[index - 1], scores[index]) / peak;
    const balance = Math.abs(before / total - .5);
    const score = gap + balance * .55 + Math.abs(x - center) / bounds.width * .2;
    if (score < best) {
      best = score;
      split = x;
    }
  }
  return { legStart: start, split };
}

function cropRow(source, width, y, start, end) {
  while (start < end && !source[y * width + start]) start++;
  while (end > start && !source[y * width + end - 1]) end--;
  return { left: start, colors: source.slice(y * width + start, y * width + end) };
}

export function prepareGait(source, width, bounds, legStart, split) {
  if (legStart <= bounds.top || legStart > bounds.bottom || split <= bounds.left || split > bounds.right) return null;
  const { left, right, top, bottom } = bounds;
  const body = Array.from({ length: legStart - top }, (_, index) => cropRow(source, width, top + index, left, right + 1));
  const length = bottom - legStart + 1;
  const legs = [[left, split], [split, right + 1]].map(([start, end]) =>
    Array.from({ length }, (_, index) => cropRow(source, width, legStart + index, start, end)));
  if (!body.some(row => row.colors.length) || legs.some(leg => !leg.some(row => row.colors.length))) return null;
  const footRows = legs.map(leg => leg.findLastIndex(row => row.colors.length) + legStart);
  return { body, legs, footRows, legStart };
}

function footAt(time, stance) {
  if (time < stance) return { x: 1 - 2 * time / stance, lift: 0 };
  const swing = (time - stance) / (1 - stance);
  return { x: -Math.cos(swing * Math.PI), lift: Math.sin(swing * Math.PI) ** 1.3 };
}

function placeRow(pixels, width, row, y, dx) {
  if (!row.colors.length) return;
  const x = clamp(row.left + round(dx), 0, width - row.colors.length);
  row.colors.forEach((color, index) => {
    if (color) pixels[y * width + x + index] = color;
  });
}

export function naturalGait(width, height, bounds, motion, rig, phase, amount, direction) {
  const running = motion.id === 'run';
  const stance = running ? .4 : .62;
  const feet = [footAt(phase, stance), footAt((phase + .5) % 1, stance)];
  const bounce = Math.sin(phase * 2 * Math.PI - stance * Math.PI) ** 2;
  const bodyY = -Math.min(bounds.top, round(bounce * bounds.height * (running ? .085 : .045) * amount));
  const stride = Math.max(1, Math.min(bounds.width * motion.stride, (bounds.bottom - rig.legStart + 1) * .95) * amount);
  const lift = Math.max(1, bounds.height * motion.lift * amount);
  const sway = Math.sin(phase * 2 * Math.PI) * bounds.width * .024 * amount * direction;
  const lean = bounds.width * (running ? .085 : .035) * amount * direction;
  const pixels = empty(width, height);
  const order = feet[0].x > feet[1].x ? [1, 0] : [0, 1];

  for (const index of order) {
    const foot = feet[index];
    const last = rig.footRows[index];
    const top = Math.max(0, rig.legStart + bodyY);
    const bottom = Math.max(top, last - round(lift * foot.lift));
    const length = bottom - top + 1;
    for (let y = top; y <= bottom; y++) {
      const row = Math.floor((y - top + .5) * (last - rig.legStart + 1) / length);
      const bend = length === 1 ? 1 : (y - top) / (length - 1);
      const reach = (foot.x * stride * bend + Math.sin(bend * Math.PI) * foot.lift * stride * .2) * direction;
      placeRow(pixels, width, rig.legs[index][row], y, sway * (1 - bend) + reach);
    }
  }
  rig.body.forEach((row, index) => {
    const bend = 1 - index / rig.body.length;
    placeRow(pixels, width, row, bounds.top + bodyY + index, sway + lean * bend);
  });
  return pixels;
}

// The takeoff and landing share a floor anchor. Airborne samples follow a
// parabola so the sprite moves fastest near the ground.
export const JUMP_BEATS = [
  [0, -.08], [0, -.19], [0, .06], [.44, .09], [.75, .035],
  [.94, -.045], [1, -.065], [.94, -.045], [.75, .02],
  [.44, .08], [0, -.20], [0, -.09],
];

export function naturalJump(source, w, h, bounds, lift, stretch, amount) {
  const width = clamp(round(bounds.width * (1 - stretch * .52 * amount)), 1, w);
  const height = clamp(round(bounds.height * (1 + stretch * amount)), 1, h);
  const left = clamp(round((bounds.left + bounds.right + 1 - width) / 2), 0, w - width);
  const groundTop = Math.max(0, bounds.bottom + 1 - height);
  const rise = Math.min(groundTop, round(lift * bounds.height * .36 * amount));
  const pixels = empty(w, h);
  for (let y = 0; y < height; y++) {
    const sourceY = bounds.top + Math.floor((y + .5) * bounds.height / height);
    for (let x = 0; x < width; x++) {
      const sourceX = bounds.left + Math.floor((x + .5) * bounds.width / width);
      pixels[(groundTop - rise + y) * w + left + x] = source[sourceY * w + sourceX];
    }
  }
  return pixels;
}
