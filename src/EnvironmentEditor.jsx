import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowDownToLine, Eraser, FileDown, Layers, Pencil, Undo2 } from 'lucide-react';
import { linePoints } from './studio';
import { paintEnvironment, presetTileLayout } from './environment';
import { MAP_COLUMNS, MAP_ROWS, TILE_SIZE, environmentTile, environmentTileLibrary, environmentTileset, paintTileset, placedTileCount } from './environmentTiles';
import { useEnvironmentTime } from './environmentAnimation';
import { TileImage } from './EnvironmentTileEditor';

const LAYERS = [['terrain', 'Terrain'], ['props', 'Props']];
const DEFAULT_BRUSHES = { terrain: 'grass', props: 'pine' };

export function EnvironmentLayoutEditor({ Bitmap, project, frame, draft, changeLayout, editTile, active }) {
  const [layer, setLayer] = useState('terrain');
  const [brushes, setBrushes] = useState(DEFAULT_BRUSHES);
  const [eraser, setEraser] = useState(false);
  const [cell, setCell] = useState([0, 0]);
  const [showSprite, setShowSprite] = useState(false);
  const [undoCount, setUndoCount] = useState(0);
  const canvas = useRef(null);
  const drawing = useRef(null);
  const history = useRef([]);
  const layout = useRef(draft.layout);
  layout.current = draft.layout;
  const time = useEnvironmentTime(draft, active);

  useLayoutEffect(() => {
    if (!active) return;
    const target = canvas.current;
    const context = target.getContext('2d');
    context.clearRect(0, 0, target.width, target.height);
    paintEnvironment(context, target.width, target.height, draft, 0, 0, time);
  }, [draft, time, active]);

  function remember(previous, showPresetDecor) {
    history.current = [...history.current.slice(-39), { layout: previous, showPresetDecor }];
    setUndoCount(history.current.length);
  }

  function undo() {
    if (drawing.current || !history.current.length) return;
    const previous = history.current.pop();
    layout.current = previous.layout;
    changeLayout(previous.layout, previous.showPresetDecor);
    setUndoCount(history.current.length);
  }

  function stamp(points, tile, targetLayer) {
    const previous = layout.current;
    const cells = previous[targetLayer].slice();
    let changed = false;
    for (const [x, y] of points) {
      const index = y * MAP_COLUMNS + x;
      if (cells[index] === tile) continue;
      cells[index] = tile;
      changed = true;
    }
    if (!changed) return;
    if (!drawing.current || !drawing.current.changed) remember(previous);
    if (drawing.current) drawing.current.changed = true;
    const next = { ...previous, [targetLayer]: cells };
    layout.current = next;
    changeLayout(next);
  }

  function locate(event) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = Math.floor((event.clientX - bounds.left) * MAP_COLUMNS / bounds.width);
    const y = Math.floor((event.clientY - bounds.top) * MAP_ROWS / bounds.height);
    return [Math.max(0, Math.min(MAP_COLUMNS - 1, x)), Math.max(0, Math.min(MAP_ROWS - 1, y))];
  }

  function pointerDown(event) {
    if (event.button !== 0 || drawing.current) return;
    const point = locate(event);
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    setCell(point);
    drawing.current = {
      pointer: event.pointerId, point, layer, tile: eraser ? null : brushes[layer], changed: false,
    };
    stamp([point], drawing.current.tile, layer);
  }

  function pointerMove(event) {
    if (drawing.current && drawing.current.pointer !== event.pointerId) return;
    const point = locate(event);
    setCell(point);
    if (!drawing.current) return;
    const stroke = drawing.current;
    if (stroke.point[0] === point[0] && stroke.point[1] === point[1]) return;
    stamp(linePoints(stroke.point, point), stroke.tile, stroke.layer);
    stroke.point = point;
  }

  function pointerEnd(event) {
    if (drawing.current?.pointer === event.pointerId) drawing.current = null;
  }

  function keyboard(event) {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      undo();
      return;
    }
    const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const direction = directions[event.key];
    if (direction) {
      event.preventDefault();
      setCell(([x, y]) => [Math.max(0, Math.min(MAP_COLUMNS - 1, x + direction[0])),
        Math.max(0, Math.min(MAP_ROWS - 1, y + direction[1]))]);
    } else if ([' ', 'Enter', 'Delete', 'Backspace'].includes(event.key)) {
      event.preventDefault();
      const remove = event.key === 'Delete' || event.key === 'Backspace' || eraser;
      stamp([cell], remove ? null : brushes[layer], layer);
    }
  }

  const index = cell[1] * MAP_COLUMNS + cell[0];
  const currentTile = environmentTile(draft.layout[layer][index], draft.assets);
  const count = placedTileCount(draft.layout);
  const fromPreset = presetTileLayout(draft);

  return <div className="layout-editor">
    <div className="layout-tools">
      <div className="segments" role="group" aria-label="Tile layer">
        {LAYERS.map(([id, name]) => <button key={id} aria-pressed={id === layer} onClick={() => setLayer(id)}>{name}</button>)}
      </div>
      <div className="layout-palette" role="group" aria-label={layer === 'terrain' ? 'Terrain tiles' : 'Prop tiles'}>
        {environmentTileLibrary(draft.assets).filter(tile => tile.layer === layer).map(tile => <button key={tile.id} className="layout-tile"
          aria-pressed={!eraser && brushes[layer] === tile.id} onClick={() => {
            setBrushes({ ...brushes, [layer]: tile.id });
            setEraser(false);
          }}>
          <span className="checker layout-tile-art"><TileImage tile={tile} /></span>
          <span>{tile.name}</span>
        </button>)}
      </div>
      <div className="layout-toolbar">
        <button className="secondary-button" aria-pressed={!eraser} onClick={() => setEraser(false)}><Pencil size={14} /> Stamp</button>
        <button className="secondary-button" aria-pressed={eraser} onClick={() => setEraser(true)}><Eraser size={14} /> Erase</button>
        <button className="secondary-button" disabled={!undoCount} onClick={undo}><Undo2 size={14} /> Undo tile edit</button>
        <button className="secondary-button" onClick={() => editTile(brushes[layer])}>Edit selected tile</button>
      </div>
      {fromPreset && <button className="secondary-button layout-convert" onClick={() => {
        remember(layout.current, draft.showPresetDecor);
        layout.current = fromPreset;
        changeLayout(fromPreset, false);
      }}><Layers size={14} /> Convert preset to tiles</button>}
    </div>

    <div className="layout-workspace">
      <div className={'layout-board checker ' + (eraser ? 'layout-eraser' : '')} tabIndex={0} role="group"
        aria-label="Environment layout grid" aria-describedby="layout-grid-help layout-cell"
        onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerEnd}
        onPointerCancel={pointerEnd} onLostPointerCapture={pointerEnd} onKeyDown={keyboard}>
        <canvas ref={canvas} className="bitmap layout-canvas" width={MAP_COLUMNS * TILE_SIZE} height={MAP_ROWS * TILE_SIZE} aria-hidden="true" />
        {showSprite && <div className="layout-avatar"><Bitmap project={project} frame={frame} /></div>}
        <div className="layout-lines" aria-hidden="true" />
        <span className="layout-cursor" aria-hidden="true" style={{
          left: cell[0] / MAP_COLUMNS * 100 + '%', top: cell[1] / MAP_ROWS * 100 + '%',
        }} />
      </div>
      <div className="layout-board-meta">
        <span id="layout-cell" aria-live="polite">{cell[0] + 1}, {cell[1] + 1} · {currentTile?.name || 'Empty'}</span>
        <label><input type="checkbox" checked={showSprite} onChange={event => setShowSprite(event.target.checked)} /> Show sprite</label>
      </div>
      <p id="layout-grid-help">Click or drag to place tiles. Use arrow keys to move and Space to stamp.</p>
      <p className="layout-count">{count} placed {count === 1 ? 'tile' : 'tiles'} · {MAP_COLUMNS} × {MAP_ROWS} cells</p>
    </div>
  </div>;
}

