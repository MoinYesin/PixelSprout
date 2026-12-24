export const TILE_SIZE = 8;
export const MAP_COLUMNS = 8;
export const MAP_ROWS = 8;
export const MAX_TILE_FRAMES = 32;
export const MAX_CUSTOM_TILES = 128;
export const TILE_COLLISIONS = ['none', 'solid', 'one-way', 'water'];

const palettes = {
  earth: { a: '#35483e', b: '#684735', c: '#926344', d: '#ba8b58', e: '#638c42', f: '#a2bf67', g: '#d9dc89' },
  stone: { a: '#373e57', b: '#555e76', c: '#78859a', d: '#9faec0', e: '#d1dce6', f: '#92b5c6' },
  wood: { a: '#44313d', b: '#674839', c: '#93603f', d: '#c48952', e: '#ecc087', f: '#f9dfa5' },
  garden: { a: '#273d3c', b: '#346453', c: '#4b895c', d: '#79b36a', e: '#c4de8d', f: '#8e6349', g: '#ce9766' },
  water: { a: '#234b66', b: '#2b7188', c: '#419caa', d: '#74cbd3', e: '#c2f4e8' },
  sand: { a: '#7d5651', b: '#ac7459', c: '#d29e66', d: '#edc789', e: '#ffe0a5' },
  magic: { a: '#373855', b: '#655680', c: '#a9729f', d: '#ef8f9a', e: '#ffcfad', f: '#805849' },
  gem: { a: '#26374f', b: '#4c658c', c: '#5e9fb2', d: '#80dbd8', e: '#b6fff3' },
  glow: { a: '#513b44', b: '#96605b', c: '#e39a5b', d: '#f8cb79', e: '#ffedab' },
};

function tile(id, name, layer, palette, collision, rows) {
  return { id, name, layer, palette: palettes[palette], collision, rows: rows.trim().split(/\s+/) };
}

export const ENVIRONMENT_TILES = [
  tile('grass', 'Grass block', 'terrain', 'earth', 'solid', `
    ffgefffg ffeffeef befbfebb bccbccbc cbcbccbc ccbcdccb bbcbbcbc abaaabab
  `),
  tile('dirt', 'Dirt block', 'terrain', 'earth', 'solid', `
    cbccbccb bccbccbc cccbcdcc bcbccbbc cbcccbbc cccbcbcc bccbccbc cbbcbccb
  `),
  tile('sand', 'Sand block', 'terrain', 'sand', 'solid', `
    ddeededd cddcddcd dccdddcc cdcccdcd dcdccdcc cccdcccd cbcbbcbc bbbbbbab
  `),
  tile('granite', 'Stone block', 'terrain', 'stone', 'solid', `
    cddddddc dcbbccbd dbcccbbd ccbbcccc dbbbbccd dccbbdbd cdbccbdd abaaaaab
  `),
  tile('snow', 'Snow block', 'terrain', 'stone', 'solid', `
    eeeeeefe eefeeefe dfeffffd cddcddcd cbcbccbc bccbccbb bcbbcbcb abaaabab
  `),
  tile('water', 'Water tile', 'terrain', 'water', 'water', `
    dedddeed dccddccd cbcbbbcb bbbbbcbc bcbccbbb bbbcbccb bbccbbbb abaaaaab
  `),
  tile('wood-platform', 'Wood platform', 'terrain', 'wood', 'one-way', `
    ........ ........ eeeeeeee dcdcdcdd ccbccbcc aaaaaaaa ........ ........
  `),
  tile('stone-platform', 'Stone platform', 'terrain', 'stone', 'one-way', `
    ........ ........ dddddddd cbbccbbc bcbbbcbb aaaaaaaa ........ ........
  `),
  tile('bridge', 'Rope bridge', 'terrain', 'wood', 'one-way', `
    ........ ........ e..e...e e..e...e eddeedee dccccccd aaaaaaaa ........
  `),
  tile('pine', 'Pine tree', 'props', 'garden', 'none', `
    ...d.... ..dcd... ...cc... ..dccb.. .dccbcb. dccbbbbb ..bfb... ..fgf...
  `),
  tile('oak', 'Oak tree', 'props', 'garden', 'none', `
    ..ddd... .ddcdd.. ddccbcc. dcbbcbcb .cbbbbb. ..bfb... ...fg... ..fgf...
  `),
  tile('palm', 'Palm tree', 'props', 'garden', 'none', `
    .dd..ddd .dddcdc. dccdcbdc ..cf.c.. ...g.... ...f.... ..gf.... ..ff....
  `),
  tile('rock', 'Rock', 'props', 'stone', 'none', `
    ........ ........ ...cd... ..cdcc.. .dcdcb.. .cdbccc. ccbbcbcb abaaaaab
  `),
  tile('boulder', 'Boulder', 'props', 'stone', 'none', `
    ........ ..cdc... .cdcccb. dcdbccbb dccbcccb cdbbccbb cbbbcbbb aaaaaaaa
  `),
  tile('mushroom', 'Mushroom', 'props', 'magic', 'none', `
    ........ ..ddd... .deddd.. ddddedc. ccccccb. ...ef... ...ef... ..fef...
  `),
  tile('crystal', 'Crystal', 'props', 'gem', 'none', `
    ....e... ...ded.. ...ded.. .c..dc.. bcd.dc.. bcd.dc.. abdbdcb. .aaaaaa.
  `),
  tile('lantern', 'Lantern', 'props', 'glow', 'none', `
    ...bb... ..b..b.. ..bbba.. .bddcb.. .bedcb.. .bedcb.. .bcccb.. ..aaa...
  `),
  tile('crate', 'Crate', 'props', 'wood', 'solid', `
    ........ .aaaaaa. .edddca. .decaca. .dcecaa. .dcecaa. .edddca. .aaaaaa.
  `),
  tile('barrel', 'Barrel', 'props', 'wood', 'none', `
    ........ ..edca.. .dccbca. .edccca. .ebbbba. .dcdcca. .ddccba. ..aaaa..
  `),
  tile('cactus', 'Cactus', 'props', 'garden', 'none', `
    ...dd... ...dcb.. .dc.cb.. .dcccb.. ..bcb... ...cb.b. ..bcbbb. ..bbb...
  `),
  tile('coral', 'Coral', 'props', 'magic', 'none', `
    .....d.. ..d.dd.. .cd.d..c .ccdcdc. ..bcccb. ...bcc.. ..bccb.. ..bbb...
  `),
  tile('flowers', 'Flowers', 'props', 'garden', 'none', `
    ........ ........ ...e..g. ..edegeg ...e..g. ...d.cd. .b.d.dd. bccbbdcc
  `),
];

