import { useEffect, useMemo, useState } from 'react';
import { Pause, Play, Search } from 'lucide-react';
import { activeAnimation } from './studio';
import { ANIMATION_PACKS, chosenAnimations } from './animationPlan';
import { CHARACTER_BODIES, CHARACTER_ROLES } from './characterDescription';
import { makeCharacterProject } from './characterProject';
import { CHARACTER_GEAR, EXCLUSIVE_GEAR } from './offlineCharacter';
import { MOTIONS, MOTION_GROUPS, motionGroup } from './motion';
import { CHARACTER_TEMPLATES, designedAppearance, makeDesignedSprite, makeTemplateSprite, REMIX_PALETTES } from './spriteGeneration';

const BUILDER_GROUPS = MOTION_GROUPS.filter(([group]) => group !== 'props');
const BUILDER_MOTIONS = MOTIONS.filter(motion => motionGroup(motion) !== 'props');

function PackSelect({ value, onChange, custom = false }) {
  return <label className="field-label generator-select">Animation pack
    <select aria-label="Animation pack" value={value} onChange={event => onChange(event.target.value)}>
      {ANIMATION_PACKS.map(pack => <option key={pack.id} value={pack.id}>{pack.name}</option>)}
      {custom && <option value="custom">Custom selection</option>}
    </select>
  </label>;
}

function TemplatePicker({ Bitmap, template, select, palette, setPalette, pack, setPack, customize }) {
  const [search, setSearch] = useState('');
  const previews = useMemo(() => CHARACTER_TEMPLATES.map(item => [item, makeTemplateSprite(item)]), []);
  const visible = previews.filter(([item]) => (item.name + ' ' + item.prompt + ' ' + item.pack).toLowerCase().includes(search.trim().toLowerCase()));

  return <>
    <label className="generator-search"><Search size={14} /><input type="search" aria-label="Search templates"
      placeholder="Search templates" value={search} onChange={event => setSearch(event.target.value)} /></label>
    <div className="generator-templates" role="group" aria-label="Character templates">
      {visible.map(([item, preview]) => <button key={item.id} className="template-option" aria-pressed={item === template} onClick={() => select(item)}>
        <span className="template-art checker"><Bitmap project={preview} frame={activeAnimation(preview).frames[0]} /></span>
        <span>{item.name}</span>
      </button>)}
      {!visible.length && <p>No templates match this search.</p>}
    </div>
    <PackSelect value={pack} onChange={setPack} />
    <div className="remix-palettes" role="group" aria-label="Remix palette">
      {REMIX_PALETTES.map(item => <button key={item.name} aria-pressed={item === palette} onClick={() => setPalette(item)}>
        {item.colors && <span aria-hidden="true">{item.colors.map(color => <i key={color} style={{ background: color }} />)}</span>}
        {item.name}
      </button>)}
    </div>
    <button className="secondary-button builder-customize" onClick={customize}>Customize in builder</button>
  </>;
}

