import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowDownToLine, Copy, Eraser, FileDown, Pause, Pencil, Play, Plus, Trash2, Undo2 } from 'lucide-react';
import { id, linePoints, PALETTE } from './studio';
import { environmentTile, environmentTileLibrary, isBuiltInTile, MAX_CUSTOM_TILES, MAX_TILE_FRAMES, paintTile, TILE_COLLISIONS, tilePixels, TILE_SIZE } from './environmentTiles';
import { makeMotion, motionBounds } from './motion';
import { PROP_MOTIONS } from './propMotion';

export function TileImage({ tile, frame = 0, className = 'bitmap' }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const context = ref.current.getContext('2d');
    context.clearRect(0, 0, TILE_SIZE, TILE_SIZE);
    paintTile(context, tile, 0, 0, TILE_SIZE, TILE_SIZE, frame);
  }, [tile, frame]);
  return <canvas ref={ref} className={className} width={TILE_SIZE} height={TILE_SIZE} aria-hidden="true" />;
}

const blankPixels = () => Array(TILE_SIZE ** 2).fill(null);

function editableTile(tile) {
  return {
    id: tile.id, name: tile.name, layer: tile.layer, collision: tile.collision,
    fps: tile.fps || 6, frames: tile.frames || [tilePixels(tile)],
  };
}

