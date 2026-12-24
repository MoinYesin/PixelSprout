import { activeAnimation, id, makeAnimation, makeProject } from './studio';
import { MOTIONS, MOTION_RECIPE_VERSION, guessLegGuides, makeMotion, motionBounds, timeMotionFrames } from './motion';
import { planAnimations } from './animationPlan';
import { designedAppearance, makeDesignedSprite } from './spriteGeneration';
import { MAX_CANVAS_SIZE, transformPixels } from './canvasGeometry';

const SIZE = 32;
const REST_Y = 27;
const MAX_SPRITE_SIZE = 24;

const GLIDING_GAITS = {
  walk: {
    distance: [0.075, 0.065],
    poses: [[0, 0], [0.55, -0.5], [1, -1], [0.55, -0.5], [0, 0], [-0.55, -0.5], [-1, -1], [-0.55, -0.5]],
  },
  run: {
    distance: [0.15, 0.17],
    poses: [[0, 0], [1, -0.8], [0.55, -1], [-1, -0.8], [-0.55, -1], [0, -0.35]],
  },
};

function positionSourceSprite(source, facingLeft, savedPosition) {
  const frame = activeAnimation(source).frames[0];
  const layer = source.layers[0];
  const bounds = motionBounds(source, frame, layer);
  if (!bounds) throw new Error('The generated character has no visible pixels.');

  const project = makeProject('Blank', SIZE, SIZE);
  project.name = source.name;
  project.layers = source.layers.map(layer => ({ ...layer }));

  const positionedFrame = activeAnimation(project).frames[0];
  const longestSide = Math.max(bounds.width, bounds.height);
  const fit = MAX_SPRITE_SIZE / longestSide;
  const scale = savedPosition?.scale ?? (fit >= 1 ? Math.min(2, Math.floor(fit)) : fit);
  const width = Math.max(1, Math.round(bounds.width * scale));
  const height = Math.max(1, Math.round(bounds.height * scale));
  const left = savedPosition?.left ?? Math.floor((SIZE - width) / 2);
  const top = savedPosition?.top ?? (REST_Y + 1 - height);
  const originX = savedPosition?.originX ?? (facingLeft ? bounds.right : bounds.left);
  const originY = savedPosition?.originY ?? bounds.top;

  positionedFrame.pixels = Object.fromEntries(source.layers.map(item => {
    const input = frame.pixels[item.id];
    const pixels = Array.from({ length: SIZE * SIZE }, (_, index) => {
      const column = Math.floor((index % SIZE - left + .5) / scale);
      const row = Math.floor((Math.floor(index / SIZE) - top + .5) / scale);
      const inputX = facingLeft ? originX - column : originX + column;
      const inputY = originY + row;
      return inputX >= 0 && inputX < source.w && inputY >= 0 && inputY < source.h ? input[inputY * source.w + inputX] : null;
    });
    return [item.id, pixels];
  }));
  return { project, position: { scale, left, top, originX, originY } };
}

function posedFrames(project, frame, layer, motion, floats, settings) {
  const bounds = motionBounds(project, frame, layer);
  if (!bounds) return null;
  const guides = guessLegGuides(project, frame, layer, bounds, settings.version);
  const options = { ...guides, ...settings };
  const gait = GLIDING_GAITS[motion.id];
  const posed = floats && gait && settings.legStart === undefined ? null : makeMotion(project, frame, layer, motion, bounds, options);
  return posed || (gait && makeMotion(project, frame, layer, gait, bounds, options));
}

function floatingDesign(design) {
  return ['Ghost', 'Slime', 'Bat', 'Star'].includes(designedAppearance(design).kind) ||
    /\b(floating|hovering)\b/i.test(design.description || '');
}

export function makeCharacterProject(source, description, packId, options = {}) {
  const facingLeft = options.facingLeft ?? /\b(fac(?:e|es|ing) left|left[- ]facing|looking left)\b/i.test(description);
  const { project, position } = positionSourceSprite(source, facingLeft);
  const layer = project.layers[0];
  const frame = activeAnimation(project).frames[0];
  const direction = facingLeft ? -1 : 1;
  const character = source.characterDesign && { design: source.characterDesign, position, facingLeft, layerId: layer.id };
  const floats = floatingDesign(character?.design || { description });

  const animationPlan = options.animations ?? planAnimations(description, packId).animations;
  const animations = animationPlan.map(({ name, motion, fps }) => {
    const settings = { amount: 1, direction, version: MOTION_RECIPE_VERSION };
    const frames = posedFrames(project, frame, layer, motion, floats, settings);
    if (!frames) throw new Error('Could not generate ' + name + ' for this character.');
    const linkedFrames = frames.map((item, index) => {
      const next = item === frame ? { ...item, id: id() } : item;
      return character ? { ...next, characterPose: item === frame ? {} : { motion: motion.id, index, settings } } : next;
    });
    return makeAnimation(name, timeMotionFrames(linkedFrames, motion, fps), fps);
  });
  return { ...project, character, animations, activeAnimationId: animations[0].id };
}

