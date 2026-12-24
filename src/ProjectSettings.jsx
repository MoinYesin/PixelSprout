import { useEffect, useMemo, useState } from 'react';
import { ArrowDownToLine, Check, Pause, Play } from 'lucide-react';
import { customizeCharacter, linkedCharacter } from './characterProject';
import { designedAppearance } from './spriteGeneration';
import { CHARACTER_GEAR, EXCLUSIVE_GEAR } from './offlineCharacter';
import { environmentSettings, hasEnvironment, SCENES, SCENERY, TERRAINS, WEATHER } from './environment';
import { EnvironmentLayoutEditor, EnvironmentTilesetPreview } from './EnvironmentEditor';
import { EnvironmentTileEditor } from './EnvironmentTileEditor';
import { frameDuration } from './studio';
import { collectColors, normalizedColor, replaceArtworkColor } from './editorColors';

function ClipPreview({ Bitmap, project, animation, environment = false }) {
  const [playing, setPlaying] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [index, setIndex] = useState(0);
  const { frames, fps } = animation;

  useEffect(() => {
    if (!playing || frames.length < 2) return;
    const timer = setTimeout(() => setIndex(value => (value + 1) % frames.length),
      frameDuration(frames[index % frames.length], fps));
    return () => clearTimeout(timer);
  }, [playing, frames, index, fps]);

  return <div className="settings-preview">
    <div className="settings-art checker">
      <Bitmap project={project} frame={frames[index % frames.length]} environment={environment} />
      {frames.length > 1 && <button className="icon-button" aria-label={playing ? 'Pause preview' : 'Play preview'} onClick={() => setPlaying(!playing)}>
        {playing ? <Pause size={14} /> : <Play size={14} />}
      </button>}
    </div>
    <span>{animation.name} preview</span>
  </div>;
}

function ReplaceColor({ project, layer, commit }) {
  const frames = useMemo(() => project.animations.flatMap(animation => animation.frames), [project.animations]);
  const used = useMemo(() => collectColors(frames, [layer]), [frames, layer]);
  const [from, setFrom] = useState(used[0]?.[0] || '');
  const [to, setTo] = useState('#a8ec72');
  const count = used.find(([color]) => color === normalizedColor(from))?.[1] || 0;

  return <form onSubmit={event => {
    event.preventDefault();
    if (!count || from === to) return;
    commit(replaceArtworkColor(project, frames, [layer], from, to));
  }}>
    <p>Replace a color in <strong>{layer.name}</strong> across every animation. Newly generated sprites also support linked gear editing.</p>
    {used.length > 0 && <div className="settings-colors legacy-colors">
      <label>Find color <input name="find" list="used-character-colors" value={from} onChange={event => setFrom(event.target.value.toLowerCase())} /></label>
      <datalist id="used-character-colors">{used.slice(0, 80).map(([color]) => <option key={color} value={color} />)}</datalist>
      <label>Replace with <input type="color" value={to} onChange={event => setTo(event.target.value)} /></label>
    </div>}
    <div className="dialog-actions">
      <span className="settings-summary" aria-live="polite">{count ? count.toLocaleString() + ' matching pixels' : 'No matching pixels'}</span>
      <button className="primary-button" disabled={!count || from === to}>Replace across project</button>
    </div>
  </form>;
}

const EMPTY_CUSTOMIZATION = {};

function LinkedCharacterSettings({ Bitmap, project, animation, character, commit }) {
  const original = character.design.customization || EMPTY_CUSTOMIZATION;
  const [draft, setDraft] = useState(original);
  const appearance = useMemo(() => designedAppearance(character.design, draft), [character.design, draft]);
  const linkedAnimations = project.animations.filter(item => item.frames.some(frame => frame.characterPose));
  const previewAnimation = linkedAnimations.includes(animation) ? animation : linkedAnimations[0];
  const preview = useMemo(() => customizeCharacter({ ...project, animations: [previewAnimation] }, draft), [project, previewAnimation, draft]);

  function toggleGear(part, enabled) {
    const group = EXCLUSIVE_GEAR.find(items => items.includes(part));
    setDraft(previous => ({
      ...previous,
      gear: {
        ...previous.gear,
        ...Object.fromEntries(enabled && group ? group.map(item => [item, item === part]) : [[part, enabled]]),
      },
    }));
  }

  return <>
    <p>Update generated frames across your project. Hand-painted pixels and other layers are preserved.</p>
    <div className="settings-layout">
      <div className="settings-controls">
        <div className="settings-colors">
          <label>Body color <input type="color" value={appearance.palette[2]}
            onChange={event => setDraft({ ...draft, body: event.target.value })} /></label>
          <label>Accent color <input type="color" value={appearance.accentPalette[2]}
            onChange={event => setDraft({ ...draft, accent: event.target.value })} /></label>
        </div>
        <h3>Gear</h3>
        <div className="gear-settings">
          {CHARACTER_GEAR.map(([part, name]) => {
            const enabled = appearance.gear.has(part);
            return <div key={part} className={enabled ? 'gear-item equipped' : 'gear-item'}>
              <label><input type="checkbox" checked={enabled} onChange={event => toggleGear(part, event.target.checked)} />{name}</label>
              {enabled && <input type="color" aria-label={name + ' color'} value={appearance.colorsFor(part)[2]}
                onChange={event => setDraft({ ...draft, gearColors: { ...draft.gearColors, [part]: event.target.value } })} />}
            </div>;
          })}
        </div>
      </div>
      <ClipPreview Bitmap={Bitmap} project={preview} animation={preview.animations[0]} environment />
    </div>
    <div className="dialog-actions">
      <span className="settings-summary">{linkedAnimations.length} linked {linkedAnimations.length === 1 ? 'animation' : 'animations'}</span>
      <button className="secondary-button" disabled={draft === original} onClick={() => setDraft(original)}>Reset preview</button>
      <button className="primary-button" disabled={draft === original} onClick={() => commit(customizeCharacter(project, draft))}>
        <Check size={16} /> Apply to animations
      </button>
    </div>
  </>;
}