function PropMotion({ pixels, hasAnimation, apply, copy, canCopy }) {
  const [preset, setPreset] = useState(PROP_MOTIONS[0]);
  const [amount, setAmount] = useState(100);
  const [previewIndex, setPreviewIndex] = useState(null);
  const frames = useMemo(() => {
    const project = { w: TILE_SIZE, h: TILE_SIZE };
    const layer = { id: 'prop', visible: true };
    const frame = { pixels: { prop: pixels } };
    const bounds = motionBounds(project, frame, layer);
    return makeMotion(project, frame, layer, preset, bounds, { amount: amount / 100 })?.map(item => item.pixels.prop);
  }, [pixels, preset, amount]);
  const playing = previewIndex !== null;
  const previewFrames = frames || [pixels];

  useEffect(() => {
    if (!frames || !playing) return;
    const timer = setInterval(() => setPreviewIndex(index => (index + 1) % frames.length), 1000 / preset.fps);
    return () => clearInterval(timer);
  }, [frames, playing, preset.fps]);

  return <div className="prop-motion">
    <div className="prop-motion-art checker"><TileImage tile={{ frames: previewFrames }} frame={(previewIndex ?? 0) % previewFrames.length} /></div>
    <div className="prop-motion-controls">
      <label className="field-label">Motion preset
        <select aria-label="Prop motion preset" value={preset.id} onChange={event => {
          setPreset(PROP_MOTIONS.find(item => item.id === event.target.value));
          setPreviewIndex(null);
        }}>
          {PROP_MOTIONS.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
      <label className="motion-setting">
        <span>Motion amount <small aria-hidden="true">{amount}%</small></span>
        <input type="range" min="50" max="150" step="25" value={amount} aria-valuetext={amount + '%'}
          onChange={event => { setAmount(Number(event.target.value)); setPreviewIndex(null); }} />
      </label>
      <p role="status">{frames
        ? preset.description + ' · ' + frames.length + ' frames at ' + preset.fps + ' FPS'
        : pixels.some(Boolean) ? 'This frame has too little room for the preset. Try a light effect or a higher amount.'
          : 'Draw on this frame to preview a loop.'}</p>
      <div className="layout-toolbar">
        <button className="secondary-button" disabled={!frames} onClick={() => setPreviewIndex(playing ? null : 0)}>
          {playing ? <Pause size={14} /> : <Play size={14} />}{playing ? 'Pause motion preview' : 'Preview prop motion'}
        </button>
        {!hasAnimation && <button className="primary-button" disabled={!frames} onClick={() => {
          apply(frames, preset.fps);
          setPreviewIndex(null);
        }}>Apply prop motion</button>}
        <button className={hasAnimation ? 'primary-button' : 'secondary-button'} disabled={!frames || !canCopy}
          onClick={() => copy(frames, preset)}>Save animated copy</button>
      </div>
    </div>
  </div>;
}

function TileArt({ tile, store, download, createVariant }) {
  const [index, setIndex] = useState(0);
  const [playhead, setPlayhead] = useState(null);
  const [color, setColor] = useState('#a8ec72');
  const [eraser, setEraser] = useState(false);
  const [cursor, setCursor] = useState([0, 0]);
  const [undoCount, setUndoCount] = useState(0);
  const [scale, setScale] = useState(1);
  const [name, setName] = useState(tile.name);
  const [motionOpen, setMotionOpen] = useState(false);
  const stroke = useRef(null);
  const history = useRef([]);
  const asset = editableTile(tile);
  const { frames, fps } = asset;
  const active = Math.min(index, frames.length - 1);
  const edits = useRef(frames);
  edits.current = frames;
  const shown = playhead === null ? active : playhead % frames.length;
  const playing = playhead !== null;
  const swatches = [...new Set([...frames[active].filter(Boolean), ...PALETTE])].slice(0, 36);

  useEffect(() => {
    if (!playing) return;
    const interval = setInterval(() => setPlayhead(value => (value + 1) % frames.length), 1000 / fps);
    return () => clearInterval(interval);
  }, [playing, frames.length, fps]);

  function remember(previous) {
    history.current = [...history.current.slice(-29), { frames: previous, active, fps }];
    setUndoCount(history.current.length);
  }

  function undo() {
    if (!history.current.length || stroke.current) return;
    const previous = history.current.pop();
    setPlayhead(null);
    setIndex(previous.active);
    edits.current = previous.frames;
    store({ ...asset, frames: previous.frames, fps: previous.fps });
    setUndoCount(history.current.length);
  }

  function changeFrames(next, selection, nextFps = fps) {
    remember(edits.current);
    edits.current = next;
    setPlayhead(null);
    setIndex(selection);
    store({ ...asset, frames: next, fps: nextFps });
  }

  function addFrame(duplicate) {
    if (frames.length >= MAX_TILE_FRAMES) return;
    const next = frames.slice();
    next.splice(active + 1, 0, duplicate ? frames[active].slice() : blankPixels());
    changeFrames(next, active + 1);
  }

  function removeFrame() {
    if (frames.length < 2) return;
    const next = frames.filter((_, i) => i !== active);
    changeFrames(next, Math.min(active, next.length - 1));
  }

  function paint(points, value) {
    const previous = edits.current;
    const pixels = previous[active].slice();
    let changed = false;
    for (const [x, y] of points) {
      const pixel = y * TILE_SIZE + x;
      if (pixels[pixel] === value) continue;
      pixels[pixel] = value;
      changed = true;
    }
    if (!changed) return;
    if (!stroke.current || !stroke.current.changed) remember(previous);
    if (stroke.current) stroke.current.changed = true;
    const next = previous.map((frame, i) => i === active ? pixels : frame);
    edits.current = next;
    store({ ...asset, frames: next });
  }

  function pixelAt(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    return [
      Math.max(0, Math.min(TILE_SIZE - 1, Math.floor((event.clientX - rect.left) / rect.width * TILE_SIZE))),
      Math.max(0, Math.min(TILE_SIZE - 1, Math.floor((event.clientY - rect.top) / rect.height * TILE_SIZE))),
    ];
  }

  function pointerDown(event) {
    if (stroke.current || event.button !== 0) return;
    setPlayhead(null);
    const point = pixelAt(event);
    setCursor(point);
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    stroke.current = { pointer: event.pointerId, point, value: eraser ? null : color, changed: false };
    paint([point], stroke.current.value);
  }

  function pointerMove(event) {
    const current = stroke.current;
    if (current && current.pointer !== event.pointerId) return;
    const point = pixelAt(event);
    setCursor(point);
    if (!current || (current.point[0] === point[0] && current.point[1] === point[1])) return;
    paint(linePoints(current.point, point), current.value);
    current.point = point;
  }

  function pointerEnd(event) {
    if (stroke.current?.pointer === event.pointerId) stroke.current = null;
  }

  function keyboard(event) {
    const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const direction = directions[event.key];
    if (direction) {
      event.preventDefault();
      setCursor(([x, y]) => [Math.max(0, Math.min(TILE_SIZE - 1, x + direction[0])),
        Math.max(0, Math.min(TILE_SIZE - 1, y + direction[1]))]);
    } else if ([' ', 'Enter', 'Delete', 'Backspace'].includes(event.key)) {
      event.preventDefault();
      setPlayhead(null);
      paint([cursor], eraser || event.key === 'Delete' || event.key === 'Backspace' ? null : color);
    } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      undo();
    }
  }

  function rename() {
    const next = name.trim();
    if (next && next !== tile.name) store({ ...asset, name: next });
    else setName(tile.name);
  }

  return <>
    <div className="tile-art-body">
      <div className="tile-art-tools">
        <label className="field-label tile-name">Tile name
          <input value={name} maxLength={40} onChange={event => setName(event.target.value)} onBlur={rename}
            onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur(); }} />
        </label>
        <div className="tile-art-fields">
          <label className="field-label">Collision
            <select aria-label="Tile collision" value={asset.collision} onChange={event => store({ ...asset, collision: event.target.value })}>
              {TILE_COLLISIONS.map(value => <option key={value}>{value}</option>)}
            </select>
          </label>
          <label className="field-label">FPS
            <select aria-label="Tile frames per second" value={fps} onChange={event => store({ ...asset, fps: Number(event.target.value) })}>
              {Array.from({ length: 24 }, (_, i) => <option key={i + 1}>{i + 1}</option>)}
            </select>
          </label>
        </div>
        <div className="layout-toolbar" role="group" aria-label="Tile drawing tools">
          <button className="secondary-button" aria-pressed={!eraser} onClick={() => setEraser(false)}><Pencil size={14} /> Pencil</button>
          <button className="secondary-button" aria-pressed={eraser} onClick={() => setEraser(true)}><Eraser size={14} /> Erase pixel</button>
          <button className="secondary-button" disabled={!undoCount} onClick={undo}><Undo2 size={14} /> Undo pixel edit</button>
        </div>
        <div className="tile-art-colors" role="group" aria-label="Tile colors">
          {swatches.map(swatch => <button key={swatch} className="swatch" aria-label={'Tile color ' + swatch}
            aria-pressed={!eraser && swatch === color} style={{ '--swatch': swatch }}
            onClick={() => { setColor(swatch); setEraser(false); }} />)}
        </div>
        <label className="field-label tile-custom-color">Custom color
          <input type="color" value={color.slice(0, 7)} onChange={event => { setColor(event.target.value); setEraser(false); }} />
        </label>
      </div>
      <div className="tile-art-workspace">
        <div className={'layout-board checker tile-art-board ' + (eraser ? 'layout-eraser' : '')} role="group" tabIndex={0}
          aria-label="Tile pixel canvas" aria-describedby="tile-pixel-help" onPointerDown={pointerDown} onPointerMove={pointerMove}
          onPointerUp={pointerEnd} onPointerCancel={pointerEnd} onLostPointerCapture={pointerEnd} onKeyDown={keyboard}>
          <TileImage tile={tile} frame={shown} className="bitmap layout-canvas" />
          <div className="layout-lines" aria-hidden="true" />
          {!playing && <span className="layout-cursor" aria-hidden="true" style={{ left: cursor[0] * 100 / TILE_SIZE + '%', top: cursor[1] * 100 / TILE_SIZE + '%' }} />}
        </div>
        <p id="tile-pixel-help">Draw on the 8 × 8 grid. Arrow keys move the cursor, Space paints, and Delete erases.</p>
      </div>
    </div>
    <div className="tile-frame-bar">
      <div className="layout-toolbar">
        <button className="secondary-button" disabled={frames.length < 2}
          onClick={() => setPlayhead(playing ? null : active)}>{playing ? <Pause size={14} /> : <Play size={14} />}
          {playing ? 'Pause tile' : 'Play tile'}</button>
        <button className="secondary-button" disabled={frames.length >= MAX_TILE_FRAMES} onClick={() => addFrame(false)}><Plus size={14} /> Add tile frame</button>
        <button className="secondary-button" disabled={frames.length >= MAX_TILE_FRAMES} onClick={() => addFrame(true)}><Copy size={14} /> Duplicate frame</button>
        <button className="secondary-button" disabled={frames.length < 2} onClick={removeFrame}><Trash2 size={14} /> Delete frame</button>
      </div>
      <div className="tile-frames" role="group" aria-label="Tile frames">
        {frames.map((_, i) => <button key={i} className="layout-tile" aria-pressed={i === shown} aria-label={'Tile frame ' + (i + 1)}
          onClick={() => { setPlayhead(null); setIndex(i); }}>
          <span className="checker layout-tile-art"><TileImage tile={tile} frame={i} /></span><span>{i + 1}</span>
        </button>)}
      </div>
    </div>
    {asset.layer === 'props' && <details className="prop-motion-panel" onToggle={event => setMotionOpen(event.currentTarget.open)}>
      <summary>Subtle prop motion</summary>
      {motionOpen && <PropMotion pixels={frames[active]} hasAnimation={frames.length > 1} canCopy={Boolean(createVariant)}
        apply={(next, nextFps) => changeFrames(next, 0, nextFps)}
        copy={(next, preset) => createVariant({
          ...asset, name: (asset.name + ' ' + preset.name).slice(0, 40), frames: next, fps: preset.fps,
        })} />}
    </details>}
    <div className="tile-art-exports">
      <label className="field-label">Export size <select aria-label="Tile export size" value={scale} onChange={event => setScale(Number(event.target.value))}>
        {[1, 2, 4].map(value => <option key={value} value={value}>{TILE_SIZE * value} × {TILE_SIZE * value} px</option>)}
      </select></label>
      <button className="secondary-button" onClick={() => download(asset, scale, 'png')}><ArrowDownToLine size={15} /> Download tile PNG</button>
      <button className="secondary-button" onClick={() => download(asset, scale, 'json')}><FileDown size={15} /> Download tile JSON</button>
    </div>
  </>;
}

