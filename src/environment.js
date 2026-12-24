import { MAP_COLUMNS, MAP_ROWS, paintTileLayout, placedTileCount, tileAssets, tileLayout } from './environmentTiles';

export const SCENES = [
  ['none', 'Transparent'], ['forest', 'Forest'], ['desert', 'Desert'], ['cave', 'Crystal cave'],
  ['snow', 'Snowfield'], ['ruins', 'Ruins'], ['town', 'Village'], ['ocean', 'Underwater'], ['night', 'Moonlit hills'],
];
export const TERRAINS = [
  ['auto', 'Scene default'], ['none', 'None'], ['grass', 'Grass'], ['sand', 'Sand'], ['stone', 'Stone'],
  ['snow', 'Snow'], ['water', 'Water'], ['platform', 'Floating platform'],
];
export const SCENERY = [
  ['auto', 'Scene default'], ['none', 'None'], ['trees', 'Trees'], ['rocks', 'Rocks'],
  ['mushrooms', 'Mushrooms'], ['lanterns', 'Lanterns'], ['crystals', 'Crystals'], ['coral', 'Coral'],
];
export const WEATHER = [
  ['clear', 'Clear'], ['rain', 'Rain'], ['snow', 'Snow'], ['fog', 'Mist'], ['fireflies', 'Fireflies'],
];

const STYLES = {
  forest: { sky: '#263e51', bands: ['#345a60', '#496e69'], distant: '#325957', near: '#254547', sun: '#c6d99c', terrain: 'grass', scenery: 'trees' },
  desert: { sky: '#64445f', bands: ['#936574', '#c28d76'], distant: '#9d655f', near: '#76505d', sun: '#ffd297', terrain: 'sand', scenery: 'rocks' },
  cave: { sky: '#1b2039', bands: ['#222943', '#303757'], distant: '#2b3350', near: '#222840', sun: '#79e0d1', terrain: 'stone', scenery: 'crystals' },
  snow: { sky: '#385972', bands: ['#537b95', '#7e9eb5'], distant: '#638397', near: '#49677f', sun: '#e5f2fa', terrain: 'snow', scenery: 'trees' },
  ruins: { sky: '#3e5158', bands: ['#597471', '#8a9081'], distant: '#687875', near: '#4b615d', sun: '#f1d5a2', terrain: 'stone', scenery: 'rocks' },
  town: { sky: '#584c6b', bands: ['#876d82', '#b39187'], distant: '#745c72', near: '#594c68', sun: '#ffcf95', terrain: 'stone', scenery: 'lanterns' },
  ocean: { sky: '#174963', bands: ['#1b6478', '#277a83'], distant: '#226777', near: '#1a526a', sun: '#87dfcc', terrain: 'sand', scenery: 'coral' },
  night: { sky: '#20243e', bands: ['#303653', '#464765'], distant: '#333a56', near: '#282f4b', sun: '#ede3b8', terrain: 'grass', scenery: 'lanterns' },
};
const GROUND = {
  grass: ['#8bae65', '#536a49', '#34483d', '#729454'],
  sand: ['#deb177', '#aa795c', '#7e594f', '#f3c891'],
  stone: ['#8d96a6', '#595e74', '#3c4156', '#adb1bb'],
  snow: ['#edf3f6', '#a8c2d5', '#628399', '#c7d9e3'],
  water: ['#88dfd5', '#3f8fa0', '#296374', '#b8f0df'],
  platform: ['#a5b27a', '#666f56', '#434653', '#c4c48a'],
};

export function environmentSettings(environment) {
  const pick = (options, value, fallback) => options.some(([id]) => id === value) ? value : fallback;
  const assets = tileAssets(environment?.assets);
  return {
    scene: pick(SCENES, environment?.scene, 'none'),
    terrain: pick(TERRAINS, environment?.terrain, 'auto'),
    scenery: pick(SCENERY, environment?.scenery, 'auto'),
    weather: pick(WEATHER, environment?.weather, 'clear'),
    visible: environment?.visible !== false,
    showPresetDecor: environment?.showPresetDecor !== false,
    assets, layout: tileLayout(environment?.layout, assets),
  };
}

export function hasEnvironment(environment) {
  if (!environment) return false;
  const { scene, layout } = environmentSettings(environment);
  return scene !== 'none' || placedTileCount(layout) > 0;
}

function presetDecorations(settings, style) {
  const { terrain, scenery } = settings;
  return {
    terrain: terrain === 'auto' ? style.terrain : terrain,
    scenery: scenery === 'auto' ? style.scenery : scenery,
  };
}

