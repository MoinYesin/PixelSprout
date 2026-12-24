const THEMES = {
  Red: ['#392338', '#80374d', '#cc4a58', '#f87977', '#ffd1aa'],
  Blue: ['#22283f', '#3e528b', '#527ec4', '#83b9ee', '#def2ff'],
  Green: ['#25382f', '#3d6950', '#5b9a62', '#91cd75', '#e2f0a1'],
  Purple: ['#30253f', '#623b86', '#9560c4', '#c498e9', '#f7dcff'],
  Gold: ['#3c2934', '#805143', '#bf884d', '#f5bf66', '#fff0b2'],
  Silver: ['#26303e', '#4e6179', '#849cb4', '#b4c9df', '#eef7fb'],
  Pink: ['#442f4a', '#8e507b', '#c96f9e', '#f5a0be', '#ffe0e3'],
  Orange: ['#412936', '#904c41', '#d67249', '#f8aa62', '#ffe0a5'],
  Teal: ['#21363f', '#346781', '#419c9e', '#6fd5c4', '#e0fff2'],
  Dark: ['#161d2a', '#2e354e', '#535b7b', '#8b93b5', '#dfe5fc'],
  Brown: ['#31232e', '#664538', '#a16f52', '#cb9a71', '#efd1a6'],
};

const COLORS = {
  red: 'Red', crimson: 'Red', scarlet: 'Red', burgundy: 'Red', maroon: 'Red',
  blue: 'Blue', cyan: 'Blue', icy: 'Blue', azure: 'Blue',
  green: 'Green', emerald: 'Green', moss: 'Green', lime: 'Green', olive: 'Green',
  purple: 'Purple', violet: 'Purple', lavender: 'Purple', indigo: 'Purple',
  gold: 'Gold', golden: 'Gold', yellow: 'Gold', silver: 'Silver', grey: 'Silver', gray: 'Silver', white: 'Silver',
  pink: 'Pink', rose: 'Pink', magenta: 'Pink', coral: 'Pink',
  orange: 'Orange', amber: 'Orange', copper: 'Orange',
  teal: 'Teal', turquoise: 'Teal', mint: 'Teal', aqua: 'Teal',
  black: 'Dark', dark: 'Dark', navy: 'Dark', midnight: 'Dark',
  brown: 'Brown', bronze: 'Brown', tan: 'Brown', cream: 'Brown',
};

const SPECIES = {
  robot: 'Robot', android: 'Robot', mech: 'Robot', droid: 'Robot', cyborg: 'Robot',
  cat: 'Cat', kitten: 'Cat', feline: 'Cat', kitty: 'Cat',
  fox: 'Fox', wolf: 'Fox', dog: 'Fox', kitsune: 'Fox',
  frog: 'Frog', toad: 'Frog', slime: 'Slime', blob: 'Slime', jelly: 'Slime',
  ghost: 'Ghost', spirit: 'Ghost', specter: 'Ghost', mushroom: 'Mushroom', fungus: 'Mushroom', toadstool: 'Mushroom',
  skeleton: 'Skeleton', skeletal: 'Skeleton', undead: 'Skeleton', skull: 'Skeleton',
  rabbit: 'Rabbit', bunny: 'Rabbit', hare: 'Rabbit', bat: 'Bat', vampire: 'Bat',
  dragon: 'Dragon', drake: 'Dragon', wyvern: 'Dragon', lizard: 'Dragon',
  alien: 'Alien', extraterrestrial: 'Alien', penguin: 'Penguin', bird: 'Penguin',
  golem: 'Golem', rock: 'Golem', stone: 'Golem',
  plant: 'Plant', sprout: 'Plant', flower: 'Plant', treant: 'Plant', cactus: 'Plant',
  star: 'Star', starling: 'Star',
};

const ROLES = {
  knight: 'Knight', paladin: 'Knight', warrior: 'Knight', swordsman: 'Knight', samurai: 'Knight',
  mage: 'Mage', wizard: 'Mage', witch: 'Mage', sorcerer: 'Mage', sorceress: 'Mage',
  ninja: 'Ninja', rogue: 'Ninja', assassin: 'Ninja', thief: 'Ninja',
  pirate: 'Pirate', corsair: 'Pirate',
  ranger: 'Ranger', archer: 'Ranger', elf: 'Ranger', hunter: 'Ranger',
  alchemist: 'Alchemist', healer: 'Alchemist', medic: 'Alchemist',
  adventurer: 'Adventurer', explorer: 'Adventurer', hero: 'Adventurer',
};