export function linkedCharacter(project) {
  const character = project.character;
  if (!character?.design || (typeof character.design.description !== 'string' && !character.design.profile) || !character.position ||
      !['scale', 'left', 'top', 'originX', 'originY'].every(key => Number.isFinite(character.position[key])) ||
      !(character.position.scale > 0) || !project.layers.some(layer => layer.id === character.layerId)) return null;
  return character;
}

export function transformCharacterPose(frame, operation) {
  const pose = frame.characterPose;
  if (!pose) return {};
  const transforms = pose.transforms || [];
  return {
    characterPose: {
      base: transforms.length ? pose.base : pose,
      transforms: [...transforms, { operation, edits: frame.characterEdits }],
    },
    characterEdits: undefined,
  };
}

export function recordCharacterEdits(project, frame, layerId, pixels) {
  if (project.character?.layerId !== layerId || !frame.characterPose) return {};
  const edits = { ...frame.characterEdits };
  frame.pixels[layerId].forEach((color, index) => {
    if (color !== pixels[index]) edits[index] = pixels[index];
  });
  return { characterEdits: edits };
}

export function linkMotionFrames(project, frame, layer, frames, motion, settings) {
  if (project.character?.layerId !== layer.id || !frame.characterPose) return frames;
  return frames.map((item, index) => item === frame ? item : {
    ...item,
    characterPose: { motion: motion.id, index, settings, base: frame.characterPose, baseEdits: frame.characterEdits },
  });
}

function applyEdits(pixels, edits) {
  if (!edits) return pixels;
  const result = pixels.slice();
  for (const [key, color] of Object.entries(edits)) {
    const index = Number(key);
    if (Number.isInteger(index) && index >= 0 && index < result.length &&
        (color === null || (typeof color === 'string' && /^#(?:[0-9a-f]{6}|[0-9a-f]{8})$/i.test(color)))) result[index] = color;
  }
  return result;
}

export function customizeCharacter(project, customization) {
  const character = linkedCharacter(project);
  if (!character) return project;
  const design = { ...character.design, customization };
  const source = makeDesignedSprite(design);
  const positioned = positionSourceSprite(source, character.facingLeft, character.position).project;
  const layer = { id: character.layerId, visible: true };
  const base = { w: SIZE, h: SIZE, pixels: activeAnimation(positioned).frames[0].pixels[positioned.layers[0].id] };
  const floats = floatingDesign(design);
  const cache = new Map();

  function resolvePose(pose, depth = 0) {
    if (!pose || typeof pose !== 'object' || depth > 12) return null;
    if (Array.isArray(pose.transforms)) {
      let result = resolvePose(pose.base, depth + 1);
      for (const step of pose.transforms) {
        const operation = step?.operation;
        if (!result || !operation) return null;
        const w = operation.w ?? result.w, h = operation.h ?? result.h;
        if (![w, h].every(size => Number.isInteger(size) && size >= 1 && size <= MAX_CANVAS_SIZE)) return null;
        const pixels = transformPixels(applyEdits(result.pixels, step.edits), result.w, result.h, operation);
        result = { w, h, pixels };
      }
      return result;
    }
    if (!pose.motion) return base;
    const motion = MOTIONS.find(item => item.id === pose.motion);
    if (!motion) return null;
    const key = JSON.stringify([pose.motion, pose.settings, pose.base, pose.baseEdits]);
    if (!cache.has(key)) {
      const original = pose.base ? resolvePose(pose.base, depth + 1) : base;
      if (!original) return null;
      const { w, h } = original;
      const pixels = applyEdits(original.pixels, pose.baseEdits);
      const frame = { pixels: { [layer.id]: pixels } };
      const { amount, direction, legStart, split, version } = pose.settings || {};
      const settings = {
        amount: Number.isFinite(amount) ? Math.max(.25, Math.min(2, amount)) : 1,
        direction: direction === -1 ? -1 : 1,
        version: version === MOTION_RECIPE_VERSION ? MOTION_RECIPE_VERSION : 1,
      };
      if (Number.isInteger(legStart) && legStart > 0 && legStart < h) settings.legStart = legStart;
      if (Number.isInteger(split) && split > 0 && split < w) settings.split = split;
      cache.set(key, { w, h, pixels, frames: posedFrames({ ...project, w, h }, frame, layer, motion, floats, settings) });
    }
    const result = cache.get(key);
    return { w: result.w, h: result.h, pixels: result.frames?.[pose.index]?.pixels[layer.id] || result.pixels };
  }

  return {
    ...project, character: { ...character, design },
    animations: project.animations.map(animation => ({
      ...animation,
      frames: animation.frames.map(frame => {
        if (!frame.characterPose) return frame;
        const result = resolvePose(frame.characterPose);
        return result?.w === project.w && result.h === project.h
          ? { ...frame, pixels: { ...frame.pixels, [layer.id]: applyEdits(result.pixels, frame.characterEdits) } } : frame;
      }),
    })),
  };
}
