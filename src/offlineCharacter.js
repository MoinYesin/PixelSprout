import { activeAnimation, makeProject } from './studio';

import { characterChoices, characterPalette, describeCharacter } from './characterDescription';

export const CHARACTER_GEAR = [
  ['sword', 'Sword'], ['staff', 'Staff'], ['bow', 'Bow'], ['shield', 'Shield'],
  ['lantern', 'Lantern'], ['helmet', 'Helmet'], ['hat', 'Hat'], ['goggles', 'Goggles'],
  ['crown', 'Crown'], ['halo', 'Halo'], ['horns', 'Horns'], ['cape', 'Cape'],
  ['scarf', 'Scarf'], ['wings', 'Wings'], ['backpack', 'Backpack'], ['boots', 'Boots'],
];
export const EXCLUSIVE_GEAR = [['sword', 'staff', 'bow'], ['helmet', 'hat', 'crown']];

export function characterAppearance(description, customization = {}, mapColor = color => color) {
  const profile = typeof description === 'string' ? describeCharacter(description) : characterChoices(description);
  const gear = new Set(profile.gear);
  for (const [part] of CHARACTER_GEAR) {
    const enabled = customization.gear?.[part];
    if (enabled === true) gear.add(part);
    if (enabled === false) gear.delete(part);
  }
  const customPalette = color => /^#[0-9a-f]{6}$/i.test(color) ? characterPalette(color) : null;
  const palette = customPalette(customization.body) || profile.palette.map(mapColor);
  const accentPalette = customPalette(customization.accent) || profile.accentPalette.map(mapColor);
  const colorsFor = part => customPalette(customization.gearColors?.[part]) ||
    (profile.itemColors.has(part) ? profile.colorsFor(part).map(mapColor) : accentPalette);
  return { ...profile, gear, palette, accentPalette, colorsFor };
}