export function EnvironmentTilesetPreview({ draft, download }) {
  const [onlyUsed, setOnlyUsed] = useState(false);
  const [scale, setScale] = useState(1);
  const ref = useRef(null);
  const atlas = environmentTileset(draft.layout, { onlyUsed, scale, assets: draft.assets });
  const count = atlas.entries.length;
  const used = placedTileCount(draft.layout);

  useLayoutEffect(() => {
    if (!ref.current) return;
    const target = ref.current;
    const context = target.getContext('2d');
    context.clearRect(0, 0, target.width, target.height);
    paintTileset(context, atlas, draft.assets);
  }, [atlas, draft.assets]);

  return <div className="tileset-preview-panel">
    <div className="tileset-controls">
      <label className="field-label">Tiles to export
        <select aria-label="Tiles to export" value={onlyUsed ? 'used' : 'all'} onChange={event => setOnlyUsed(event.target.value === 'used')}>
          <option value="all">All terrain and props</option>
          <option value="used">Placed tiles only</option>
        </select>
      </label>
      <label className="field-label">Tile size
        <select aria-label="Tile size" value={scale} onChange={event => setScale(Number(event.target.value))}>
          {[1, 2, 4].map(value => <option key={value} value={value}>{TILE_SIZE * value} × {TILE_SIZE * value} px</option>)}
        </select>
      </label>
    </div>
    <div className="tileset-atlas checker">
      {count ? <canvas ref={ref} width={atlas.width} height={atlas.height} className="bitmap"
        style={{ width: atlas.columns * 40 }} aria-label="Tileset preview" />
        : <p>Place a tile in Layout or export the full library.</p>}
    </div>
    <div className="tileset-details">
      <span>{count} {count === 1 ? 'tile' : 'tiles'} · {atlas.frameCount} frames · {atlas.width} × {atlas.height} px</span>
      <span>{used} placements in the map</span>
    </div>
    <div className="tileset-downloads">
      <button className="primary-button" disabled={!count} onClick={() => download(draft.layout, atlas, 'png', draft.assets)}>
        <ArrowDownToLine size={15} /> Download tileset PNG
      </button>
      <button className="secondary-button" disabled={!count} onClick={() => download(draft.layout, atlas, 'map', draft.assets)}>
        <FileDown size={15} /> Download map JSON
      </button>
    </div>
    <p>The map JSON lists both layout layers, animation frames, and playback speeds. Use the same export settings for the PNG and JSON.</p>
  </div>;
}