export function EnvironmentTileEditor({ assets, selectedId, select, store, download }) {
  const library = environmentTileLibrary(assets);
  const selected = environmentTile(selectedId, assets) || library[0];
  const maxAssets = assets.filter(tile => !isBuiltInTile(tile.id)).length >= MAX_CUSTOM_TILES;

  function addAsset(asset) {
    const tile = { ...asset, id: 'tile-' + id() };
    store(tile);
    select(tile.id);
  }

  function create(layer, copy) {
    const asset = copy ? { ...editableTile(selected), name: (selected.name + ' copy').slice(0, 40) } : {
      name: layer === 'terrain' ? 'New terrain tile' : 'New prop', layer, fps: 6,
      collision: layer === 'terrain' ? 'solid' : 'none', frames: [blankPixels()],
    };
    addAsset(asset);
  }

  return <>
    <div className="tile-art-header">
      <label className="field-label">Tile <select aria-label="Tile to edit" value={selected.id} onChange={event => select(event.target.value)}>
        {[['terrain', 'Terrain'], ['props', 'Props']].map(([layer, name]) =>
          <optgroup key={layer} label={name}>{library.filter(tile => tile.layer === layer)
            .map(tile => <option key={tile.id} value={tile.id}>{tile.name}</option>)}</optgroup>)}
      </select></label>
      <div className="layout-toolbar">
        <button className="secondary-button" disabled={maxAssets} onClick={() => create('terrain', false)}><Plus size={14} /> New terrain</button>
        <button className="secondary-button" disabled={maxAssets} onClick={() => create('props', false)}><Plus size={14} /> New prop</button>
        <button className="secondary-button" disabled={maxAssets} onClick={() => create(selected.layer, true)}><Copy size={14} /> Copy tile</button>
      </div>
    </div>
    <TileArt key={selected.id} tile={selected} store={store} download={download} createVariant={maxAssets ? null : addAsset} />
  </>;
}
