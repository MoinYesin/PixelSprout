import { MOTIONS, motionGroup } from './motion';
import { describeCharacter } from './characterDescription';

export const ANIMATION_PACKS = [
  { id: 'core', name: 'Core', motions: ['idle', 'walk', 'run', 'jump', 'attack'] },
  { id: 'platformer', name: 'Platformer', motions: ['idle', 'walk', 'run', 'jump', 'double-jump', 'fall', 'land', 'climb', 'crouch', 'slide', 'roll', 'attack'] },
  { id: 'combat', name: 'Combat', motions: ['idle', 'walk', 'run', 'dash', 'attack', 'punch', 'kick', 'block', 'hurt', 'knockout', 'cast', 'spin-attack'] },
  { id: 'adventure', name: 'Adventure', motions: ['idle', 'walk', 'run', 'jump', 'swim', 'pickup', 'push', 'wave', 'work', 'celebrate'] },
  { id: 'effects', name: 'Effects', motions: ['idle', 'hover', 'blink', 'cast', 'charge', 'teleport', 'spawn'] },
];

const ATTACK_NAMES = {
  kick: 'kick attack|kick|kicking', punch: 'punch attack|punch|punching',
  'sword-1': 'sword attack 1|sword attack one|wide slash|slash',
  'sword-2': 'sword attack 2|sword attack two|rising slash',
  'sword-3': 'sword attack 3|sword attack three|sword combo|double slash',
};
const PHRASES = [
  ...MOTIONS.flatMap(motion => (motion.aliases || ATTACK_NAMES[motion.id] || motion.name.toLowerCase()).split('|')
    .map(phrase => [phrase.replace(/-/g, ' '), motion.id])),
  ['attack', 'attack'], ['attacks', 'attack'], ['attacking', 'attack'],
].sort(([a], [b]) => b.length - a.length);
const ALIAS_MAP = new Map(PHRASES);
const PATTERN = new RegExp('\\b(' + [...new Set(PHRASES.map(([phrase]) => phrase))].join('|') + ')\\b', 'g');
const PRESET_MAP = new Map(MOTIONS.map(motion => [motion.id, motion]));

const fpsFor = motion => {
  if (motion.fps) return motion.fps;
  if (motion.id === 'idle') return 6;
  if (motion.id === 'run' || motionGroup(motion) === 'combat') return 12;
  return motionGroup(motion) === 'movement' && motion.id !== 'walk' ? 10 : 8;
};

export function chosenAnimations(ids, gear) {
  const attack = gear.has('sword') ? 'sword-1' : gear.has('bow') ? 'throw' : gear.has('staff') ? 'cast' : 'punch';
  return [...new Set(ids)].flatMap(id => {
    const motion = PRESET_MAP.get(id === 'attack' ? attack : id);
    if (!motion) return [];
    const name = ({ idle: 'Idle', cast: 'Cast', attack: 'Attack' })[id] || motion.name;
    return [{ id, name, motion, fps: fpsFor(motion) }];
  });
}

function attackPreset(description) {
  const numbered = description.match(/\bsword attack\s*([123]|one|two|three)\b/i);
  if (numbered) return 'sword-' + ({ one: '1', two: '2', three: '3' }[numbered[1].toLowerCase()] || numbered[1]);
  if (/\bkicks?\b/i.test(description)) return 'kick';
  if (/\bpunch(?:es)?\b/i.test(description)) return 'punch';
  const { gear, role } = describeCharacter(description);
  if (gear.has('sword')) return 'sword-1';
  if (gear.has('bow')) return 'throw';
  return gear.has('staff') || role === 'Mage' ? 'cast' : 'punch';
}

function requestedMotions(text) {
  const requested = new Set();
  const omitted = new Set();
  for (const segment of text.split(/[,.!?;]|\bbut\b/)) {
    let end = 0;
    let exclude = false;
    for (const match of segment.matchAll(PATTERN)) {
      const prefix = segment.slice(end, match.index);
      if (/\b(no|without|skip|exclude)\b/.test(prefix)) exclude = true;
      if (/\b(add|include|with)\b/.test(prefix)) exclude = false;
      const id = ALIAS_MAP.get(match[1]);
      if (exclude) omitted.add(id);
      else requested.add(id);
      end = match.index + match[0].length;
    }
  }
  return { requested, omitted };
}

export function planAnimations(description, packId = 'core') {
  const text = description.toLowerCase().replace(/["“][^"”]+["”]/g, ' ').replace(/[-–—]/g, ' ').replace(/\s+/g, ' ');
  const explicit = text.match(/\b(?:animations?|clips?|moves?)\s*[:=]\s*([^.!?]+)/)?.[1];
  const cues = text.match(/\b(?:that can|can also|should|needs to|add|also include|only)\s+([^.!?]+)/)?.[1];
  const inlineList = text.match(/\bwith\s+([^.;!?]+?)\s+(?:animations?|clips?|moves?)\b/)?.[1];
  const promptMotions = requestedMotions(explicit || cues || inlineList || text);
  const { omitted } = requestedMotions(text);
  for (const id of promptMotions.omitted) omitted.add(id);

  const pack = ANIMATION_PACKS.find(item => item.id === packId) || ANIMATION_PACKS[0];
  const onlyRequested = Boolean(explicit || /\bonly\b/.test(text)) && promptMotions.requested.size > 0;
  const clips = new Set(onlyRequested ? promptMotions.requested : [...pack.motions, ...promptMotions.requested]);
  for (const id of omitted) clips.delete(id);
  if (!clips.size) clips.add('idle');

  let attack = attackPreset(description);
  if (clips.has('attack') && clips.has(attack)) {
    if (!promptMotions.requested.has(attack)) clips.delete(attack);
    else if (!promptMotions.requested.has('attack')) clips.delete('attack');
    else attack = ['punch', 'kick', 'sword-1'].find(id => !clips.has(id)) || attack;
  }
  const unmatched = explicit ? explicit.split(/[,;]|\band\b/).map(item => item.trim())
    .filter(item => item && ![...item.matchAll(PATTERN)].length) : [];
  const animations = [...clips].map(id => {
    const motion = PRESET_MAP.get(id === 'attack' ? attack : id);
    const name = ({ idle: 'Idle', cast: 'Cast' })[id] || (id === 'attack' ? 'Attack' : motion.name);
    return { name, motion, fps: fpsFor(motion), id };
  });
  return { animations, custom: onlyRequested, unmatched };
}
