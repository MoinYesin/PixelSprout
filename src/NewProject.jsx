import { useState } from 'react';
import { Plus, Sparkles } from 'lucide-react';
import { activeAnimation, makeAnimation, makeFrame, makeProject } from './studio';
import { environmentTileLibrary, tileAssets, tilePixels, TILE_SIZE } from './environmentTiles';
import { TileImage } from './EnvironmentTileEditor';

const STARTERS = ['Knight', 'Frog', 'Slime', 'Star'].map(kind => [kind, makeProject(kind)]);
const CATEGORIES = [['sprites', 'Sprites'], ['terrain', 'Terrain'], ['props', 'Props']];

function tileProject(tile, category) {
  const project = makeProject('Blank', TILE_SIZE, TILE_SIZE);
  const layer = { ...project.layers[0], name: category === 'terrain' ? 'Terrain' : 'Prop' };
  const frames = Array.from({ length: tile?.frames?.length || 1 }, (_, index) => {
    const frame = makeFrame(TILE_SIZE, TILE_SIZE, [layer]);
    if (tile) frame.pixels[layer.id] = tilePixels(tile, index).slice();
    return frame;
  });
  const animation = makeAnimation('Tile animation', frames, tile?.fps || 6);
  return {
    ...project,
    name: tile?.name || (category === 'terrain' ? 'Untitled Terrain' : 'Untitled Prop'),
    layers: [layer],
    animations: [animation],
    activeAnimationId: animation.id,
  };
}

export function NewProject({ Bitmap, environment, size, setSize, openProject, openGenerator }) {
  const [category, setCategory] = useState('sprites');
  const tiles = category === 'sprites' ? [] : environmentTileLibrary(tileAssets(environment?.assets))
    .filter(tile => tile.layer === category);

  return <>
    <div className="segments new-project-tabs" role="group" aria-label="New project category">
      {CATEGORIES.map(([id, label]) => <button key={id} aria-pressed={category === id} onClick={() => setCategory(id)}>{label}</button>)}
    </div>
    {category === 'sprites' ? <>
      <p>Open a blank canvas or try an editable starter animation.</p>
      <div className="new-generator-button">
        <button className="secondary-button" onClick={() => openGenerator('sprite-generator')}><Sparkles size={16} /> Build a character</button>
        <button className="secondary-button" onClick={() => openGenerator('sprite-templates')}>Browse all templates</button>
      </div>
      <div className="template-options">
        {STARTERS.map(([kind, example]) => <button className="template-option" key={kind} onClick={() => openProject(makeProject(kind))}>
          <span className="template-art checker"><Bitmap project={example} frame={activeAnimation(example).frames[0]} /></span>
          <span>{kind}</span>
        </button>)}
      </div>
      <div className="dialog-actions new-actions">
        <label className="field-label">Canvas size <select value={size} onChange={event => setSize(Number(event.target.value))}>
          {[8, 16, 32, 48, 64, 128].map(value => <option key={value} value={value}>{value} × {value} px</option>)}
        </select></label>
        <button className="primary-button" onClick={() => openProject(makeProject('Blank', size, size))}><Plus size={16} /> Blank canvas</button>
      </div>
    </> : <>
      <p>Open a {category === 'terrain' ? 'terrain tile' : 'prop'} as its own {TILE_SIZE} × {TILE_SIZE} project in the main editor.</p>
      <div className="template-options new-tile-options" role="group" aria-label={category === 'terrain' ? 'Terrain starters' : 'Prop starters'}>
        {tiles.map(tile => <button className="template-option" key={tile.id} aria-label={tile.name}
          onClick={() => openProject(tileProject(tile, category))}>
          <span className="template-art checker"><TileImage tile={tile} /></span>
          <span>{tile.name}</span>
          {tile.frames?.length > 1 && <small>{tile.frames.length} frames</small>}
        </button>)}
      </div>
      <div className="dialog-actions">
        <button className="primary-button" onClick={() => openProject(tileProject(null, category))}>
          <Plus size={16} /> {category === 'terrain' ? 'Blank terrain tile' : 'Blank prop'}
        </button>
      </div>
    </>}
  </>;
}