export function presetTileLayout(environment) {
  const settings = environmentSettings(environment);
  const style = STYLES[settings.scene];
  if (!style || !settings.showPresetDecor) return null;
  const { terrain, scenery } = presetDecorations(settings, style);
  const ground = {
    grass: 'grass', sand: 'sand', stone: 'granite', snow: 'snow', water: 'water', platform: 'wood-platform',
  }[terrain];
  const prop = {
    trees: settings.scene === 'snow' || settings.scene === 'forest' ? 'pine' : 'oak',
    rocks: 'rock', mushrooms: 'mushroom', lanterns: 'lantern', crystals: 'crystal', coral: 'coral',
  }[scenery];
  if (!ground && !prop) return null;
  const layout = settings.layout;
  if (ground) {
    const bottom = (MAP_ROWS - 1) * MAP_COLUMNS;
    const inset = terrain === 'platform' ? 1 : 0;
    for (let column = inset; column < MAP_COLUMNS - inset; column++) layout.terrain[bottom + column] ??= ground;
  }
  if (prop) {
    const aboveGround = (MAP_ROWS - 2) * MAP_COLUMNS;
    layout.props[aboveGround] ??= prop;
    layout.props[aboveGround + MAP_COLUMNS - 2] ??= prop;
  }
  return layout;
}