function Builder({ profile, setProfile, appearance, customization, setCustomization, facingLeft, setFacingLeft, motions, setMotions }) {
  const selectedPack = ANIMATION_PACKS.find(pack => pack.motions.length === motions.length && pack.motions.every(id => motions.includes(id)));

  function toggleGear(part) {
    const enabled = !appearance.gear.has(part);
    const group = EXCLUSIVE_GEAR.find(items => items.includes(part));
    setCustomization(previous => ({
      ...previous,
      gear: { ...previous.gear, ...Object.fromEntries(enabled && group ? group.map(item => [item, item === part]) : [[part, enabled]]) },
    }));
  }

  function toggleClip(id) {
    setMotions(previous => previous.includes(id) ? previous.filter(item => item !== id) : [...previous, id]);
  }

  return <>
    <div className="builder-fields">
      <label className="field-label">Body type
        <select aria-label="Body type" value={profile.species} onChange={event => setProfile({ ...profile, species: event.target.value })}>
          {CHARACTER_BODIES.map(body => <option key={body}>{body}</option>)}
        </select>
      </label>
      <label className="field-label">Role
        <select aria-label="Role" value={profile.role} onChange={event => setProfile({ ...profile, role: event.target.value })}>
          {CHARACTER_ROLES.map(role => <option key={role}>{role}</option>)}
        </select>
      </label>
      <label className="field-label">Facing
        <select aria-label="Facing" value={facingLeft ? 'left' : 'right'} onChange={event => setFacingLeft(event.target.value === 'left')}>
          <option value="right">Right</option><option value="left">Left</option>
        </select>
      </label>
    </div>
    <div className="settings-colors builder-colors">
      <label>Body color <input type="color" value={appearance.palette[2]}
        onChange={event => setCustomization({ ...customization, body: event.target.value })} /></label>
      <label>Accent color <input type="color" value={appearance.accentPalette[2]}
        onChange={event => setCustomization({ ...customization, accent: event.target.value })} /></label>
    </div>
    <details className="builder-options">
      <summary>Gear <span>{[...appearance.gear].filter(part => CHARACTER_GEAR.some(([id]) => id === part)).length} equipped</span></summary>
      <div className="builder-picks" role="group" aria-label="Builder gear">
        {CHARACTER_GEAR.map(([id, name]) => <div key={id} className="builder-gear-item">
          <button aria-pressed={appearance.gear.has(id)} onClick={() => toggleGear(id)}>{name}</button>
          {appearance.gear.has(id) && <input type="color" aria-label={name + ' color'} value={appearance.colorsFor(id)[2]}
            onChange={event => setCustomization({
              ...customization, gearColors: { ...customization.gearColors, [id]: event.target.value },
            })} />}
        </div>)}
      </div>
    </details>
    <PackSelect value={selectedPack?.id || 'custom'} onChange={value => {
      const pack = ANIMATION_PACKS.find(item => item.id === value);
      if (pack) setMotions(pack.motions);
    }} custom />
    <details className="builder-options">
      <summary>Choose animations <span>{motions.length} selected</span></summary>
      <div className="builder-clip-actions">
        <button className="secondary-button" onClick={() => setMotions(['attack', ...BUILDER_MOTIONS.map(motion => motion.id)])}>Select all</button>
        <button className="secondary-button" disabled={!motions.length} onClick={() => setMotions([])}>Clear selection</button>
      </div>
      <div className="builder-motion-list">
        {BUILDER_GROUPS.map(([id, name]) => <div key={id} className="builder-motion-group">
          <span>{name}</span>
          <div className="builder-picks" role="group" aria-label={name + ' animations'}>
            {id === 'combat' && <button aria-pressed={motions.includes('attack')} onClick={() => toggleClip('attack')}>Attack</button>}
            {BUILDER_MOTIONS.filter(motion => motionGroup(motion) === id).map(motion =>
              <button key={motion.id} aria-pressed={motions.includes(motion.id)} onClick={() => toggleClip(motion.id)}>{motion.id === 'idle' ? 'Idle' : motion.name}</button>)}
          </div>
        </div>)}
      </div>
    </details>
    {!motions.length && <p className="generator-error" role="status">Choose at least one animation to create the project.</p>}
  </>;
}