const PARTS = {
  sword: 'sword', blade: 'sword', dagger: 'sword', katana: 'sword',
  shield: 'shield', buckler: 'shield', staff: 'staff', wand: 'staff',
  cape: 'cape', cloak: 'cape', scarf: 'scarf',
  helmet: 'helmet', helm: 'helmet', armor: 'helmet', armour: 'helmet', armored: 'helmet', armoured: 'helmet',
  bow: 'bow', longbow: 'bow', goggles: 'goggles', glasses: 'goggles',
  crown: 'crown', tiara: 'crown', halo: 'halo', lantern: 'lantern',
  backpack: 'backpack', rucksack: 'backpack', pack: 'backpack',
  horn: 'horns', horns: 'horns', antlers: 'horns', horned: 'horns', wing: 'wings', wings: 'wings', winged: 'wings',
  eye: 'eyes', eyes: 'eyes', visor: 'eyes', body: 'body', skin: 'body', fur: 'body',
  hat: 'hat', hood: 'hat', cap: 'hat', hooded: 'hat', boots: 'boots', shoes: 'boots',
};

const DEFAULT_THEME = {
  Knight: 'Silver', Mage: 'Purple', Ninja: 'Dark', Pirate: 'Red', Ranger: 'Green', Alchemist: 'Teal',
  Robot: 'Teal', Cat: 'Gold', Fox: 'Orange', Frog: 'Green', Slime: 'Teal',
  Ghost: 'Blue', Mushroom: 'Red', Skeleton: 'Silver', Adventurer: 'Blue',
  Rabbit: 'Pink', Bat: 'Purple', Dragon: 'Green', Alien: 'Teal', Penguin: 'Dark', Golem: 'Silver', Plant: 'Green', Star: 'Gold',
};
const DEFAULT_GEAR = {
  Knight: ['helmet', 'sword'], Mage: ['hat', 'staff', 'cape'], Ranger: ['bow', 'hat'], Alchemist: ['goggles', 'lantern'],
  Bat: ['wings'], Dragon: ['wings', 'horns'],
};

export const CHARACTER_BODIES = ['Human', ...new Set(Object.values(SPECIES))];
export const CHARACTER_ROLES = ['Adventurer', ...new Set(Object.values(ROLES).filter(role => role !== 'Adventurer'))];

export function characterChoices(profile = {}) {
  const species = CHARACTER_BODIES.includes(profile.species) && profile.species !== 'Human' ? profile.species : undefined;
  const role = CHARACTER_ROLES.includes(profile.role) ? profile.role : 'Adventurer';
  const kind = species || role;
  const theme = DEFAULT_THEME[kind];
  const accent = kind === 'Frog' ? 'Orange' : 'Gold';
  return {
    kind, species, role, theme, accent,
    name: [species, !species || role !== 'Adventurer' ? role : null].filter(Boolean).join(' '),
    gear: new Set([...(DEFAULT_GEAR[species] || []), ...(DEFAULT_GEAR[role] || [])]),
    itemColors: new Map(),
    palette: characterPalette(theme),
    accentPalette: characterPalette(accent),
    colorsFor: () => characterPalette(accent),
  };
}
const CONNECTORS = new Set(['and', 'with', 'wearing', 'holding', 'carrying', 'has', 'a', 'an', 'the', 'also', ',', ';', '.', ':']);
const IGNORED = new Set(['character', 'sprite', 'with', 'wearing', 'holding', 'carrying', 'that', 'facing', 'looking', 'only', 'have', 'little', 'tiny', 'small', 'large', 'friendly']);

function oneEdit(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length === b.length) {
    return a.slice(i + 1) === b.slice(i + 1) ||
      (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  }
  return a.length < b.length ? a.slice(i) === b.slice(i + 1) : a.slice(i + 1) === b.slice(i);
}