export function paintEnvironment(context, width, height, environment, offsetX = 0, offsetY = 0, time = 0) {
  if (!environment) return;
  const settings = environmentSettings(environment);
  const { scene, weather, showPresetDecor, layout, assets } = settings;
  const style = STYLES[scene];
  if (!style) {
    paintTileLayout(context, layout, width, height, offsetX, offsetY, assets, time);
    return;
  }
  const rect = (x, y, w, h, color) => {
    const left = Math.round(Math.max(0, x) * width / 32);
    const top = Math.round(Math.max(0, y) * height / 32);
    const right = Math.round(Math.min(32, x + w) * width / 32);
    const bottom = Math.round(Math.min(32, y + h) * height / 32);
    if (right <= left || bottom <= top) return;
    context.fillStyle = color;
    context.fillRect(offsetX + left, offsetY + top, right - left, bottom - top);
  };
  const peak = (x, y, size, color, inverted = false) => {
    for (let row = 0; row < size; row++)
      rect(x - row, y + (inverted ? -row : row), row * 2 + 1, 1, color);
  };
  const tree = (x, y, n, branch, trunk) => {
    rect(x, y - 5, 2, 5, trunk);
    peak(x, y - n, Math.round(n * .5), branch);
    peak(x, y - Math.round(n * .72), Math.round(n * .52), branch);
  };
  const disc = (x, y, radius, color) => {
    for (let dy = -radius; dy <= radius; dy++) {
      const dx = Math.floor(Math.sqrt(radius * radius - dy * dy));
      rect(x - dx, y + dy, dx * 2 + 1, 1, color);
    }
  };

  rect(0, 0, 32, 32, style.sky);
  rect(0, 12, 32, 20, style.bands[0]);
  rect(0, 20, 32, 12, style.bands[1]);

  if (scene === 'cave') {
    rect(0, 0, 32, 3, style.near);
    [2, 12, 21, 29].forEach((x, i) => peak(x, 10 - i % 2 * 3, 7, style.near, true));
    rect(0, 5, 2, 23, style.distant); rect(30, 5, 2, 23, style.distant);
    rect(2, 14, 1, 11, style.near); rect(29, 16, 1, 12, style.near);
  } else if (scene === 'ocean') {
    for (let i = 0; i < 6; i++) {
      rect((i * 11) % 29, 4 + i * 3, 4 + i % 3, 1, '#408f98');
      rect((i * 7 + 4) % 31, 9 + i * 3, 1, 1, '#77bdbe');
    }
    rect(3, 0, 2, 6, '#3b8592'); rect(10, 0, 1, 7, '#397f8d');
    peak(30, 18, 13, style.near); peak(2, 20, 11, style.distant);
  } else if (scene === 'town' || scene === 'ruins') {
    disc(24, 7, 3, style.sun);
    for (let i = 0; i < 5; i++) {
      const x = i * 7 - 1;
      const top = 16 + i % 3 * 2;
      rect(x, top, 5, 28 - top, i % 2 ? style.distant : style.near);
      if (scene === 'town') {
        peak(x + 2, top - 3, 3, '#453a54');
        rect(x + 2, top + 3, 1, 2, '#e8b98f');
      } else {
        rect(x + 1, top - 2, 2, 2, style.distant);
        rect(x + 1, top + 3, 2, 1, '#a0997f');
      }
    }
  } else {
    disc(25, 7, scene === 'desert' ? 4 : 3, style.sun);
    if (scene === 'night') {
      disc(26, 6, 2, style.sky);
      [3, 7, 13, 18, 29, 5].forEach((x, i) => rect(x, 3 + i * 5 % 9, 1, 1, '#c1c4cd'));
    }
    [2, 14, 27].forEach((x, i) => peak(x, (scene === 'desert' ? 18 : 13) + i % 2 * 3, 16, style.distant));
    [4, 23, 31].forEach((x, i) => peak(x, 19 + i % 2 * 3, 12, style.near));
    if (scene === 'snow') [2, 14, 27].forEach((x, i) => peak(x, 13 + i % 2 * 3, 5, '#b3c8d4'));
  }

  const decorations = presetDecorations(settings, style);
  const groundId = decorations.terrain;
  const ground = showPresetDecor && GROUND[groundId];
  if (ground) {
    const [edge, body, base, fleck] = ground;
    const platform = groundId === 'platform';
    const left = platform ? 6 : 0;
    const w = platform ? 20 : 32;
    rect(left, 28, w, platform ? 3 : 4, body);
    rect(left, 28, w, 1, edge);
    rect(left + (platform ? 1 : 0), 31, w - (platform ? 2 : 0), 1, base);
    for (let x = left + 2; x < left + w; x += 4) rect(x, 30 - x % 2, 2, 1, fleck);
  }
  const prop = showPresetDecor ? decorations.scenery : 'none';
  for (const [x, direction] of [[3, 1], [27, -1]]) {
    if (prop === 'trees') {
      tree(x, 28, direction === 1 ? 13 : 9, scene === 'snow' ? '#425c72' : '#244a43', '#746265');
      if (scene === 'snow') peak(x, direction === 1 ? 15 : 19, 4, '#b5c9d3');
    } else if (prop === 'rocks') {
      rect(x - 1, 26, 5, 2, '#4f4e63'); rect(x, 25, 3, 1, '#7d7885'); rect(x + 1, 24, 1, 1, '#92909b');
    } else if (prop === 'mushrooms') {
      rect(x + 1, 25, 1, 3, '#f0cd9b'); rect(x - 1, 23, 5, 2, '#cd6980'); rect(x, 22, 3, 1, '#ef8f8e');
      rect(x + 2, 23, 1, 1, '#ffe3bd');
    } else if (prop === 'lanterns') {
      rect(x + 1, 22, 1, 6, '#604952'); rect(x - 1, 19, 5, 4, '#695163');
      rect(x, 20, 3, 2, '#f7c780'); rect(x + 1, 20, 1, 1, '#ffeeaf');
    } else if (prop === 'crystals') {
      rect(x, 23, 3, 5, '#3b839b'); rect(x + 1, 21, 1, 5, '#8febd5'); rect(x - 2, 26, 2, 2, '#6b9ab9');
    } else if (prop === 'coral') {
      rect(x + 1, 23, 1, 5, '#e396a6'); rect(x - 1, 24, 2, 1, '#af799e'); rect(x + 2, 22, 2, 1, '#f2a7a3');
      rect(x + 3, 21, 1, 2, '#dd889c');
    }
  }

  if (weather === 'fog') {
    rect(0, 18, 15, 2, '#d3d5d344'); rect(11, 21, 21, 2, '#e3e3e348'); rect(0, 24, 25, 2, '#d2d9e445');
  } else if (weather !== 'clear') {
    for (let i = 0; i < 19; i++) {
      const x = (i * 11 + 3) % 32;
      const y = (i * 7 + 2) % 26;
      if (weather === 'rain') { rect(x, y, 1, 2, '#a6cfeb70'); rect(x - 1, y + 2, 1, 1, '#bce1f143'); }
      if (weather === 'snow') rect(x, y, 1, 1, i % 3 ? '#e9f6f6a8' : '#efffff');
      if (weather === 'fireflies' && i % 2 === 0) rect(x, y + 5, 1, 1, i % 4 ? '#bcde8da8' : '#faeaa4');
    }
  }
  paintTileLayout(context, layout, width, height, offsetX, offsetY, assets, time);
}