export function SpriteGenerator({ Bitmap, openProject, initialMode = 'builder' }) {
  const [mode, setMode] = useState(initialMode);
  const [profile, setProfile] = useState({ species: 'Human', role: 'Knight' });
  const [customization, setCustomization] = useState({});
  const [facingLeft, setFacingLeft] = useState(false);
  const [motions, setMotions] = useState(ANIMATION_PACKS[0].motions);
  const [template, setTemplate] = useState(CHARACTER_TEMPLATES[0]);
  const [templatePack, setTemplatePack] = useState(template.pack);
  const [palette, setPalette] = useState(REMIX_PALETTES[0]);
  const [selection, setSelection] = useState(null);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [playing, setPlaying] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const design = useMemo(() => ({ profile, customization }), [profile, customization]);
  const appearance = useMemo(() => designedAppearance(design), [design]);
  const generated = useMemo(() => {
    try {
      if (mode === 'templates') return { project: makeCharacterProject(makeTemplateSprite(template, palette), template.prompt, templatePack) };
      const source = makeDesignedSprite(design);
      if (!motions.length) return { still: source };
      return { project: makeCharacterProject(source, undefined, undefined, {
        facingLeft, animations: chosenAnimations(motions, appearance.gear),
      }) };
    } catch (failure) {
      return { error: failure.message };
    }
  }, [mode, template, palette, templatePack, design, facingLeft, motions, appearance]);
  const result = generated.project;
  const selected = result && (result.animations.find(animation => animation.name === selection) || activeAnimation(result));
  const previewFrame = selected?.frames[previewIndex % selected.frames.length];

  useEffect(() => {
    if (!selected || !playing || selected.frames.length < 2) return;
    const timer = setInterval(() => setPreviewIndex(index => (index + 1) % selected.frames.length), 1000 / selected.fps);
    return () => clearInterval(timer);
  }, [selected, playing]);

  function customizeTemplate() {
    const basis = designedAppearance(makeTemplateSprite(template, palette).characterDesign);
    setProfile({ species: basis.species || 'Human', role: basis.role || 'Adventurer' });
    setCustomization({
      body: basis.palette[2], accent: basis.accentPalette[2],
      gear: Object.fromEntries(CHARACTER_GEAR.map(([id]) => [id, basis.gear.has(id)])),
      gearColors: Object.fromEntries(CHARACTER_GEAR.filter(([id]) => basis.gear.has(id)).map(([id]) => [id, basis.colorsFor(id)[2]])),
    });
    setMotions(ANIMATION_PACKS.find(item => item.id === templatePack).motions);
    setMode('builder');
  }

  return <>
    <div className="segments generator-modes" role="group" aria-label="Sprite generator mode">
      <button aria-pressed={mode === 'builder'} onClick={() => setMode('builder')}>Character builder</button>
      <button aria-pressed={mode === 'templates'} onClick={() => setMode('templates')}>Templates</button>
    </div>
    <div className="generator-body">
      <div className="generator-controls">
        {mode === 'builder'
          ? <Builder profile={profile} setProfile={setProfile} appearance={appearance} customization={customization}
              setCustomization={setCustomization} facingLeft={facingLeft} setFacingLeft={setFacingLeft} motions={motions} setMotions={setMotions} />
          : <TemplatePicker Bitmap={Bitmap} template={template} palette={palette} setPalette={setPalette}
              pack={templatePack} setPack={setTemplatePack} customize={customizeTemplate} select={item => {
                setTemplate(item);
                setTemplatePack(item.pack);
                setPreviewIndex(0);
              }} />}
        {generated.error && <p className="generator-error" role="alert">{generated.error}</p>}
      </div>
      <div className="generator-result">
        <div className="generator-preview checker">
          {result && <Bitmap project={result} frame={previewFrame} />}
          {generated.still && <Bitmap project={generated.still} frame={activeAnimation(generated.still).frames[0]} />}
          {selected?.frames.length > 1 && <button className="icon-button generator-play" type="button"
            aria-label={playing ? 'Pause animation preview' : 'Play animation preview'} onClick={() => setPlaying(value => !value)}>
            {playing ? <Pause size={14} /> : <Play size={14} />}
          </button>}
        </div>
        {result && <span>{result.name} · {result.w} × {result.h}</span>}
        {result?.animations.length > 1 && <div className="segments generator-clips" role="group" aria-label="Preview animations">
          {result.animations.map(animation => <button key={animation.id} aria-pressed={animation === selected}
            onClick={() => { setSelection(animation.name); setPreviewIndex(0); }}>{animation.name}</button>)}
        </div>}
      </div>
    </div>
    <div className="dialog-actions">
      {result && <span className="generator-count">{result.animations.length} editable {result.animations.length === 1 ? 'animation' : 'animations'}</span>}
      <button className="primary-button" disabled={!result}
        onClick={() => openProject({ ...result, activeAnimationId: selected.id })}>Open as project</button>
    </div>
  </>;
}
