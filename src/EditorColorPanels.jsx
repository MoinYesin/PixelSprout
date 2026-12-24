import { useMemo, useState } from 'react';
import { ArrowLeftRight, Pipette } from 'lucide-react';
import { brushOpacity, collectColors, colorWithOpacity, normalizedColor, replaceArtworkColor } from './editorColors';

const PAGE_SIZE = 40;

export function ArtworkPalette({ project, frame, color, choose, chooseSecondary, replace, opacity }) {
  const [scope, setScope] = useState('frame');
  const [page, setPage] = useState(0);
  const projectScope = scope === 'project';
  const colors = useMemo(() => collectColors(projectScope ? project.animations.flatMap(clip => clip.frames) : [frame], project.layers),
    [projectScope, projectScope ? project.animations : frame, project.layers]);
  const maxPage = Math.max(0, Math.ceil(colors.length / PAGE_SIZE) - 1);
  const shownPage = Math.min(page, maxPage);
  const pageColors = colors.slice(shownPage * PAGE_SIZE, (shownPage + 1) * PAGE_SIZE);
  return <section className="inspector-panel artwork-palette" aria-label="Artwork colors">
    <div className="panel-heading"><h2><Pipette size={15} /> Artwork colors</h2>
      <div className="artwork-actions">
        <div className="segments" role="group" aria-label="Artwork color scope">
          <button aria-pressed={!projectScope} onClick={() => { setScope('frame'); setPage(0); }}>This frame</button>
          <button aria-pressed={projectScope} onClick={() => { setScope('project'); setPage(0); }}>Whole project</button>
        </div>
        <button type="button" className="secondary-button artwork-replace" aria-label="Replace color"
          onClick={replace}><ArrowLeftRight size={14} /> Replace</button>
      </div>
    </div>
    <div className="artwork-body">
    <div className="artwork-ramp">
    {colors.length ? <div className="swatches artwork-swatches"
      style={{ '--palette-columns': Math.ceil(pageColors.length / 2) }}>
      {pageColors.map(([value, count]) => <button
        key={value} type="button" className={'swatch ' + (normalizedColor(color) === value ? 'selected' : '')}
        style={{ '--swatch': value }} aria-label={'Use artwork color ' + value}
        aria-pressed={normalizedColor(color) === value} title={value.toUpperCase() + ' · ' + count.toLocaleString() + ' pixels'}
        onClick={() => choose(value)}
        onContextMenu={event => { event.preventDefault(); chooseSecondary(value); }} />)}
    </div> : <p className="artwork-empty">{projectScope ? 'Draw to collect project colors.' : 'Draw on this frame to collect colors.'}</p>}
    {maxPage > 0 && <div className="palette-pages">
      <button className="secondary-button" disabled={!shownPage} onClick={() => setPage(shownPage - 1)}>Previous</button>
      <span>{shownPage + 1} / {maxPage + 1}</span>
      <button className="secondary-button" disabled={shownPage === maxPage} onClick={() => setPage(shownPage + 1)}>Next</button>
    </div>}
    </div>
    {opacity}
    </div>
  </section>;
}

export function ColorReplacement({ project, animation, frame, layer, currentColor, apply }) {
  const [scope, setScope] = useState('animation');
  const [allLayers, setAllLayers] = useState(false);
  const [chosen, setChosen] = useState(normalizedColor(currentColor));
  const [target, setTarget] = useState(currentColor?.slice(0, 7) || '#a8ec72');
  const [opacity, setOpacity] = useState(100);
  const layers = useMemo(() => allLayers ? project.layers : [layer], [allLayers, project.layers, layer]);
  const frames = useMemo(() => scope === 'frame' ? [frame] : scope === 'animation' ? animation.frames
    : project.animations.flatMap(clip => clip.frames), [scope, frame, animation.frames, project.animations]);
  const colors = useMemo(() => collectColors(frames, layers), [frames, layers]);
  const selected = colors.find(([value]) => value === chosen) || colors[0];
  const replacement = colorWithOpacity(target, opacity);
  const enabled = selected && normalizedColor(replacement) !== selected[0];
  return <form className="color-replacement studio-dialog-fields" onSubmit={event => {
    event.preventDefault();
    if (enabled) apply(replaceArtworkColor(project, frames, layers, selected[0], replacement));
  }}>
    <label className="field-label">Apply to
      <select value={scope} onChange={event => setScope(event.target.value)}>
        <option value="frame">Current frame</option>
        <option value="animation">All frames in this animation</option>
        <option value="project">All frames in the project</option>
      </select>
    </label>
    <label className="environment-visible"><input type="checkbox" checked={allLayers}
      onChange={event => setAllLayers(event.target.checked)} /> Include all layers</label>
    <label className="field-label">Find color
      <select disabled={!colors.length} value={selected?.[0] || ''} onChange={event => setChosen(event.target.value)}>
        {!colors.length && <option value="">No colors in this scope</option>}
        {colors.map(([value]) => <option key={value} value={value}>{value.toUpperCase()}</option>)}
      </select>
      {selected && <span className="color-chip" style={{ backgroundColor: selected[0] }} />}
    </label>
    <label className="field-label">Replace with <input type="color" value={target} onChange={event => setTarget(event.target.value)} /></label>
    <label className="field-label">Replacement opacity
      <input type="range" min="0" max="100" value={opacity} aria-label="Replacement opacity"
        onChange={event => setOpacity(Number(event.target.value))} /> {opacity}%
    </label>
    <div className="dialog-actions">
      <span className="settings-summary" role="status">{selected ? selected[1].toLocaleString() + ' matching pixels' : 'No matching pixels'}</span>
      <button className="primary-button" disabled={!enabled}>Replace color</button>
    </div>
  </form>;
}

export function BrushOpacity({ color, target, setTarget, setOpacity, close }) {
  const opacity = brushOpacity(color);
  return <div className="brush-opacity-settings">
    <div className="segments" role="group" aria-label="Brush to adjust">
      <button aria-pressed={target === 'primary'} onClick={() => setTarget('primary')}>Primary</button>
      <button aria-pressed={target === 'secondary'} onClick={() => setTarget('secondary')}>Secondary</button>
    </div>
    <label className="field-label">Opacity
      <input type="range" min="0" max="100" value={opacity} aria-label="Opacity" aria-valuetext={opacity + '%'}
        onChange={event => setOpacity(Number(event.target.value))} />
      <output>{opacity}%</output>
    </label>
    <div className="dialog-actions"><button className="primary-button" onClick={close}>Done</button></div>
  </div>;
}