function lookup(word, map, fuzzy) {
  if (Object.hasOwn(map, word)) return map[word];
  if (word?.endsWith('s') && Object.hasOwn(map, word.slice(0, -1))) return map[word.slice(0, -1)];
  if (!fuzzy || !word || word.length < 5 || IGNORED.has(word)) return undefined;
  const candidates = new Set(Object.keys(map).filter(key => key.length >= 4 && oneEdit(word, key)).map(key => map[key]));
  return candidates.size === 1 ? [...candidates][0] : undefined;
}

function parseColor(word, fuzzy = false) {
  if (/^#[\da-f]{6}$/i.test(word)) return word.toLowerCase();
  if (/^#[\da-f]{3}$/i.test(word)) return '#' + [...word.slice(1)].map(character => character.repeat(2)).join('').toLowerCase();
  return lookup(word, COLORS, fuzzy);
}

export function characterPalette(color) {
  if (!color.startsWith('#')) return THEMES[color];
  const rgb = color.slice(1).match(/../g).map(part => parseInt(part, 16));
  const blend = (target, strength) => '#' + rgb.map((channel, i) =>
    Math.round(channel * (1 - strength) + target[i] * strength).toString(16).padStart(2, '0')).join('');
  return [blend([19, 17, 32], .83), blend([32, 27, 47], .47), color, blend([246, 234, 255], .31), blend([255, 252, 239], .71)];
}

export function describeCharacter(description) {
  const text = description.split(/\b(?:animations?|clips?|moves?)\s*[:=]/i)[0];
  const words = text.toLowerCase().match(/#[\da-f]{6}\b|#[\da-f]{3}\b|[a-z]+|[,.!;:]/g) || [];
  const knownSpecies = words.map(word => lookup(word, SPECIES, false)).find(Boolean);
  const knownRole = words.map(word => lookup(word, ROLES, false)).find(Boolean);
  const spellingCandidates = words.filter(word => !COLORS[word] && !PARTS[word] && !SPECIES[word] && !ROLES[word]);
  const species = knownSpecies || spellingCandidates.map(word => lookup(word, SPECIES, true)).find(Boolean);
  const role = knownRole || spellingCandidates.map(word => lookup(word, ROLES, true)).find(Boolean);
  const kind = species || role || 'Adventurer';
  const gear = new Set([...(DEFAULT_GEAR[species] || []), ...(DEFAULT_GEAR[role] || [])]);
  const itemColors = new Map();
  const assigned = new Set();
  let excluded = false;

  for (const [index, word] of words.entries()) {
    if (['without', 'no', 'skip', 'except'].includes(word)) excluded = true;
    if (['.', ';', 'but', 'with', 'wearing', 'holding', 'carrying'].includes(word)) excluded = false;
    const part = lookup(word, PARTS, false);
    if (!part) continue;
    if (words[index + 1] === 'attack') continue;
    let colorIndex = -1;
    for (let offset = 1; offset <= 3 && index >= offset; offset++) {
      const previous = words[index - offset];
      if (CONNECTORS.has(previous) || PARTS[previous]) break;
      if (parseColor(previous, true)) { colorIndex = index - offset; break; }
    }
    if ([':', 'in', 'is', 'colored', 'coloured'].includes(words[index + 1]) && parseColor(words[index + 2], true)) colorIndex = index + 2;
    if (excluded) { gear.delete(part); continue; }
    if (part !== 'eyes' && part !== 'body') gear.add(part);
    if (colorIndex >= 0) {
      itemColors.set(part, parseColor(words[colorIndex], true));
      assigned.add(colorIndex);
    }
  }

  const unassigned = words.flatMap((word, index) => {
    const color = parseColor(word, true);
    return color && !assigned.has(index) ? [color] : [];
  });
  const theme = itemColors.get('body') || unassigned[0] || DEFAULT_THEME[kind];
  const accent = unassigned[1] || (kind === 'Frog' ? 'Orange' : 'Gold');
  const customName = text.match(/\b(?:named|called)\s+["“']([^"”']+)["”']/i)?.[1]?.trim().slice(0, 45);
  return {
    kind, species, role, gear, theme, accent, itemColors,
    name: customName || [theme.startsWith('#') ? 'Custom' : theme, species, role || (!species ? kind : null)].filter(Boolean).join(' '),
    palette: characterPalette(theme),
    accentPalette: characterPalette(accent),
    colorsFor: part => characterPalette(itemColors.get(part) || accent),
  };
}