export function makeOfflineCharacter(description, customization = {}, mapColor) {
  const profile = characterAppearance(description, customization, mapColor);
  const { kind, role, gear, name, palette, accentPalette, colorsFor } = profile;
  const [ink, shade, primary, light, shine] = palette;
  const [, trimShade, trim, trimLight] = accentPalette;
  const [, capeShade, cape, capeLight] = colorsFor('cape');
  const [, gearShade, gearColor, gearLight, gearShine] = colorsFor(gear.has('sword') ? 'sword' : 'staff');
  const [, shieldShade, shieldColor, shieldLight] = colorsFor('shield');
  const [, , scarf, scarfLight] = colorsFor('scarf');
  const [, , , eyes] = colorsFor('eyes');
  const [, bootShade, bootColor, bootLight] = colorsFor('boots');
  const [, hatShade, hatColor, hatLight] = colorsFor('hat');
  const wearsArmor = gear.has('helmet');
  const sword = gear.has('sword');
  const staff = gear.has('staff');
  const floating = kind === 'Ghost' || kind === 'Slime';
  const project = makeProject('Blank', 32, 32);
  project.name = name;
  project.characterDesign = { description, customization };
  project.layers[0].name = 'Sprite';
  const data = activeAnimation(project).frames[0].pixels[project.layers[0].id];
  const box = (left, top, width, height, color) => {
    for (let y = top; y < top + height; y++)
      for (let x = left; x < left + width; x++) data[y * 32 + x] = color;
  };

  function drawEquipment() {
    if (gear.has('scarf')) { box(10, 18, 14, 2, scarfLight); box(22, 19, 4, 2, scarf); }
    if (sword || staff) {
      box(25, 10, 3, 15, ink);
      box(26, 11, 1, 12, sword ? gearShine : gearShade);
      box(24, 19, 5, 2, ink); box(25, 19, 3, 1, gearColor); box(25, 19, 1, 1, gearLight);
      box(26, 21, 1, 3, gearShade);
      if (staff && !sword) { box(25, 8, 3, 4, ink); box(26, 9, 1, 2, gearColor); }
    }
    if (gear.has('shield')) {
      box(5, 18, 6, 7, ink); box(6, 19, 4, 5, shieldColor);
      box(6, 19, 4, 1, shieldLight); box(6, 23, 4, 1, shieldShade); box(8, 20, 1, 3, shieldLight);
    }
    if (gear.has('bow') && !sword && !staff) {
      const [, wood, glow] = colorsFor('bow');
      box(25, 12, 2, 15, ink); box(27, 14, 2, 10, ink);
      box(25, 13, 2, 2, glow); box(26, 15, 1, 8, shine); box(27, 15, 1, 8, wood); box(25, 23, 2, 2, glow);
    }
    if (gear.has('lantern')) {
      const [, frame, flame, halo] = colorsFor('lantern');
      box(23, 20, 3, 2, ink); box(22, 22, 6, 5, ink);
      box(23, 23, 4, 3, frame); box(24, 23, 2, 2, flame); box(24, 23, 1, 1, halo);
    }
    if (gear.has('goggles')) {
      const [, ring, glass, gleam] = colorsFor('goggles');
      box(9, 12, 15, 3, ring); box(11, 11, 4, 5, ink); box(18, 11, 4, 5, ink);
      box(12, 12, 2, 3, glass); box(19, 12, 2, 3, glass);
      box(12, 12, 1, 1, gleam); box(19, 12, 1, 1, gleam);
    }
    if (gear.has('crown')) {
      const [, base, gold, tip] = colorsFor('crown');
      box(11, 5, 11, 5, ink); box(12, 7, 9, 2, gold); box(12, 8, 9, 1, base);
      box(12, 5, 2, 2, tip); box(16, 4, 1, 3, tip); box(19, 5, 2, 2, tip);
      box(16, 7, 1, 1, shine);
    }
    if (gear.has('halo')) {
      const [, , gold, highlight] = colorsFor('halo');
      box(12, 3, 9, 1, highlight); box(10, 4, 2, 1, gold);
      box(21, 4, 2, 1, gold); box(12, 5, 9, 1, gold);
    }
    if (wearsArmor) {
      const [, helmetShade, metal, highlight] = colorsFor('helmet');
      box(9, 8, 15, 3, ink); box(10, 8, 13, 2, metal);
      box(11, 8, 9, 1, highlight); box(9, 10, 15, 1, helmetShade);
    }
    if (gear.has('horns')) {
      const [, bone, horn, tip] = colorsFor('horns');
      box(8, 5, 3, 5, ink); box(22, 5, 3, 5, ink);
      box(9, 5, 1, 3, tip); box(23, 5, 1, 3, tip); box(9, 8, 3, 1, horn); box(21, 8, 3, 1, bone);
    }
    if (floating || kind === 'Star') {
      if (gear.has('cape')) { box(7, 19, 3, 6, capeShade); box(6, 23, 4, 3, cape); }
      if (gear.has('wings')) {
        const [, base, feather] = colorsFor('wings');
        box(4, 14, 4, 6, base); box(24, 14, 4, 6, base); box(5, 15, 2, 3, feather); box(25, 15, 2, 3, feather);
      }
      if (gear.has('backpack')) {
        const [, base, flap] = colorsFor('backpack');
        box(6, 17, 3, 7, base); box(6, 18, 2, 2, flap);
      }
      if (gear.has('boots')) { box(10, 24, 4, 2, bootShade); box(18, 24, 4, 2, bootLight); }
      if (gear.has('hat')) { box(11, 5, 10, 3, hatColor); box(9, 8, 14, 1, hatShade); }
    }
  }

  if (kind === 'Star') {
    const rows = [
      '........##........', '.......####.......', '.......####.......', '......######......',
      '##################', '.################.', '..##############..', '...############...',
      '...############...', '..##############..', '..######..######..', '.#####......#####.',
      '.###..........###.', '.#..............#.',
    ];
    rows.forEach((row, y) => [...row].forEach((pixel, x) => {
      if (pixel !== '#') return;
      const outline = row[x - 1] !== '#' || row[x + 1] !== '#' ||
        rows[y - 1]?.[x] !== '#' || rows[y + 1]?.[x] !== '#';
      box(x + 7, y + 8, 1, 1, outline ? ink : y < 6 ? light : primary);
    }));
    box(12, 14, 2, 2, ink); box(18, 14, 2, 2, ink); box(15, 17, 2, 1, shade);
    drawEquipment();
    return project;
  }

  if (floating) {
    box(10, 9, 12, 2, ink); box(7, 11, 18, 5, ink); box(6, 15, 20, 9, ink);
    box(8, 24, 16, 2, ink); box(9, 12, 14, 4, light); box(8, 15, 16, 7, primary);
    box(8, 22, 16, 2, shade); box(10, 13, 4, 1, shine);
    box(11, 16, 2, 3, ink); box(19, 16, 2, 3, ink); box(15, 20, 2, 1, ink);
    box(9, 19, 2, 1, trim); box(21, 19, 2, 1, trim);
    if (kind === 'Ghost') {
      box(8, 24, 3, 3, ink); box(13, 24, 3, 2, shade);
      box(19, 24, 4, 3, ink); box(11, 24, 2, 2, null); box(16, 24, 3, 2, null);
    }
    drawEquipment();
    return project;
  }

  // Equipment, torso, and two separated boots.
  if (gear.has('wings')) {
    const [, membrane, mid, edge] = colorsFor('wings');
    box(4, 13, 7, 8, ink); box(22, 13, 7, 8, ink); box(5, 14, 6, 5, membrane); box(22, 14, 6, 5, membrane);
    box(4, 12, 3, 5, ink); box(26, 12, 3, 5, ink); box(5, 13, 2, 4, mid); box(26, 13, 2, 4, mid);
    box(7, 16, 4, 1, edge); box(22, 16, 4, 1, edge);
  }
  if (gear.has('backpack')) {
    const [, base, mid, flap] = colorsFor('backpack');
    box(6, 16, 7, 10, ink); box(7, 17, 6, 8, base);
    box(7, 18, 3, 5, mid); box(7, 20, 3, 2, flap);
  }
  if (gear.has('cape')) {
    box(8, 14, 14, 11, ink); box(6, 21, 15, 5, ink);
    box(8, 19, 12, 5, capeShade); box(7, 23, 12, 2, cape);
    box(9, 18, 3, 5, capeLight);
  }
  box(10, 23, 6, 5, ink); box(17, 23, 6, 5, ink);
  box(11, 25, 4, 2, gear.has('boots') ? bootShade : shade); box(18, 25, 4, 2, gear.has('boots') ? bootShade : shade);
  box(11, 25, 2, 1, gear.has('boots') ? bootLight : light); box(18, 25, 2, 1, gear.has('boots') ? bootColor : light);
  box(10, 17, 13, 8, ink); box(8, 19, 16, 4, ink);
  box(11, 18, 11, 6, shade); box(12, 19, 9, 3, primary);
  box(13, 19, 2, 2, light); box(12, 23, 9, 1, trimShade); box(15, 22, 3, 2, trim);
  box(9, 20, 2, 2, light); box(22, 20, 2, 2, light);

  // The head shape distinguishes each species even when the colors change.
  if (kind === 'Frog') {
    box(8, 7, 6, 6, ink); box(19, 7, 6, 6, ink); box(7, 11, 19, 7, ink);
    box(9, 8, 4, 5, light); box(20, 8, 4, 5, light); box(8, 12, 17, 5, primary);
    box(10, 9, 2, 3, ink); box(21, 9, 2, 3, ink); box(9, 14, 2, 1, trimLight);
    box(22, 14, 2, 1, trimLight); box(14, 15, 5, 1, shade);
  } else if (kind === 'Rabbit') {
    box(10, 4, 5, 9, ink); box(18, 3, 5, 10, ink); box(8, 10, 17, 9, ink);
    box(11, 5, 3, 6, light); box(19, 4, 3, 7, light);
    box(12, 6, 1, 4, trimLight); box(20, 5, 1, 5, trimLight);
    box(9, 11, 15, 6, primary); box(10, 11, 12, 2, light); box(12, 15, 9, 2, shine);
    box(11, 13, 2, 2, ink); box(20, 13, 2, 2, ink); box(15, 14, 3, 1, trimShade);
    box(16, 16, 1, 1, trimShade); box(7, 24, 4, 3, ink); box(8, 24, 2, 2, shine);
  } else if (kind === 'Bat') {
    box(9, 7, 5, 7, ink); box(19, 7, 5, 7, ink); box(9, 10, 15, 9, ink);
    box(10, 8, 3, 5, shade); box(20, 8, 3, 5, shade); box(11, 9, 1, 3, trim);
    box(21, 9, 1, 3, trim); box(10, 12, 13, 5, primary);
    box(11, 12, 10, 2, light); box(12, 14, 2, 2, ink); box(19, 14, 2, 2, ink);
    box(15, 16, 3, 1, shade); box(14, 16, 1, 2, shine); box(18, 16, 1, 2, shine);
  } else if (kind === 'Dragon') {
    box(9, 8, 14, 9, ink); box(13, 11, 12, 7, ink); box(23, 13, 3, 4, ink);
    box(10, 9, 12, 6, primary); box(12, 9, 8, 2, light); box(14, 14, 11, 3, shade);
    box(15, 13, 9, 2, light); box(19, 12, 2, 2, ink); box(23, 14, 1, 1, ink);
    box(15, 19, 5, 4, trimLight); box(16, 20, 4, 1, trim);
    box(21, 24, 6, 3, ink); box(24, 21, 4, 5, ink); box(24, 23, 3, 2, primary); box(26, 22, 1, 2, light);
  } else if (kind === 'Alien') {
    box(12, 7, 9, 2, ink); box(9, 9, 15, 7, ink); box(11, 16, 11, 3, ink);
    box(10, 10, 13, 5, light); box(12, 15, 9, 3, primary);
    box(11, 11, 4, 3, ink); box(18, 11, 4, 3, ink); box(12, 11, 2, 1, shine); box(19, 11, 2, 1, shine);
    box(15, 16, 3, 1, shade); box(16, 4, 1, 4, ink); box(15, 4, 3, 2, trimLight);
  } else if (kind === 'Penguin') {
    box(11, 7, 10, 2, ink); box(9, 9, 14, 9, ink); box(10, 10, 12, 6, primary);
    box(11, 12, 10, 5, shine); box(12, 12, 2, 2, ink); box(18, 12, 2, 2, ink);
    box(14, 15, 4, 2, '#f5b35c'); box(12, 19, 9, 4, shine);
    box(11, 26, 4, 1, '#f5b35c'); box(18, 26, 4, 1, '#f5b35c');
  } else if (kind === 'Golem') {
    box(10, 8, 13, 2, ink); box(8, 10, 17, 8, ink); box(9, 11, 15, 6, primary);
    box(10, 10, 11, 2, light); box(11, 15, 10, 2, shade); box(12, 13, 2, 2, eyes); box(19, 13, 2, 2, eyes);
    box(15, 10, 2, 2, shade); box(16, 12, 1, 2, shade); box(16, 19, 3, 3, trimLight);
  } else if (kind === 'Plant') {
    box(12, 8, 10, 2, ink); box(9, 10, 16, 8, ink); box(10, 11, 14, 5, primary);
    box(11, 10, 10, 2, light); box(11, 13, 2, 2, ink); box(20, 13, 2, 2, ink); box(15, 15, 3, 1, shade);
    box(16, 5, 2, 5, shade); box(11, 4, 6, 3, ink); box(12, 4, 4, 2, light);
    box(17, 3, 6, 3, ink); box(18, 3, 4, 2, primary); box(20, 3, 2, 1, shine);
  } else if (kind === 'Cat' || kind === 'Fox') {
    box(9, 6, 5, 7, ink); box(19, 6, 5, 7, ink); box(8, 10, 17, 9, ink);
    box(10, 7, 2, 5, light); box(21, 7, 2, 5, light); box(9, 11, 15, 6, primary);
    box(10, 11, 3, 2, light); box(20, 11, 3, 2, light);
    box(11, 13, 2, 2, ink); box(20, 13, 2, 2, ink);
    box(13, 15, 7, 2, shine); box(15, 15, 3, 1, shade);
    box(23, 22, 4, 3, ink); box(25, 19, 3, 5, ink); box(25, 21, 2, 3, primary); box(26, 19, 1, 2, light);
  } else if (kind === 'Robot') {
    box(12, 6, 3, 4, ink); box(11, 5, 3, 2, trimLight);
    box(9, 9, 15, 10, ink); box(8, 12, 17, 5, ink);
    box(10, 10, 13, 8, shade); box(10, 10, 11, 2, light);
    box(11, 12, 11, 4, ink); box(13, 13, 2, 2, eyes); box(18, 13, 2, 2, eyes);
    box(14, 17, 5, 1, primary);
  } else if (kind === 'Mushroom') {
    box(11, 6, 11, 2, ink); box(8, 8, 17, 3, ink); box(6, 11, 21, 4, ink);
    box(9, 9, 15, 4, primary); box(7, 12, 19, 2, shade);
    box(12, 7, 9, 2, light); box(10, 10, 3, 2, shine); box(20, 9, 2, 2, shine);
    box(11, 14, 11, 5, ink); box(12, 14, 9, 4, '#f2dbb9');
    box(14, 15, 1, 2, ink); box(18, 15, 1, 2, ink);
  } else {
    const skin = kind === 'Skeleton' ? '#e7e5cf' : '#d99573';
    const skinLight = kind === 'Skeleton' ? '#fff7e2' : '#ffd1a2';
    box(11, 7, 11, 2, ink); box(9, 9, 15, 8, ink); box(11, 17, 11, 2, ink);
    box(10, 10, 13, 6, wearsArmor ? primary : shade);
    box(11, 12, 11, 5, wearsArmor ? ink : skin);
    box(11, 9, 9, 2, light); box(12, 16, 7, 1, wearsArmor ? shade : skinLight);
    box(13, 13, 2, 2, wearsArmor ? trimLight : ink); box(19, 13, 2, 2, wearsArmor ? trimLight : ink);
    if (kind === 'Skeleton') box(15, 16, 4, 1, ink);
    if (role === 'Ninja') { box(10, 15, 13, 2, shade); box(9, 10, 15, 2, trimShade); }
    if (role === 'Pirate') { box(9, 9, 15, 3, trimShade); box(8, 10, 16, 1, trim); box(19, 13, 3, 2, ink); }
    if (wearsArmor) { box(14, 5, 7, 2, ink); box(15, 5, 5, 1, trim); }
  }
  if (gear.has('hat') && role === 'Mage' && kind !== 'Mushroom') {
    box(12, 4, 5, 2, ink); box(11, 6, 8, 4, ink); box(8, 10, 17, 2, ink);
    box(13, 5, 3, 2, hatLight); box(12, 7, 6, 3, hatColor); box(9, 10, 15, 1, hatShade);
  } else if (gear.has('hat')) {
    box(10, 6, 12, 5, ink); box(8, 10, 16, 2, ink);
    box(11, 7, 10, 3, hatColor); box(12, 7, 7, 1, hatLight); box(9, 10, 14, 1, hatShade);
  }
  drawEquipment();

  return project;
}
