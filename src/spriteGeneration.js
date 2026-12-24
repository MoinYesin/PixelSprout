import { characterAppearance, makeOfflineCharacter } from './offlineCharacter';

export const CHARACTER_TEMPLATES = [
  { id: 'knight', name: 'Knight', prompt: 'silver knight with a sword, red cape and shield', pack: 'combat' },
  { id: 'ranger', name: 'Fox Ranger', prompt: 'orange fox ranger with a green cape and brown bow', pack: 'adventure' },
  { id: 'rabbit', name: 'Rabbit Scout', prompt: 'pink rabbit ranger with a brown backpack, teal boots and a golden bow', pack: 'platformer' },
  { id: 'mage', name: 'Star Mage', prompt: 'purple mage with a gold crown, violet hat, teal cape and gold staff', pack: 'effects' },
  { id: 'ninja', name: 'Ninja', prompt: 'dark ninja with a red scarf and silver sword', pack: 'platformer' },
  { id: 'pirate', name: 'Pirate', prompt: 'red pirate with a gold sword, brown boots and a pink cape', pack: 'combat' },
  { id: 'alchemist', name: 'Alchemist', prompt: 'teal alchemist with orange goggles and a gold lantern', pack: 'adventure' },
  { id: 'robot', name: 'Workshop Robot', prompt: 'teal robot with orange eyes, a silver shield and a blue backpack', pack: 'adventure' },
  { id: 'alien', name: 'Alien Explorer', prompt: 'green alien with a purple scarf and red goggles', pack: 'platformer' },
  { id: 'golem', name: 'Stone Golem', prompt: 'silver golem with a bronze shield and teal eyes', pack: 'combat' },
  { id: 'frog', name: 'Frog', prompt: 'green frog with an orange scarf', pack: 'adventure' },
  { id: 'cat', name: 'Cat Adventurer', prompt: 'gold cat adventurer with a purple scarf and brown backpack', pack: 'adventure' },
  { id: 'penguin', name: 'Penguin', prompt: 'blue penguin with a red scarf and orange boots', pack: 'platformer' },
  { id: 'bat', name: 'Bat', prompt: 'purple bat with red wings', pack: 'effects' },
  { id: 'dragon', name: 'Dragon', prompt: 'green dragon with orange wings and gold horns', pack: 'combat' },
  { id: 'ghost', name: 'Ghost', prompt: 'blue floating ghost with a gold halo', pack: 'effects' },
  { id: 'skeleton', name: 'Skeleton Guard', prompt: 'silver skeleton knight with a bronze sword and orange shield', pack: 'combat' },
  { id: 'slime', name: 'Slime', prompt: 'teal slime that can wiggle and jump', pack: 'platformer' },
  { id: 'mushroom', name: 'Mushroom Mage', prompt: 'red mushroom mage with a blue staff and green scarf', pack: 'effects' },
  { id: 'plant', name: 'Forest Sprout', prompt: 'green plant adventurer with a yellow scarf and gold lantern', pack: 'adventure' },
  { id: 'star', name: 'Star', prompt: 'gold floating star that can hover and celebrate', pack: 'effects' },
];

export const REMIX_PALETTES = [
  { name: 'Original', colors: null },
  { name: 'Ember', colors: ['#291e30', '#75384a', '#c55253', '#f68b5e', '#ffca85', '#fff1c5'] },
  { name: 'Moonlight', colors: ['#222038', '#493b71', '#6967ac', '#a291e1', '#c4c4ff', '#eff4ff'] },
  { name: 'Moss', colors: ['#202d2b', '#3b5944', '#5e8461', '#83aa6b', '#c4d78f', '#f2f0b4'] },
  { name: 'Aurora', colors: ['#202039', '#41397d', '#4e79c3', '#43b4c2', '#84e3bf', '#efffd5'] },
  { name: 'Dusk', colors: ['#241d31', '#574268', '#826492', '#c78a9c', '#ecaf8b', '#ffe7ab'] },
];

function colorMapper(paletteName) {
  const palette = REMIX_PALETTES.find(item => item.name === paletteName);
  if (!palette?.colors) return undefined;
  const colorMap = new Map();
  return hex => {
    if (!hex) return null;
    if (colorMap.has(hex)) return colorMap.get(hex);
    const channels = hex.slice(1).match(/../g).map(channel => parseInt(channel, 16));
    const lightness = (Math.max(...channels) + Math.min(...channels)) / 510;
    const index = Math.round(Math.max(0, (lightness - 0.13) / 0.87) * (palette.colors.length - 1));
    const color = palette.colors[index];
    colorMap.set(hex, color);
    return color;
  };
}

export function designedAppearance(design, customization = design.customization) {
  return characterAppearance(design.profile ?? design.description, customization, colorMapper(design.paletteName));
}

export function makeDesignedSprite(design, customization = design.customization) {
  const project = makeOfflineCharacter(design.profile ?? design.description, customization, colorMapper(design.paletteName));
  return { ...project, name: design.name || project.name, characterDesign: { ...design, customization } };
}

export function makeTemplateSprite(template, palette = REMIX_PALETTES[0]) {
  return makeDesignedSprite({
    description: template.prompt,
    name: palette.colors ? palette.name + ' ' + template.name : template.name,
    paletteName: palette.name,
  });
}