export function CharacterSettings({ Bitmap, project, animation, layer, commit }) {
  const character = linkedCharacter(project);
  const linked = character && project.animations.some(item => item.frames.some(frame => frame.characterPose));
  return linked
    ? <LinkedCharacterSettings Bitmap={Bitmap} project={project} animation={animation} character={character} commit={commit} />
    : <ReplaceColor project={project} layer={layer} commit={commit} />;
}

export function EnvironmentSettings({ Bitmap, project, animation, commit, download, downloadTileset, downloadTile }) {
  const [draft, setDraft] = useState(() => environmentSettings(project.environment));
  const [tab, setTab] = useState('scene');
  const [selectedTile, setSelectedTile] = useState('grass');
  const preview = { ...project, environment: { ...draft, visible: true } };
  const hasBackdrop = hasEnvironment(draft);
  const controls = [
    ['scene', 'Scene', SCENES], ['terrain', 'Terrain', TERRAINS], ['scenery', 'Scenery', SCENERY], ['weather', 'Weather', WEATHER],
  ];
  return <>
    <div className="segments environment-tabs" role="group" aria-label="Environment editor view">
      {[['scene', 'Scene'], ['layout', 'Layout'], ['tile-art', 'Tile editor'], ['tileset', 'Tileset']].map(([value, label]) =>
        <button key={value} aria-pressed={tab === value} onClick={() => setTab(value)}>{label}</button>)}
    </div>
    {tab === 'scene' && <>
      <p>Choose a backdrop for your animations, then place terrain and props in Layout.</p>
      <div className="settings-layout">
        <div className="settings-controls">
          <div className="environment-controls">
            {controls.map(([key, label, options]) => <label key={key} className="field-label">{label}
              <select aria-label={label} value={draft[key]} disabled={key !== 'scene' && draft.scene === 'none'}
                onChange={event => setDraft({ ...draft, [key]: event.target.value })}>
                {options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
              </select>
            </label>)}
          </div>
        </div>
        <ClipPreview Bitmap={Bitmap} project={preview} animation={animation} environment />
      </div>
    </>}
    <div hidden={tab !== 'layout'}>
      <EnvironmentLayoutEditor Bitmap={Bitmap} project={project} frame={animation.frames[0]} draft={draft} active={tab === 'layout'}
        editTile={id => { setSelectedTile(id); setTab('tile-art'); }}
        changeLayout={(layout, showPresetDecor) => setDraft(previous => ({
          ...previous, layout, showPresetDecor: showPresetDecor ?? previous.showPresetDecor,
        }))} />
      <label className="environment-visible"><input type="checkbox" checked={draft.showPresetDecor} disabled={draft.scene === 'none'}
        onChange={event => setDraft({ ...draft, showPresetDecor: event.target.checked })} /> Show preset terrain and scenery</label>
    </div>
    {tab === 'tile-art' && <EnvironmentTileEditor assets={draft.assets} selectedId={selectedTile} select={setSelectedTile}
      store={tile => setDraft(previous => ({
        ...previous,
        assets: previous.assets.some(item => item.id === tile.id)
          ? previous.assets.map(item => item.id === tile.id ? tile : item)
          : [...previous.assets, tile],
      }))} download={downloadTile} />}
    <div hidden={tab !== 'tileset'}><EnvironmentTilesetPreview draft={draft} download={downloadTileset} /></div>
    <div className="dialog-actions">
      <label className="environment-visible environment-main-visibility"><input type="checkbox" checked={draft.visible} disabled={!hasBackdrop}
        onChange={event => setDraft({ ...draft, visible: event.target.checked })} /> Show in editor</label>
      {tab !== 'tileset' && <button className="secondary-button" disabled={!hasBackdrop} onClick={() => download(draft)}>
        <ArrowDownToLine size={15} /> Download background PNG
      </button>}
      <button className="primary-button" onClick={() => commit({ ...project, environment: draft })}><Check size={16} /> Apply environment</button>
    </div>
  </>;
}