const TILES_BY_ID = new Map(ENVIRONMENT_TILES.map(item => [item.id, item]));
const normalizedAssets = new WeakMap();
const builtInPixels = new WeakMap();
export const isBuiltInTile = id => TILES_BY_ID.has(id);

export function tileAssets(value) {
  if (!Array.isArray(value)) return [];
  if (normalizedAssets.has(value)) return normalizedAssets.get(value);
  const found = new Map();
  for (const item of value.slice(0, MAX_CUSTOM_TILES + ENVIRONMENT_TILES.length)) {
    if (!item || typeof item.id !== 'string' || !/^[a-z0-9-]{1,60}$/i.test(item.id)) continue;
    const builtIn = TILES_BY_ID.get(item.id);
    const layer = builtIn?.layer || item.layer;
    if (!['terrain', 'props'].includes(layer) || !Array.isArray(item.frames) || !item.frames.length) continue;
    const frames = item.frames.slice(0, MAX_TILE_FRAMES).map(frame => Array.from({ length: TILE_SIZE ** 2 }, (_, index) => {
      const color = frame?.[index];
      return typeof color === 'string' && /^#(?:[0-9a-f]{6}|[0-9a-f]{8})$/i.test(color) ? color.toLowerCase() : null;
    }));
    found.set(item.id, {
      id: item.id, layer, frames, name: typeof item.name === 'string' && item.name.trim() ? item.name.trim().slice(0, 40) : builtIn?.name || 'Untitled tile',
      fps: Number.isInteger(item.fps) && item.fps >= 1 && item.fps <= 24 ? item.fps : 6,
      collision: TILE_COLLISIONS.includes(item.collision) ? item.collision : builtIn?.collision || 'none',
    });
  }
  const result = [...found.values()];
  normalizedAssets.set(value, result);
  normalizedAssets.set(result, result);
  return result;
}

export const environmentTile = (id, assets = []) => assets.find(item => item.id === id) || TILES_BY_ID.get(id);

export function environmentTileLibrary(assets = []) {
  const changes = new Map(assets.map(item => [item.id, item]));
  return [...ENVIRONMENT_TILES.map(tile => changes.get(tile.id) || tile), ...assets.filter(tile => !TILES_BY_ID.has(tile.id))];
}

export function tilePixels(tile, frame = 0) {
  if (!tile) return Array(TILE_SIZE ** 2).fill(null);
  if (tile.frames) return tile.frames[frame] || tile.frames[0];
  if (!builtInPixels.has(tile)) builtInPixels.set(tile, tile.rows.flatMap(row => [...row].map(pixel => tile.palette[pixel] || null)));
  return builtInPixels.get(tile);
}

