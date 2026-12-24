import { empty, id } from './studio';
import { COMBAT_MOTIONS, combatPose } from './combatMotion';
import { ACTION_MOTIONS, actionPose } from './actionMotion';
import { PROP_MOTIONS, propPose } from './propMotion';
import { inferLegGuides, JUMP_BEATS, naturalGait, naturalJump, prepareGait } from './naturalMotion';

export const MOTION_RECIPE_VERSION = 2;

export const MOTION_GROUPS = [
  ['movement', 'Movement'], ['combat', 'Combat'], ['actions', 'Actions'], ['effects', 'Effects'], ['props', 'Props'],
];
export const motionGroup = motion => motion.group || (motion.combat ? 'combat' : 'movement');

export const MOTIONS = [
  {
    id: 'walk', name: 'Walk', description: 'Planted steps and a gentle weight shift', aliases: 'walk|walking|stroll', stride: 0.13, lift: 0.10, bob: 0.045, fps: 12,
    poses: [[0, 0], [0.75, 0.65], [1, 1], [0.55, 0.4], [0, 0], [-0.75, -0.65], [-1, -1], [-0.55, -0.4]],
  },
  {
    id: 'run', name: 'Run', description: 'Forward lean and a brief airborne phase', aliases: 'run|running|sprint|sprinting|jog', stride: 0.23, lift: 0.19, bob: 0.10, fps: 16,
    poses: [[0, 0], [1, 1], [0.55, 0.65], [-1, -1], [-0.55, -0.65]],
  },
  {
    id: 'jump', name: 'Jump', description: 'Anticipation, an eased arc, and a soft landing', aliases: 'jump|jumping|hop', rise: 0.3, fps: 14,
    poses: [[0, 0], [0, 1], [0.55, 0], [0.92, 0], [1, 0], [0.67, 0], [0.26, 0], [0, 0.6]],
  },
  {
    id: 'idle', name: 'Idle bob', description: 'A gentle lift', aliases: 'idle bob|idle|breathing', distance: [0, 0.06],
    poses: [[0, 0], [0, -1], [0, -1], [0, 0]],
  },
  {
    id: 'hover', name: 'Hover', description: 'Float and drift', aliases: 'hover|hovering|float|floating', distance: [0.09, 0.16],
    poses: [[0, 0], [0.4, -0.4], [1, -0.8], [0.4, -1], [-0.4, -0.8], [-1, -0.6], [-0.4, -0.2]],
  },
  {
    id: 'wiggle', name: 'Wiggle', description: 'A side-to-side shuffle', distance: [0.08, 0],
    poses: [[0, 0], [-1, 0], [0, 0], [1, 0], [0, 0]],
  },
  {
    id: 'dash', name: 'Dash', description: 'A quick burst and return', aliases: 'dash|dashing|lunge', directional: true, distance: [0.3, 0.04],
    poses: [[0, 0], [-0.3, 0], [0.25, -1], [1, -1], [0.8, 0], [0.25, 0]],
  },
  ...COMBAT_MOTIONS,
  ...ACTION_MOTIONS,
  ...PROP_MOTIONS,
];

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const round = value => Math.sign(value) * Math.round(Math.abs(value));

export function motionBounds(project, frame, layer) {
  if (!layer.visible) return null;
  const { w, h } = project;
  let left = w;
  let right = -1;
  let top = h;
  let bottom = -1;
  frame.pixels[layer.id].forEach((color, index) => {
    if (!color) return;
    const x = index % w;
    const y = Math.floor(index / w);
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  });
  return right < 0 ? null : { left, right, top, bottom, width: right - left + 1, height: bottom - top + 1 };
}

export function guessLegGuides(project, frame, layer, bounds, version = MOTION_RECIPE_VERSION) {
  if (!bounds) return { legStart: 0, split: 0 };
  if (version === MOTION_RECIPE_VERSION) return inferLegGuides(frame.pixels[layer.id], project.w, bounds);
  const start = bounds.top + Math.max(1, Math.floor(bounds.height * 0.73));
  const center = bounds.left + Math.ceil(bounds.width / 2);
  const source = frame.pixels[layer.id];
  let left = project.w;
  let right = -1;
  for (let y = bounds.bottom; y > bounds.top; y--) {
    for (let x = bounds.left; x <= bounds.right; x++) {
      if (!source[y * project.w + x]) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
    }
    if (y <= start && left < right) return { legStart: y, split: clamp(center, left + 1, right) };
  }
  return { legStart: start, split: center };
}

function translatePose(source, w, h, bounds, motion, pose, amount, direction) {
  const [xTravel, yTravel] = motion.distance;
  const [xPhase, yPhase] = pose;
  const dx = clamp(round(xPhase * Math.max(1, bounds.width * xTravel * amount)) * direction, -bounds.left, w - 1 - bounds.right);
  const dy = clamp(round(yPhase * Math.max(1, bounds.height * yTravel * amount)), -bounds.top, h - 1 - bounds.bottom);
  const pixels = empty(w, h);
  source.forEach((color, index) => {
    if (color) pixels[(Math.floor(index / w) + dy) * w + index % w + dx] = color;
  });
  return pixels;
}

function jumpPose(source, w, h, bounds, motion, [lift, crouch], amount) {
  const squash = Math.min(bounds.height - 1, round(crouch * Math.max(1, bounds.height * 0.15 * amount)));
  const height = bounds.height - squash;
  const rise = Math.min(bounds.top + squash, round(lift * Math.max(1, bounds.height * motion.rise * amount)));
  const top = bounds.bottom + 1 - height - rise;
  const pixels = empty(w, h);
  for (let row = 0; row < height; row++) {
    const originalY = bounds.top + Math.floor((row + 0.5) * bounds.height / height);
    for (let x = bounds.left; x <= bounds.right; x++)
      pixels[(top + row) * w + x] = source[originalY * w + x];
  }
  return pixels;
}

function splitGait(source, w, legStart, split) {
  const torso = [];
  const left = [];
  const right = [];
  source.forEach((color, index) => {
    if (!color) return;
    const x = index % w;
    const y = Math.floor(index / w);
    const region = y < legStart ? torso : x < split ? left : right;
    region.push({ x, y, color });
  });
  return torso.length && left.length && right.length ? { torso, left, right } : null;
}

function gaitPose(w, h, bounds, motion, [stridePhase, liftPhase], amount, parts, legStart) {
  const pixels = empty(w, h);
  const swingSide = liftPhase >= 0 ? 1 : -1;
  const stride = Math.max(1, bounds.width * motion.stride * amount);
  const lift = Math.max(1, bounds.height * motion.lift * amount);
  const bodyY = -Math.min(bounds.top, round(Math.abs(liftPhase) * Math.max(1, bounds.height * motion.bob * amount)));
  const legLength = bounds.bottom - legStart + 1;
  // Paint the planted leg first so the swinging foot can cross in front of it.
  for (const side of [-swingSide, swingSide]) {
    const leg = side < 0 ? parts.left : parts.right;
    const legLeft = leg.reduce((min, point) => Math.min(min, point.x), w);
    const legRight = leg.reduce((max, point) => Math.max(max, point.x), -1);
    const sweep = clamp(round(side * stridePhase * stride), -legLeft, w - 1 - legRight);
    const footY = side === swingSide ? -Math.min(legLength - 1, round(Math.abs(liftPhase) * lift)) : 0;
    for (const { x, y, color } of leg) {
      const weight = legLength === 1 ? 1 : (y - legStart) / (legLength - 1);
      const nextX = x + round(sweep * weight);
      const nextY = y + round(bodyY * (1 - weight) + footY * weight);
      pixels[nextY * w + nextX] = color;
    }
  }
  for (const { x, y, color } of parts.torso) pixels[(y + bodyY) * w + x] = color;
  return pixels;
}

export function makeMotion(project, frame, layer, motion, bounds, { legStart, split, amount, direction = 1, version = MOTION_RECIPE_VERSION }) {
  if (!bounds) return null;
  const { w, h } = project;
  const source = frame.pixels[layer.id];
  const refined = version === MOTION_RECIPE_VERSION;
  const newGait = refined && motion.stride;
  const newJump = refined && motion.id === 'jump';
  const withPixels = pixels => ({ id: id(), opacity: frame.opacity, pixels: { ...frame.pixels, [layer.id]: pixels } });
  const changed = frames => frames.some(item => item.pixels[layer.id].some((color, index) => color !== source[index]));

  if (newGait) {
    const rig = prepareGait(source, w, bounds, legStart, split);
    if (!rig) return null;
    const count = motion.id === 'run' ? 10 : 12;
    // Sample the middle of each interval to catch the brief airborne pose.
    const frames = Array.from({ length: count }, (_, index) =>
      withPixels(naturalGait(w, h, bounds, motion, rig, (index + .5) / count, amount, direction)));
    const first = frames[0].pixels[layer.id];
    return frames.some(item => item.pixels[layer.id].some((color, index) => color !== first[index])) ? frames : null;
  }
  if (newJump) {
    const frames = JUMP_BEATS.map(([lift, stretch]) =>
      withPixels(naturalJump(source, w, h, bounds, lift, stretch, amount)));
    return changed(frames) ? [frame, ...frames] : null;
  }
  const parts = motion.stride ? splitGait(source, w, legStart, split) : null;
  if (motion.stride && !parts) return null;

  const returnsToSource = refined && motion.combat && motion.poses.at(-1).every(value => value === 0);
  const frames = motion.poses.slice(1, returnsToSource ? -1 : undefined).map((pose, index) => {
    let pixels;
    if (motion.combat) pixels = combatPose(source, w, h, bounds, motion, pose, amount, direction, refined);
    else if (motion.propEffect) pixels = propPose(source, w, h, bounds, motion.propEffect, pose, amount, direction);
    else if (motion.group) pixels = actionPose(source, w, h, bounds, motion, pose, amount, direction, index + 1);
    else if (parts) pixels = gaitPose(w, h, bounds, motion, pose, amount, parts, legStart);
    else if (motion.id === 'jump') pixels = jumpPose(source, w, h, bounds, motion, pose, amount);
    else pixels = translatePose(source, w, h, bounds, motion, pose, amount, direction);
    return withPixels(pixels);
  });

  if (!changed(frames)) return null;
  return motion.sourceLast ? [...frames, frame] : [frame, ...frames];
}

export function timeMotionFrames(frames, motion, fps) {
  const jumpTiming = [1.6, .85, 1.1, .55, .75, .85, .9, 1, .9, .75, .65, 1.15, .9];
  return frames.map(({ delayMs, ...frame }, index) => {
    if (motion.id !== 'jump' && !motion.combat) return delayMs === undefined ? frames[index] : frame;
    const effect = motion.poses[index]?.[3] || 0;
    const attackTiming = index === 0 ? 1.8 : index === frames.length - 1 ? 1.25 :
      effect === 0 ? 1.08 : effect % 3 === 1 ? .55 : effect % 3 === 2 ? .85 : .72;
    const weight = motion.id === 'jump' ? (jumpTiming[index] ?? 1) : attackTiming;
    return { ...frame, delayMs: Math.max(20, Math.round(1000 * weight / fps)) };
  });
}