export function tileLayout(layout, assets) {
  const layer = name => Array.from({ length: MAP_COLUMNS * MAP_ROWS }, (_, index) => {
    const tileId = layout?.[name]?.[index];
    return environmentTile(tileId, assets)?.layer === name ? tileId : null;
  });
  return { terrain: layer('terrain'), props: layer('props') };
}

export function placedTileCount(layout) {
  return (layout?.terrain?.filter(Boolean).length || 0) + (layout?.props?.filter(Boolean).length || 0);
}

export function paintTile(context, tile, x, y, width = TILE_SIZE, height = TILE_SIZE, frame = 0) {
  if (!tile) return;
  const pixels = tilePixels(tile, frame);
  for (let rowIndex = 0; rowIndex < TILE_SIZE; rowIndex++) {
    const top = Math.round(y + rowIndex * height / TILE_SIZE);
    const bottom = Math.round(y + (rowIndex + 1) * height / TILE_SIZE);
    if (bottom <= top) continue;
    for (let column = 0; column < TILE_SIZE; column++) {
      const color = pixels[rowIndex * TILE_SIZE + column];
      if (!color) continue;
      const left = Math.round(x + column * width / TILE_SIZE);
      const right = Math.round(x + (column + 1) * width / TILE_SIZE);
      if (right <= left) continue;
      context.fillStyle = color;
      context.fillRect(left, top, right - left, bottom - top);
    }
  }
}

export function paintTileLayout(context, layout, width, height, offsetX = 0, offsetY = 0, assets = [], time = 0) {
  const cellWidth = width / MAP_COLUMNS;
  const cellHeight = height / MAP_ROWS;
  for (const layer of [layout.terrain, layout.props]) {
    layer.forEach((id, index) => {
      if (!id) return;
      const x = offsetX + index % MAP_COLUMNS * cellWidth;
      const y = offsetY + Math.floor(index / MAP_COLUMNS) * cellHeight;
      const tile = environmentTile(id, assets);
      const frame = tile?.frames?.length > 1 ? Math.floor(time * tile.fps / 1000) % tile.frames.length : 0;
      paintTile(context, tile, x, y, cellWidth, cellHeight, frame);
    });
  }
}

export function environmentTileset(layout, { onlyUsed = false, scale = 1, assets = [] } = {}) {
  const used = new Set([...layout.terrain, ...layout.props]);
  const tiles = environmentTileLibrary(assets).filter(tile => !onlyUsed || used.has(tile.id));
  const tileSize = TILE_SIZE * ([1, 2, 4].includes(scale) ? scale : 1);
  const frameCount = tiles.reduce((count, tile) => count + (tile.frames?.length || 1), 0);
  const columns = Math.min(frameCount, frameCount > 96 ? Math.ceil(Math.sqrt(frameCount)) : 6);
  const rows = columns ? Math.ceil(frameCount / columns) : 0;
  let slot = 0;
  const entries = tiles.map((tile, index) => {
    const frames = Array.from({ length: tile.frames?.length || 1 }, (_, frame) => {
      const position = slot++;
      return { frame, x: position % columns * tileSize, y: Math.floor(position / columns) * tileSize, width: tileSize, height: tileSize };
    });
    const { x, y, width, height } = frames[0];
    return {
      index, id: tile.id, name: tile.name, layer: tile.layer, collision: tile.collision,
      x, y, width, height, fps: frames.length > 1 ? tile.fps : 0, frames,
    };
  });
  return { entries, columns, rows, tileSize, frameCount, onlyUsed, width: columns * tileSize, height: rows * tileSize };
}

export function paintTileset(context, tileset, assets) {
  for (const entry of tileset.entries) {
    const tile = environmentTile(entry.id, assets);
    for (const frame of entry.frames) paintTile(context, tile, frame.x, frame.y, frame.width, frame.height, frame.frame);
  }
}

export function tileStrip(tile, scale = 1) {
  const size = TILE_SIZE * ([1, 2, 4].includes(scale) ? scale : 1);
  const frames = Array.from({ length: tile.frames?.length || 1 }, (_, frame) => ({ frame, x: frame * size, y: 0, width: size, height: size }));
  return { frames, tileWidth: size, tileHeight: size, width: frames.length * size, height: size };
}

export function environmentMap(layout, tileset, image) {
  const indices = new Map(tileset.entries.map(tile => [tile.id, tile.index]));
  return {
    version: 2,
    tileset: {
      image, width: tileset.width, height: tileset.height, columns: tileset.columns, rows: tileset.rows,
      tileWidth: tileset.tileSize, tileHeight: tileset.tileSize, tiles: tileset.entries,
    },
    map: {
      columns: MAP_COLUMNS, rows: MAP_ROWS,
      layers: ['terrain', 'props'].map(name => ({ name, cells: layout[name].map(id => indices.get(id) ?? null) })),
    },
  };
}
