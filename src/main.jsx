import React, { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowDown, ArrowDownToLine, ArrowLeftRight, ArrowUp, Check, ChevronDown, Circle, CircleHelp, Columns2, Copy,
  Eraser, Eye, EyeOff, FilePlus, FlipHorizontal2, FolderOpen, Frame, GraduationCap, Grid2X2, Hand,
  Film, FolderPlus, Image, Lasso, Layers, ListVideo, Maximize, Merge, MessageSquare, Minus, Mountain, PaintBucket, Pause, Pencil, Pipette, Play, Plus,
  Clipboard, Redo2, RotateCw, Scan, ScanLine, Scissors, Settings2, Shirt, SkipBack, SkipForward, Slash, Sparkles, Square, SquareDashed, Trash2, Undo2, WandSparkles, X,
} from 'lucide-react';
import '@fontsource-variable/inter';
import '@fontsource-variable/space-grotesk';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/silkscreen/latin-400.css';
import { activeAnimation, changeAnimation, empty, flood, frameDuration, id, linePoints, makeAnimation,
  makeFrame, makeProject, mapProjectFrames, paintFrame, readProject, renderFrame } from './studio';
import { MOTIONS, MOTION_GROUPS, MOTION_RECIPE_VERSION, guessLegGuides, makeMotion, motionBounds, motionGroup, timeMotionFrames } from './motion';
import { SpriteGenerator } from './SpriteGenerator';
import { NewProject } from './NewProject';
import { CharacterSettings, EnvironmentSettings } from './ProjectSettings';
import { linkMotionFrames, recordCharacterEdits, transformCharacterPose } from './characterProject';
import { hasEnvironment, paintEnvironment } from './environment';
import { environmentMap, paintTile, paintTileset, tileStrip } from './environmentTiles';
import { useEnvironmentTime } from './environmentAnimation';
import { TutorialCoach, tutorialChecks } from './Tutorial';
import { FeedbackForm } from './FeedbackForm';
import { FrameStrip } from './FrameStrip';
import { PaletteEditor } from './PaletteEditor';
import { DEFAULT_PALETTE, exportPaletteText, loadPaletteLibrary, savePaletteLibrary } from './palettes';
import { CanvasSettings } from './CanvasSettings';
import { ellipseOutline, MAX_CANVAS_SIZE, rotationAngle, transformPixels } from './canvasGeometry';
import { ArtworkPalette, BrushOpacity, ColorReplacement } from './EditorColorPanels';
import { brushOpacity, colorWithOpacity, normalizedColor } from './editorColors';
import { SelectionOverlay } from './SelectionOverlay';
import { SheetImport } from './SheetImport';
import { pixelsFromImageData, sheetSize } from './spriteSheet';
import { ProjectLibrary } from './ProjectLibrary';
import { activeLibraryProject, identifyProject, readLibraryProject, saveLibraryProject } from './libraryStorage';
import { clearSelectedPixels, includesPixel, lassoSelection, moveSelectedPixels, moveSelectionArea, pasteSelectedPixels,
  selectionOffset, selectionPixels, selectionRectangle, wandSelection } from './selection';
import './style.css';

const STORAGE = 'pixelsprout.project.v1';
const SECONDARY_STORAGE = 'pixelsprout.secondary-color.v1';
const BRUSH_STORAGE = 'pixelsprout.brush-size.v1';
const MAX_BRUSH_SIZE = 16;
const SHAPE_TOOLS = ['line', 'rectangle', 'ellipse', 'circle'];
const SIZED_TOOLS = ['pencil', 'eraser', ...SHAPE_TOOLS];
const SELECTION_TOOLS = ['select', 'lasso', 'wand'];
const IMPORT_TYPES = 'image/png,image/jpeg,image/webp,image/gif,.json';
const TOOLS = [
  ['pencil', 'Pencil', 'B', Pencil, 'Draw pixels freehand.'],
  ['eraser', 'Eraser', 'E', Eraser, 'Erase pixels to transparency.'],
  ['fill', 'Fill', 'G', PaintBucket, 'Fill a connected area with your color.'],
  ['picker', 'Eyedropper', 'I', Pipette, 'Pick a color from the canvas.'],
  ['line', 'Line', 'L', Slash, 'Drag to draw a straight line.'],
  ['rectangle', 'Rectangle', 'R', Square, 'Drag to draw a rectangular outline.'],
  ['ellipse', 'Ellipse', 'O', Circle, 'Drag to draw an oval outline.'],
  ['circle', 'Circle', 'C', Circle, 'Drag to draw a round outline.'],
  ['select', 'Select & move', 'M', SquareDashed, 'Drag a box around pixels, then drag inside to move them.'],
  ['lasso', 'Lasso selection', 'Q', Lasso, 'Trace a freehand selection around pixels.'],
  ['wand', 'Magic wand', 'W', WandSparkles, 'Click to select connected pixels of the same color.'],
  ['hand', 'Pan', 'H', Hand, 'Drag the canvas view.'],
];
const SYMMETRY_MODES = [['off', 'Off'], ['left-right', 'Left/right'], ['top-bottom', 'Top/bottom'], ['four-way', 'Four-way']];
const fileSlug = name => name.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');

async function loadProject() {
  try {
    const saved = readProject(JSON.parse(localStorage.getItem(STORAGE)));
    if (saved) return identifyProject(saved, true);
    const key = activeLibraryProject();
    const restored = key && readProject(await readLibraryProject(key));
    if (restored) return identifyProject(restored, true);
  } catch {}
  return identifyProject(makeProject());
}

function loadSecondaryColor() {
  try {
    const color = localStorage.getItem(SECONDARY_STORAGE);
    if (/^#[0-9a-f]{6}(?:[0-9a-f]{2})?$/i.test(color)) return color;
  } catch {}
  return null;
}

function loadBrushSize() {
  try {
    const size = Number(localStorage.getItem(BRUSH_STORAGE));
    if (Number.isInteger(size) && size >= 1 && size <= MAX_BRUSH_SIZE) return size;
  } catch {}
  return 1;
}

function withFramePixels(project, frame, changes) {
  const animation = activeAnimation(project);
  const linkedLayer = project.character?.layerId;
  const edits = linkedLayer && changes[linkedLayer] ? recordCharacterEdits(project, frame, linkedLayer, changes[linkedLayer]) : {};
  return changeAnimation(project, animation.id, {
    frames: animation.frames.map(item => item === frame ? { ...item, ...edits, pixels: { ...item.pixels, ...changes } } : item),
  });
}

function IconButton({ icon: Icon, label, active, className = '', ...props }) {
  return <button type="button" className={'icon-button ' + (active ? ' active ' : '') + className}
    title={label} aria-label={label} aria-pressed={active} {...props}><Icon size={17} strokeWidth={1.75} /></button>;
}

function railTip(label, description) {
  return { 'data-rail-label': label, 'data-rail-description': description, 'aria-description': description };
}

function OpacitySlider({ value, preview, save, label, name, mixed = false, scope }) {
  const input = useRef(null);
  const mixedStart = useRef(null);
  useEffect(() => {
    const node = input.current;
    const change = () => save(Number(node.value) / 100);
    node.addEventListener('change', change);
    return () => node.removeEventListener('change', change);
  }, [save]);
  const percent = Math.round(value * 100);
  return <label className={'layer-opacity' + (scope ? ' frame-opacity-slider' : '')}>
    <span>{label}{scope && <small>{scope}</small>}</span>
    <input ref={input} type="range" min="0" max="100" value={percent}
      aria-label={name} aria-valuetext={mixed ? 'Mixed values' : percent + '%'}
      onKeyDown={event => { if (event.key === 'Enter' && mixed) save(Number(event.currentTarget.value) / 100); }}
      onPointerDown={event => { mixedStart.current = mixed ? event.currentTarget.value : null; }}
      onPointerCancel={() => { mixedStart.current = null; }}
      onPointerUp={event => {
        const opacity = event.currentTarget.value;
        if (mixedStart.current === opacity) save(Number(opacity) / 100);
        mixedStart.current = null;
      }}
      onChange={event => preview(Number(event.target.value) / 100)} onBlur={() => preview(null)} />
    <output aria-hidden="true">{mixed ? 'Mixed' : percent + '%'}</output>
  </label>;
}

const Bitmap = memo(function Bitmap({ project, frame, layer, environment = false }) {
  const canvas = useRef(null);
  const time = useEnvironmentTime(project.environment, environment && !layer);
  useLayoutEffect(() => renderFrame(canvas.current,
    layer ? { ...project, layers: [{ ...layer, visible: true }] } : project, frame, undefined, environment, time),
  [project, frame, layer, environment, time]);
  return <canvas ref={canvas} className="bitmap" width={project.w} height={project.h} aria-hidden="true" />;
});

function Modal({ title, close, className = '', children }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog className={'dialog ' + className} ref={ref} aria-label={title}
    onCancel={event => { event.preventDefault(); close(); }}
    onClick={event => { if (event.target === ref.current) close(); }}>
    <div className="dialog-body">
      <div className="dialog-header"><h2>{title}</h2><IconButton icon={X} label="Close dialog" onClick={close} /></div>
      {children}
    </div>
  </dialog>;
}

function Rename({ label, value, save, close, maxLength }) {
  const [draft, setDraft] = useState(value);
  function finish() {
    if (draft.trim() && draft.trim() !== value) save(draft.trim());
    close();
  }
  return <form onSubmit={event => { event.preventDefault(); finish(); }}>
    <input autoFocus aria-label={label} maxLength={maxLength} value={draft}
      onChange={event => setDraft(event.target.value)} onBlur={finish}
      onKeyDown={event => { if (event.key === 'Escape') close(); }} />
  </form>;
}

function AnimationBar({ project, selected, select, create, rename, remove, motion, highlightMotion, playbackControls, speedControl }) {
  const list = useRef(null);

  useLayoutEffect(() => {
    const strip = list.current;
    const active = strip.querySelector('[aria-pressed="true"]');
    if (active.offsetTop < strip.scrollTop || active.offsetTop + active.offsetHeight > strip.scrollTop + strip.clientHeight) {
      strip.scrollTop = active.offsetTop;
    }
  }, [selected.id]);

  return <section className="animation-bar" aria-label="Animations">
    <div className="animation-heading">
      <h2 className="animation-label"><ListVideo size={15} /> Animations</h2>{speedControl}
    </div>
    <div ref={list} className="animation-list" role="group" aria-label="Switch animation">
      {project.animations.map(item => <button key={item.id} type="button" className="animation-tab"
        title={item.name} aria-pressed={item.id === selected.id} onClick={() => select(item.id)}>{item.name}</button>)}
    </div>
    <div className="animation-actions">
      <IconButton icon={Plus} label="New animation" onClick={create} />
      <IconButton icon={Pencil} label="Rename animation" onClick={rename} />
      <IconButton icon={Trash2} label="Delete animation" onClick={remove} disabled={project.animations.length < 2} />
      <button type="button" className={'motion-button' + (highlightMotion ? ' tutorial-highlight' : '')}
        aria-label="Motion Maker" title="Generate a short animation" onClick={motion}><Sparkles size={14} /> Motion Maker</button>
    </div>
    <div className="animation-playback" role="group" aria-label="Animation playback">{playbackControls}</div>
  </section>;
}

function AnimationNameDialog({ title, initialValue, existing, close, save }) {
  const [value, setValue] = useState(initialValue);
  const name = value.trim();
  const duplicate = existing.some(item => item.name.toLowerCase() === name.toLowerCase());

  return <Modal title={title} close={close}>
    <form className="animation-name-form" onSubmit={event => { event.preventDefault(); if (name && !duplicate) save(name); }}>
      <label className="field-label">Animation name <input autoFocus required maxLength={40} value={value} onChange={event => setValue(event.target.value)} /></label>
      {duplicate && <p role="status">An animation already has this name.</p>}
      <div className="dialog-actions"><button className="primary-button" disabled={!name || duplicate}>Save animation</button></div>
    </form>
  </Modal>;
}

function MotionDialog({ project, frame, layer, fps, close, insert, exportLoop, saveAnimation, openAnimation }) {
  const [style, setStyle] = useState(MOTIONS[0]);
  const [category, setCategory] = useState('movement');
  const [direction, setDirection] = useState(project.character?.facingLeft ? -1 : 1);
  const [step, setStep] = useState(0);
  const [preview, setPreview] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'source' : 'loop');
  const [amount, setAmount] = useState(100);
  const [speed, setSpeed] = useState(100);
  const [savedAnimation, setSavedAnimation] = useState(null);
  const bounds = useMemo(() => motionBounds(project, frame, layer), [project, frame, layer]);
  const [guides, setGuides] = useState(() => guessLegGuides(project, frame, layer, bounds));
  const { legStart, split } = guides;
  const gait = Boolean(style.stride);
  const directional = gait || style.combat || style.directional || (style.group && !style.propEffect && style.poses.some(pose => pose[0] || pose[4]));
  const previewFps = Math.min(30, Math.max(1, Math.round((style.fps || fps) * speed / 100)));
  const showGuide = gait && bounds && preview === 'source';
  const generatedFrames = useMemo(() => {
    const settings = { amount: amount / 100, legStart, split, direction, version: MOTION_RECIPE_VERSION };
    const generated = makeMotion(project, frame, layer, style, bounds, settings);
    return generated && linkMotionFrames(project, frame, layer, generated, style, settings);
  }, [project, frame, layer, style, bounds, amount, legStart, split, direction]);
  const frames = useMemo(() => generatedFrames && timeMotionFrames(generatedFrames, style, previewFps),
    [generatedFrames, style, previewFps]);
  const frameStep = frames ? step % frames.length : 0;
  const previewFrame = preview === 'source' ? frame : (frames?.[frameStep] || frame);
  const insertableFrames = frames?.filter(item => item.id !== frame.id).map(item =>
    previewFps === fps || item.delayMs !== undefined
      ? item
      : { ...item, delayMs: Math.round(frameDuration(item, previewFps)) });

  useEffect(() => {
    if (!frames || preview !== 'loop') return;
    const timer = setTimeout(() => setStep(value => (value + 1) % frames.length), frameDuration(previewFrame, previewFps));
    return () => clearTimeout(timer);
  }, [frames, preview, previewFps, previewFrame, frameStep]);

  function changeGuide(guide, value) {
    setGuides(previous => ({ ...previous, [guide]: Number(value) }));
    setPreview('source');
    setStep(0);
  }

  function chooseCategory(next) {
    if (next === category) return;
    setCategory(next);
    setStyle(MOTIONS.find(motion => motionGroup(motion) === next));
    setStep(0);
  }

  return <Modal title="Motion Maker" close={close} className="motion-dialog">
    <p>Make an animation from this frame. Motion is applied to <strong>{layer.name}</strong> and the other layers stay in place.</p>
    <div className="motion-body">
      <div className="motion-visual">
        <div className="motion-preview checker">
          <div className="motion-art" style={{ width: (project.w / Math.max(project.w, project.h)) * 100 + '%', aspectRatio: project.w + '/' + project.h }}>
            <Bitmap project={project} frame={previewFrame} />
            {showGuide && <div className="motion-guide" style={{ top: legStart / project.h * 100 + '%' }} aria-hidden="true">
              <i style={{ left: split / project.w * 100 + '%' }} />
            </div>}
          </div>
        </div>
        <div className="motion-preview-mode" role="group" aria-label="Motion preview">
          <button aria-pressed={preview === 'source'} onClick={() => setPreview('source')}>Source frame</button>
          <button aria-pressed={preview === 'loop'} disabled={!frames}
            onClick={() => setPreview(preview === 'loop' ? 'frame' : 'loop')}>
            {preview === 'loop' ? 'Pause preview' : 'Play preview'}
          </button>
        </div>
        {frames && <label className="motion-setting motion-scrub">
          <span>Preview frame <small>{frameStep + 1} / {frames.length}</small></span>
          <input type="range" min={0} max={frames.length - 1} value={frameStep} aria-label="Preview frame"
            aria-valuetext={'Frame ' + (frameStep + 1) + ' of ' + frames.length}
            onChange={event => { setStep(Number(event.target.value)); setPreview('frame'); }} />
        </label>}
      </div>
      <div className="motion-presets">
        <div className="segments" role="group" aria-label="Motion category">
          {MOTION_GROUPS.map(([value, name]) => <button key={value} aria-pressed={category === value}
            onClick={() => chooseCategory(value)}>{name}</button>)}
        </div>
        <div className="motion-options">
          {MOTIONS.filter(motion => motionGroup(motion) === category).map(motion =>
            <button key={motion.id} className={style === motion ? 'selected' : ''}
              aria-pressed={style === motion} onClick={() => { setStyle(motion); setStep(0); }}>
              <strong>{motion.name}</strong><small>{motion.description}</small>
            </button>)}
        </div>
      </div>
    </div>
    {bounds && <div className="motion-settings">
      <div className="studio-field-grid">
        <label className="motion-setting">
          <span>Motion amount <small aria-hidden="true">{amount}%</small></span>
          <input type="range" min="50" max="150" step="25" value={amount} aria-valuetext={amount + '%'}
            onChange={event => { setAmount(Number(event.target.value)); setStep(0); }} />
        </label>
        <label className="motion-setting">
          <span>Speed <small aria-hidden="true">{speed}%</small></span>
          <input type="range" min="50" max="150" step="10" value={speed} aria-valuetext={speed + '%'}
            onChange={event => setSpeed(Number(event.target.value))} />
        </label>
      </div>
      {directional && <div className="motion-direction">
        <span>Motion side</span>
        <div className="segments" role="group" aria-label="Motion side">
          <button aria-pressed={direction === -1} onClick={() => { setDirection(-1); setStep(0); }}>Left</button>
          <button aria-pressed={direction === 1} onClick={() => { setDirection(1); setStep(0); }}>Right</button>
        </div>
      </div>}
      {gait && bounds.height > 1 && bounds.width > 1 && <fieldset className="motion-guide-settings">
        <legend>Leg guides</legend>
        <p>Motion Maker looks for the feet automatically. Adjust the guides if the legs bend in the wrong place.</p>
        <div>
          <label className="motion-setting">
            <span>Leg start <small aria-hidden="true">Row {legStart + 1}</small></span>
            <input type="range" min={bounds.top + 1} max={bounds.bottom} value={legStart} aria-valuetext={'Row ' + (legStart + 1)}
              onChange={event => changeGuide('legStart', event.target.value)} />
          </label>
          <label className="motion-setting">
            <span>Leg split <small aria-hidden="true">Column {split + 1}</small></span>
            <input type="range" min={bounds.left + 1} max={bounds.right} value={split} aria-valuetext={'Before column ' + (split + 1)}
              onChange={event => changeGuide('split', event.target.value)} />
          </label>
        </div>
        <button type="button" className="secondary-button motion-reset-guides"
          onClick={() => { setGuides(guessLegGuides(project, frame, layer, bounds)); setPreview('source'); setStep(0); }}>
          Reset to auto
        </button>
      </fieldset>}
    </div>}
    {!frames && <p className="motion-note" role="status">{!bounds ? 'Select a visible layer with artwork to generate motion.'
      : gait ? 'Walk and run need pixels above the leg guide and on both sides below it. Adjust the guides or try Jump.'
      : 'There is no room for this motion on the canvas. Try another preset.'}</p>}
    {savedAnimation && <div className="motion-saved">
      <span role="status"><Check size={15} /> Saved <strong>{savedAnimation.name}</strong>. Choose another preset to reuse this frame.</span>
      <button className="secondary-button" onClick={() => openAnimation(savedAnimation.id)}>Open {savedAnimation.name}</button>
    </div>}
    <div className="dialog-actions motion-actions">
      {frames && <span>{frames.length} frames · {(frames.reduce((ms, item) => ms + frameDuration(item, previewFps), 0) / 1000).toFixed(2)} s loop</span>}
      <div>
        <button className="secondary-button" disabled={!frames} onClick={() => exportLoop(frames, style.id)}>
          <ArrowDownToLine size={15} /> Download loop PNG
        </button>
        <button className="secondary-button" disabled={!insertableFrames?.length} onClick={() => insert(insertableFrames)}>
          <Plus size={16} /> {insertableFrames ? 'Insert ' + insertableFrames.length + ' frames' : 'Insert frames'}
        </button>
        <button className="primary-button" disabled={!frames} onClick={() => setSavedAnimation(saveAnimation(style.name, frames, previewFps))}>
          Save as animation
        </button>
      </div>
    </div>
  </Modal>;
}

function App({ initialProject }) {
  const [project, setProject] = useState(initialProject);
  const current = useRef(project);
  const animation = activeAnimation(project);
  const { frames, fps } = animation;
  const [frameId, setFrameId] = useState(frames[0].id);
  const [frameChecks, setFrameChecks] = useState(null);
  const [frameDrawer, setFrameDrawer] = useState(false);
  const [layerId, setLayerId] = useState(project.layers[0].id);
  const [opacityPreview, setOpacityPreview] = useState(null);
  const [frameOpacityPreview, setFrameOpacityPreview] = useState(null);
  const [tool, setTool] = useState('pencil');
  const [brushSize, setBrushSize] = useState(loadBrushSize);
  const [color, setColor] = useState('#a8ec72');
  const [secondaryColor, setSecondaryColor] = useState(loadSecondaryColor);
  const [colorTarget, setColorTarget] = useState('primary');
  const [selection, setSelection] = useState(null);
  const [lassoPath, setLassoPath] = useState(null);
  const [rotationPreview, setRotationPreview] = useState(0);
  const [clipboard, setClipboard] = useState(null);
  const [selectVisible, setSelectVisible] = useState(false);
  const [paletteLibrary, setPaletteLibrary] = useState(loadPaletteLibrary);
  const [grid, setGrid] = useState(true);
  const [onion, setOnion] = useState(false);
  const [symmetry, setSymmetry] = useState('off');
  const [toolHint, setToolHint] = useState(null);
  const [zoom, setZoom] = useState(100);
  const [pan, setPan] = useState([0, 0]);
  const [workspaceSize, setWorkspaceSize] = useState([800, 550]);
  const [position, setPosition] = useState(null);
  const [playIndex, setPlayIndex] = useState(null);
  const [menu, setMenu] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [newSize, setNewSize] = useState(32);
  const [toast, setToast] = useState('');
  const [saved, setSaved] = useState(true);
  const [renamingTitle, setRenamingTitle] = useState(false);
  const [renamingLayer, setRenamingLayer] = useState(null);
  const [layout, setLayout] = useState('horizontal');
  const [gridColumns, setGridColumns] = useState('4');
  const [exportType, setExportType] = useState('sheet');
  const [exportEnvironment, setExportEnvironment] = useState(false);
  const [gifLoop, setGifLoop] = useState(true);
  const [gifExporting, setGifExporting] = useState(false);
  const [tutorial, setTutorial] = useState(null);
  const originalProject = useRef(null);
  const history = useRef({ past: [], future: [] });
  const stroke = useRef(null);
  const wheelRotation = useRef(null);
  const rotateHeld = useRef(false);
  const board = useRef(null);
  const workbench = useRef(null);
  const upload = useRef(null);
  const importRequest = useRef(0);

  const frameIndex = Math.max(0, frames.findIndex(frame => frame.id === frameId));
  const frame = frames[frameIndex];
  const checkedFrames = useMemo(() => frameChecks?.clip === animation.id
    ? frames.filter(item => frameChecks.ids.includes(item.id)) : [], [animation.id, frameChecks, frames]);
  const checkedIds = useMemo(() => new Set(checkedFrames.map(item => item.id)), [checkedFrames]);
  const quickRotationScope = checkedIds.size ? 'selected' : 'frame';
  const opacityFrames = checkedFrames.length ? checkedFrames : [frame];
  const baseFrameOpacity = opacityFrames[0].opacity ?? 1;
  const mixedFrameOpacity = opacityFrames.some(item => (item.opacity ?? 1) !== baseFrameOpacity);
  const palette = paletteLibrary.palettes.find(item => item.id === paletteLibrary.activeId) || DEFAULT_PALETTE;
  const layer = project.layers.find(item => item.id === layerId) || project.layers[0];
  const below = project.layers[project.layers.indexOf(layer) + 1];
  const draftOpacity = opacityPreview?.id === layer.id ? opacityPreview.value : null;
  const previewProject = useMemo(() => draftOpacity === null ? project : {
    ...project, layers: project.layers.map(item => item.id === layer.id ? { ...item, opacity: draftOpacity } : item),
  }, [project, layer.id, draftOpacity]);
  const playback = playIndex !== null;
  const selectionArea = selection?.frameId === frame.id && selection.layerId === layer.id ? selection : null;
  const rectangle = selectionArea?.rectangle;
  const selectionMode = SELECTION_TOOLS.includes(tool);
  const mirrorX = symmetry === 'left-right' || symmetry === 'four-way';
  const mirrorY = symmetry === 'top-bottom' || symmetry === 'four-way';
  const paletteColor = colorTarget === 'secondary' ? secondaryColor : color;
  const displayFrame = playback ? frames[playIndex % frames.length] : frame;
  const previewOpacity = frameOpacityPreview !== null && opacityFrames.includes(displayFrame) ? frameOpacityPreview : null;
  const previewFrame = useMemo(() => {
    const shown = previewOpacity === null ? displayFrame : { ...displayFrame, opacity: previewOpacity };
    const gesture = wheelRotation.current;
    if (!rotationPreview || gesture?.frame !== displayFrame || gesture.project !== project ||
        gesture.checkedIds !== checkedIds || (checkedIds.size && !checkedIds.has(displayFrame.id)))
      return shown;
    const pixels = Object.fromEntries(project.layers.map(({ id }) =>
      [id, transformPixels(displayFrame.pixels[id], project.w, project.h, { rotate: rotationPreview })]));
    return { ...shown, pixels };
  }, [displayFrame, rotationPreview, project, previewOpacity, checkedIds]);
  const hasCustomTiming = frames.some(item => item.delayMs !== undefined);
  const validGrid = Number.isInteger(Number(gridColumns)) && Number(gridColumns) >= 1 && Number(gridColumns) <= frames.length;
  const exportColumns = exportType !== 'sheet' || layout === 'vertical' ? 1
    : layout === 'grid' ? Math.max(1, Math.min(frames.length, Number(gridColumns) || 1)) : frames.length;
  const exportSize = sheetSize(project.w, project.h, exportType === 'sheet' ? frames.length : 1, exportColumns);
  const environmentTime = useEnvironmentTime(project.environment, !dialog);
  const practicing = tutorial !== null;
  const checks = useMemo(() => tutorialChecks(project, tutorial), [project, tutorial]);
  const tutorialStep = tutorial?.step;
  const [, toolName, toolKey, ToolIcon] = TOOLS.find(item => item[0] === tool);
  const fitScale = Math.min((workspaceSize[0] - 24) / project.w, (workspaceSize[1] - 72) / project.h);
  const pixelSize = Math.max(1, Math.floor(fitScale * zoom / 100));
  const cursorSize = SIZED_TOOLS.includes(tool) ? brushSize : 1;
  const brushLeft = position ? position[0] - Math.floor((cursorSize - 1) / 2) : 0;
  const brushTop = position ? position[1] - Math.floor((cursorSize - 1) / 2) : 0;

  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWorkspaceSize([entry.contentRect.width, entry.contentRect.height]));
    observer.observe(workbench.current);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => renderFrame(board.current, previewProject, previewFrame,
    onion && !playback ? frames[frameIndex - 1] : null, true, environmentTime,
    onion && !playback ? frames[frameIndex + 1] : null),
  [previewProject, previewFrame, onion, playback, frameIndex, frames, environmentTime]);

  useEffect(() => {
    if (practicing || stroke.current) return;
    let cancelled = false;
    let savedLocally = false;
    try {
      localStorage.setItem(STORAGE, JSON.stringify(project));
      savedLocally = true;
      setSaved(true);
    } catch {
      setSaved(false);
    }
    saveLibraryProject(project).then(() => {
      if (cancelled) return;
      activeLibraryProject(project.libraryId);
      if (!savedLocally) {
        try { localStorage.removeItem(STORAGE); } catch {}
        setSaved(true);
      }
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [project, practicing]);

  useEffect(() => {
    if (!practicing) {
      try { localStorage.setItem(BRUSH_STORAGE, String(brushSize)); } catch {}
    }
  }, [brushSize, practicing]);

  useEffect(() => {
    if (practicing) return;
    try {
      if (secondaryColor) localStorage.setItem(SECONDARY_STORAGE, secondaryColor);
      else localStorage.removeItem(SECONDARY_STORAGE);
    } catch {}
  }, [secondaryColor, practicing]);

  useEffect(() => {
    setSelection(null);
  }, [frame.id, layer.id]);

  useEffect(() => {
    if (!playback) return;
    const timer = setTimeout(() => setPlayIndex(index => index === null ? null : (index + 1) % frames.length),
      frameDuration(displayFrame, fps));
    return () => clearTimeout(timer);
  }, [playIndex, playback, fps, displayFrame, frames.length]);

  useEffect(() => {
    if (tutorialStep !== 2 || tutorial.previewed || !playback || frames.length < 2 || playIndex === frameIndex) return;
    setTutorial(progress => ({ ...progress, previewed: true }));
  }, [tutorialStep, tutorial?.previewed, playback, playIndex, frameIndex, frames.length]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  function update(next) {
    current.current = next;
    setProject(next);
  }

  function remember(before) {
    history.current.past = [...history.current.past.slice(-59), before];
    history.current.future = [];
  }

  function commit(next) {
    remember(current.current);
    update(next);
  }

  function undo() {
    if (stroke.current || !history.current.past.length) return;
    setPlayIndex(null);
    setSelection(null);
    history.current.future.push(current.current);
    update(history.current.past.pop());
  }

  function redo() {
    if (stroke.current || !history.current.future.length) return;
    setPlayIndex(null);
    setSelection(null);
    history.current.past.push(current.current);
    update(history.current.future.pop());
  }

  function selectFrame(index) {
    setPlayIndex(null);
    setFrameId(frames[(index + frames.length) % frames.length].id);
  }

  function checkFrame(index, range = false) {
    if (stroke.current) return;
    const target = frames[index].id;
    const anchor = frames.findIndex(item => item.id === frameChecks?.anchor);
    const ids = new Set(checkedIds);
    if (range) {
      const start = anchor < 0 ? frameIndex : anchor;
      for (const item of frames.slice(Math.min(start, index), Math.max(start, index) + 1)) ids.add(item.id);
    } else if (ids.has(target)) ids.delete(target);
    else ids.add(target);
    setFrameChecks({ clip: animation.id, ids: [...ids], anchor: range && anchor >= 0 ? frameChecks.anchor : target });
  }

  function applyFrameOpacity(opacity) {
    setFrameOpacityPreview(null);
    if (stroke.current || !Number.isFinite(opacity) || opacity < 0 || opacity > 1) return;
    const before = current.current;
    const active = activeAnimation(before);
    if (active.id !== animation.id) return;
    const targets = new Set(opacityFrames.map(item => item.id));
    if (!active.frames.some(item => targets.has(item.id) && (item.opacity ?? 1) !== opacity)) return;
    const next = active.frames.map(item => targets.has(item.id) ? { ...item, opacity } : item);
    commit(changeAnimation(before, active.id, { frames: next }));
    setToast(targets.size === 1 ? 'Frame opacity updated.' : 'Opacity updated for ' + targets.size + ' frames.');
  }

  function updatePaletteLibrary(next) {
    setPaletteLibrary(next);
    return savePaletteLibrary(next);
  }

  function storePalette(draft) {
    const item = { ...draft, id: draft.id || id() };
    const savedPalettes = draft.id
      ? paletteLibrary.palettes.map(entry => entry.id === item.id ? item : entry)
      : [...paletteLibrary.palettes, item];
    const persisted = updatePaletteLibrary({ palettes: savedPalettes, activeId: item.id });
    setDialog(null);
    setToast(persisted ? 'Palette saved.' : 'Palette is available for this session. The browser could not save it.');
  }

  function newPaletteName(base = 'New palette') {
    let name = base;
    let suffix = 2;
    while ([DEFAULT_PALETTE, ...paletteLibrary.palettes].some(item => item.name.toLowerCase() === name.toLowerCase()))
      name = base + ' ' + suffix++;
    return name;
  }

  function togglePlayback() {
    setFrameDrawer(false);
    if (playback) selectFrame(playIndex);
    else setPlayIndex(frameIndex);
  }

  function addFrame() {
    insertFrames([makeFrame(project.w, project.h, project.layers)]);
    setFrameDrawer(false);
  }

  function duplicateFrame() {
    if (stroke.current) return;
    const pixels = Object.fromEntries(Object.entries(displayFrame.pixels).map(([layerId, colors]) => [layerId, colors.slice()]));
    insertFrames([{ ...displayFrame, id: id(), pixels }], displayFrame);
    setFrameDrawer(false);
  }

  function setAnimationFps(next) {
    const updatedFrames = hasCustomTiming ? frames.map(({ delayMs, ...item }) => item) : frames;
    commit(changeAnimation(project, animation.id, { fps: next, frames: updatedFrames }));
  }

  function insertFrames(newFrames, source = null) {
    const nextFrames = frames.slice();
    nextFrames.splice(frames.indexOf(source || frame) + 1, 0, ...newFrames);
    commit(changeAnimation(project, animation.id, { frames: nextFrames }));
    setPlayIndex(null);
    setFrameId(newFrames[0].id);
    trackTutorialFrames(newFrames, source);
  }

  function trackTutorialFrames(newFrames, source) {
    if (source && practicing) {
      const copies = Object.fromEntries(newFrames.map(item => [item.id, source.pixels]));
      setTutorial(progress => ({ ...progress, copies: { ...progress.copies, ...copies } }));
    }
  }

  function selectAnimation(animationId) {
    setFrameDrawer(false);
    if (animationId === animation.id) return;
    const next = project.animations.find(item => item.id === animationId);
    if (!next) return;
    setFrameChecks(null);
    update({ ...project, activeAnimationId: animationId });
    setFrameId(next.frames[0].id);
    setPlayIndex(null);
    setPosition(null);
  }

  function addAnimation(name, newFrames, select = false, animationFps = fps) {
    const next = makeAnimation(name, newFrames, animationFps);
    commit({
      ...project,
      animations: [...project.animations, next],
      activeAnimationId: select ? next.id : animation.id,
    });
    if (select) {
      setFrameId(newFrames[0].id);
      setPlayIndex(null);
    }
    return next;
  }

  function saveMotionAnimation(name, motionFrames, animationFps) {
    const names = new Set(project.animations.map(item => item.name.toLowerCase()));
    let unique = name;
    let suffix = 2;
    while (names.has(unique.toLowerCase())) unique = name + ' ' + suffix++;
    const nextFrames = motionFrames.map(item => ({ ...item, id: id() }));
    const saved = addAnimation(unique, nextFrames, false, animationFps);
    trackTutorialFrames(nextFrames.filter((_, index) => motionFrames[index].id !== frame.id), frame);
    return saved;
  }

  function deleteAnimation() {
    if (project.animations.length < 2) return;
    const index = project.animations.indexOf(animation);
    const animations = project.animations.filter(item => item.id !== animation.id);
    const next = animations[Math.min(index, animations.length - 1)];
    commit({ ...project, animations, activeAnimationId: next.id });
    setFrameId(next.frames[0].id);
    setPlayIndex(null);
    setDialog(null);
  }

  function deleteFrame() {
    if (frames.length < 2) return;
    const nextFrames = frames.filter(item => item !== frame);
    commit(changeAnimation(project, animation.id, { frames: nextFrames }));
    setPlayIndex(null);
    setFrameId(nextFrames[Math.min(frameIndex, nextFrames.length - 1)].id);
  }

  function reorderFrame(from, to) {
    if (stroke.current || from === to || to < 0 || to >= frames.length) return;
    const next = frames.slice();
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    commit(changeAnimation(project, animation.id, { frames: next }));
    setPlayIndex(null);
    setFrameId(moved.id);
    setToast('Frame moved to position ' + (to + 1) + '.');
  }

  function transformArtwork(operation, scope) {
    if (stroke.current || (scope === 'selected' && !checkedIds.size) || (operation.rotate !== undefined &&
      (!Number.isFinite(operation.rotate) || !operation.rotate || operation.rotate % 90 !== 0))) return;
    if (operation.w !== undefined) {
      if (!Number.isInteger(operation.w) || !Number.isInteger(operation.h) ||
          operation.w < project.w || operation.h < project.h ||
          Math.max(operation.w, operation.h) > MAX_CANVAS_SIZE) return;
      operation = { ...operation, anchor: [.5, .5] };
    }
    const next = {
      ...project, w: operation.w ?? project.w, h: operation.h ?? project.h,
      animations: project.animations.map(clip => {
        if (scope !== 'project' && clip.id !== animation.id) return clip;
        return { ...clip, frames: clip.frames.map(item => {
          if ((scope === 'frame' && item !== frame) || (scope === 'selected' && !checkedIds.has(item.id))) return item;
          const pixels = Object.fromEntries(project.layers.map(({ id }) =>
            [id, transformPixels(item.pixels[id], project.w, project.h, operation)]));
          return { ...item, ...transformCharacterPose(item, operation), pixels };
        }) };
      }),
    };
    commit(next);
    setPlayIndex(null);
    setSelection(null);
    if (operation.w) fit();
    setToast(operation.flip ? 'Artwork flipped.' : operation.rotate
      ? scope === 'selected' && checkedIds.size > 1 ? 'Rotated ' + checkedIds.size + ' frames.' : 'Artwork rotated.'
      : 'Canvas resized.');
    setDialog(null);
  }

  function openCanvasSettings() {
    if (playback) selectFrame(playIndex);
    setDialog('canvas');
    setMenu(false);
  }

  function finishWheelRotation(cancelled = false) {
    const gesture = wheelRotation.current;
    wheelRotation.current = null;
    setRotationPreview(0);
    if (!cancelled && gesture?.angle && gesture.project === current.current && gesture.frame === frame &&
        gesture.checkedIds === checkedIds && !playback && !dialog)
      transformArtwork({ rotate: gesture.angle }, quickRotationScope);
  }

  function addLayer() {
    const next = { id: id(), name: 'Layer ' + (project.layers.length + 1), visible: true };
    const animations = mapProjectFrames(project, item => ({ ...item, pixels: { ...item.pixels, [next.id]: empty(project.w, project.h) } }));
    commit({ ...project, layers: [next, ...project.layers], animations });
    setLayerId(next.id);
  }

  function duplicateLayer() {
    if (stroke.current) return;
    const copy = { ...layer, id: id(), name: layer.name.slice(0, 35) + ' copy' };
    const layers = project.layers.slice();
    layers.splice(layers.indexOf(layer), 0, copy);
    const animations = mapProjectFrames(project, item => ({
      ...item, pixels: { ...item.pixels, [copy.id]: item.pixels[layer.id].slice() },
    }));
    commit({ ...project, layers, animations });
    setLayerId(copy.id);
  }

  function mergeLayer() {
    if (!layer.visible || !below?.visible || stroke.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = project.w;
    canvas.height = project.h;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) { setToast('The layers could not be merged.'); return; }
    const linked = [layer.id, below.id].includes(project.character?.layerId);
    const pair = { ...project, layers: [layer, below] };
    const animations = mapProjectFrames(project, item => {
      context.clearRect(0, 0, project.w, project.h);
      paintFrame(context, pair, item, { respectFrameOpacity: false });
      const pixels = { ...item.pixels, [below.id]: pixelsFromImageData(context.getImageData(0, 0, project.w, project.h).data) };
      delete pixels[layer.id];
      return linked ? { ...item, pixels, characterPose: undefined, characterEdits: undefined } : { ...item, pixels };
    });
    const layers = project.layers.filter(item => item !== layer).map(item => item === below ? { ...item, opacity: 1 } : item);
    commit({ ...project, layers, animations, character: linked ? undefined : project.character });
    setLayerId(below.id);
    setPlayIndex(null);
    setDialog(null);
    setToast('Layers merged across all animations.');
  }

  function changeLayer(item, changes) {
    if (stroke.current) return;
    commit({ ...project, layers: project.layers.map(entry => entry.id === item.id ? { ...entry, ...changes } : entry) });
  }

  function moveLayer(delta) {
    const layers = project.layers.slice();
    const index = layers.indexOf(layer);
    if (index + delta < 0 || index + delta >= layers.length) return;
    [layers[index], layers[index + delta]] = [layers[index + delta], layers[index]];
    commit({ ...project, layers });
  }

  function deleteLayer() {
    if (project.layers.length < 2) return;
    const layers = project.layers.filter(item => item !== layer);
    const animations = mapProjectFrames(project, item => {
      const pixels = { ...item.pixels };
      delete pixels[layer.id];
      return { ...item, pixels };
    });
    commit({ ...project, layers, animations, character: project.character?.layerId === layer.id ? undefined : project.character });
    setLayerId(layers[0].id);
  }

  function replaceProject(next, fromLibrary = false) {
    importRequest.current++;
    if (!fromLibrary) {
      saveLibraryProject(current.current, true).catch(() => setToast('The previous project could not be backed up.'));
    }
    next = identifyProject(next, fromLibrary);
    commit(next);
    setFrameId(activeAnimation(next).frames[0].id);
    setFrameChecks(null);
    setFrameDrawer(false);
    setLayerId(next.layers[0].id);
    setPlayIndex(null);
    fit();
    setDialog(null);
  }

  function startTutorial() {
    if (practicing) { setDialog(null); return; }
    originalProject.current = {
      project: current.current, history: history.current, frameId, layerId, frameChecks,
      tool, brushSize, color, secondaryColor, colorTarget, selectVisible, grid, onion, symmetry, zoom, pan,
    };
    const practice = { ...makeProject('Blank', 16, 16), name: 'My First Sprite' };
    const practiceFrame = activeAnimation(practice).frames[0];
    history.current = { past: [], future: [] };
    update(practice);
    setFrameId(practiceFrame.id);
    setFrameChecks(null);
    setFrameDrawer(false);
    setLayerId(practice.layers[0].id);
    setTool('pencil');
    setBrushSize(1);
    setColor('#a8ec72');
    setSecondaryColor(null);
    setColorTarget('primary');
    setSelectVisible(false);
    setGrid(true);
    setOnion(false);
    setSymmetry('off');
    setPlayIndex(null);
    setPosition(null);
    fit();
    setTutorial({ step: 0, firstId: practiceFrame.id, copies: {}, previewed: false, exported: false });
    setDialog(null);
  }

  function restoreOriginalProject() {
    const original = originalProject.current;
    if (!original) return;
    history.current = original.history;
    update(original.project);
    setFrameId(original.frameId);
    setFrameChecks(original.frameChecks);
    setLayerId(original.layerId);
    setTool(original.tool);
    setBrushSize(original.brushSize);
    setColor(original.color);
    setSecondaryColor(original.secondaryColor);
    setColorTarget(original.colorTarget);
    setSelectVisible(original.selectVisible);
    setGrid(original.grid);
    setOnion(original.onion);
    setSymmetry(original.symmetry);
    setZoom(original.zoom);
    setPan(original.pan);
    setPlayIndex(null);
    setPosition(null);
    setTutorial(null);
    setDialog(null);
    originalProject.current = null;
  }

  function fit() {
    setZoom(100);
    setPan([0, 0]);
  }

  function adjustZoom(amount) {
    setZoom(value => Math.min(300, Math.max(25, value + amount)));
  }

  function locate(event) {
    const rect = board.current.getBoundingClientRect();
    const x = Math.floor((event.clientX - rect.left) * project.w / rect.width);
    const y = Math.floor((event.clientY - rect.top) * project.h / rect.height);
    return { x, y, inside: x >= 0 && x < project.w && y >= 0 && y < project.h };
  }

  function choosePaletteColor(value, exact = true) {
    const next = exact ? value : colorWithOpacity(value, paletteColor ? brushOpacity(paletteColor) : 100);
    if (colorTarget === 'secondary') setSecondaryColor(next);
    else setColor(next);
  }

  function setActiveOpacity(opacity) {
    choosePaletteColor(colorWithOpacity(paletteColor || color, opacity));
  }

  function markSelection(area, mask) {
    setSelection(area ? { frameId: frame.id, layerId: layer.id, rectangle: area, mask } : null);
  }

  function selectionLayers() {
    return (selectVisible ? project.layers : [layer]).filter(item => item.visible).map(item => item.id);
  }

  function selectedPixels(area, mask) {
    return selectionPixels(frame, selectionLayers(), project.w, project.h, area, mask);
  }

  function selectionContains(x, y) {
    return includesPixel(rectangle, x, y) && (!selectionArea.mask || selectionArea.mask.has(y * project.w + x));
  }

  function markMovedSelection(area, w, h, offset) {
    const moved = moveSelectionArea(area, w, h, offset);
    markSelection(moved?.rectangle, moved?.mask);
  }

  function selectSprite() {
    if (stroke.current) return;
    setTool('select');
    setPlayIndex(null);
    const content = selectedPixels();
    markSelection(content?.bounds);
    if (!content) setToast('There are no visible pixels to select.');
  }

  function nudgeSelection(dx, dy) {
    const content = selectedPixels(rectangle, selectionArea?.mask);
    if (!content) return;
    const offset = selectionOffset(content, project.w, project.h, dx, dy);
    if (!offset.some(Boolean)) return;
    commit(withFramePixels(project, frame, moveSelectedPixels(frame, content, project.w, offset)));
    markMovedSelection(selectionArea, project.w, project.h, offset);
  }

  function copySelection(cut = false) {
    if (!rectangle || playback || stroke.current) return;
    const content = selectedPixels(rectangle, selectionArea?.mask);
    if (!content) { setToast('No pixels in the selection.'); return; }
    setClipboard(content);
    if (cut) commit(withFramePixels(project, frame, clearSelectedPixels(frame, content, project.w)));
    setToast(cut ? 'Selection cut. Choose a frame or layer, then paste.' : 'Selection copied. Choose a frame or layer, then paste.');
  }

  function pasteSelection() {
    if (!clipboard || stroke.current || playback) return;
    if (!layer.visible) { setToast('Show this layer before pasting.'); return; }
    const preserveLayers = selectVisible && clipboard.layers.length > 1 &&
      clipboard.layers.every(({ layerId }) => project.layers.some(item => item.id === layerId && item.visible));
    const { changes, rectangle: pasted } = pasteSelectedPixels(frame, clipboard, project, layer.id,
      rectangle || clipboard.bounds, preserveLayers);
    commit(withFramePixels(project, frame, changes));
    setTool('select');
    markSelection(pasted);
  }

  function applyStroke(drawing, x, y) {
    const { baseProject, baseFrame, targetLayer, mode, pigment, mirrorX, mirrorY, size } = drawing;
    const { w, h } = baseProject;
    function stamp(px, py, apply) {
      const reflectedX = w - 1 - px, reflectedY = h - 1 - py;
      apply(px, py);
      if (mirrorX && reflectedX !== px) apply(reflectedX, py);
      if (mirrorY && reflectedY !== py) {
        apply(px, reflectedY);
        if (mirrorX && reflectedX !== px) apply(reflectedX, reflectedY);
      }
    }
    if (mode === 'fill') {
      stamp(x, y, (px, py) => flood(drawing.pixels, w, h, px, py, pigment));
    } else {
      const isShape = SHAPE_TOOLS.includes(mode);
      if (isShape) drawing.pixels = baseFrame.pixels[targetLayer].slice();
      const from = isShape ? drawing.start : drawing.last;
      const putPixel = (px, py) => { drawing.pixels[py * w + px] = pigment; };
      const paint = (px, py) => stamp(px, py, putPixel);
      if (mode === 'circle' || mode === 'ellipse') {
        let end = [x, y];
        if (mode === 'circle') {
          const [sx, sy] = from;
          const dx = x < sx || (x === sx && sx > (w - 1) / 2) ? -1 : 1;
          const dy = y < sy || (y === sy && sy > (h - 1) / 2) ? -1 : 1;
          const radius = Math.min(Math.max(Math.abs(x - sx), Math.abs(y - sy)), dx < 0 ? sx : w - 1 - sx, dy < 0 ? sy : h - 1 - sy);
          end = [sx + dx * radius, sy + dy * radius];
        }
        ellipseOutline(selectionRectangle(from, end), size, paint);
      } else if (mode === 'rectangle') {
        const { left, right, top, bottom } = selectionRectangle(from, [x, y]);
        for (let py = top; py <= bottom; py++) {
          for (let px = left; px <= right; px++) {
            if (Math.min(px - left, right - px, py - top, bottom - py) < size) paint(px, py);
          }
        }
      } else {
        const inset = Math.floor((size - 1) / 2);
        for (const [px, py] of linePoints(from, [x, y])) {
          const left = px - inset, top = py - inset;
          for (let row = Math.max(0, top); row < Math.min(h, top + size); row++) {
            for (let col = Math.max(0, left); col < Math.min(w, left + size); col++) paint(col, row);
          }
        }
      }
    }
    drawing.last = [x, y];
    update(withFramePixels(baseProject, baseFrame, { [targetLayer]: drawing.pixels.slice() }));
  }

  function pointerDown(event) {
    if (stroke.current || wheelRotation.current || ![0, 1, 2].includes(event.button)) return;
    const { x, y, inside } = locate(event);
    if (event.button === 1 || (tool === 'hand' && event.button === 0)) {
      event.preventDefault();
      stroke.current = { mode: 'pan', pointer: event.pointerId, start: [event.clientX, event.clientY], pan };
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }
    if (!inside) return;
    if (playback) { setPlayIndex(null); return; }
    if (tool === 'picker' && event.button === 0) {
      const sample = project.layers.filter(item => item.visible && item.opacity !== 0).map(item => frame.pixels[item.id][y * project.w + x]).find(Boolean);
      if (sample) { setColor(sample); setTool('pencil'); }
      return;
    }
    if (selectionMode && event.button === 0) {
      event.preventDefault();
      const start = [x, y];
      const content = selectionContains(x, y) ? selectedPixels(rectangle, selectionArea?.mask) : null;
      if (tool === 'wand' && !content) {
        const found = wandSelection(frame, selectionLayers(), project.w, project.h, x, y);
        markSelection(found?.rectangle, found?.mask);
        if (!found) setToast('Click a colored pixel to select its connected area.');
        return;
      }
      event.currentTarget.setPointerCapture(event.pointerId);
      stroke.current = {
        mode: content ? 'move-selection' : tool === 'lasso' ? 'lasso-selection' : 'marquee', pointer: event.pointerId,
        start, baseProject: project, baseFrame: frame, area: selectionArea, content, offset: [0, 0], points: [start],
      };
      if (!content) {
        if (tool === 'lasso') { markSelection(null); setLassoPath([start]); }
        else markSelection(selectionRectangle(start, start));
      }
      return;
    }
    if (!layer.visible) { setToast('Show this layer to draw on it.'); return; }
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const mode = selectionMode || tool === 'picker' || tool === 'hand' ? 'pencil' : tool;
    stroke.current = {
      mode, pointer: event.pointerId, baseProject: project, baseFrame: frame, targetLayer: layer.id,
      pixels: frame.pixels[layer.id].slice(), start: [x, y], last: [x, y],
      pigment: mode === 'eraser' ? null : normalizedColor(event.button === 2 ? secondaryColor : color),
      mirrorX, mirrorY, size: brushSize,
    };
    applyStroke(stroke.current, x, y);
  }

  function pointerMove(event) {
    const drawing = stroke.current;
    if (drawing?.pointer === event.pointerId && drawing.mode === 'pan') {
      setPan([drawing.pan[0] + event.clientX - drawing.start[0], drawing.pan[1] + event.clientY - drawing.start[1]]);
      return;
    }
    const { x, y, inside } = locate(event);
    setPosition(inside ? [x, y] : null);
    if (!drawing || drawing.pointer !== event.pointerId || drawing.mode === 'fill') return;
    if (drawing.mode === 'move-selection') {
      const { baseProject, baseFrame, content, start } = drawing;
      const offset = selectionOffset(content, baseProject.w, baseProject.h, x - start[0], y - start[1]);
      if (offset[0] === drawing.offset[0] && offset[1] === drawing.offset[1]) return;
      drawing.offset = offset;
      update(offset.some(Boolean)
        ? withFramePixels(baseProject, baseFrame, moveSelectedPixels(baseFrame, content, baseProject.w, offset))
        : baseProject);
      markMovedSelection(drawing.area, baseProject.w, baseProject.h, offset);
      return;
    }
    const nextX = Math.max(0, Math.min(project.w - 1, x));
    const nextY = Math.max(0, Math.min(project.h - 1, y));
    if (drawing.mode === 'marquee') {
      markSelection(selectionRectangle(drawing.start, [nextX, nextY]));
      return;
    }
    if (drawing.mode === 'lasso-selection') {
      const last = drawing.points.at(-1);
      if (last[0] !== nextX || last[1] !== nextY) {
        drawing.points = [...drawing.points, [nextX, nextY]];
        setLassoPath(drawing.points);
      }
      return;
    }
    if (drawing.last[0] !== nextX || drawing.last[1] !== nextY) applyStroke(drawing, nextX, nextY);
  }

  function pointerEnd(event) {
    const drawing = stroke.current;
    if (!drawing || drawing.pointer !== event.pointerId) return;
    stroke.current = null;
    if (drawing.mode === 'pan' || drawing.mode === 'marquee') return;
    if (drawing.mode === 'lasso-selection') {
      const area = lassoSelection(drawing.points, project.w, project.h);
      setLassoPath(null);
      markSelection(area?.rectangle, area?.mask);
      return;
    }
    const changed = drawing.mode === 'move-selection' ? drawing.offset.some(Boolean)
      : drawing.pixels.some((value, index) => value !== drawing.baseFrame.pixels[drawing.targetLayer][index]);
    if (changed) {
      remember(drawing.baseProject);
      update({ ...current.current });
    } else {
      update(drawing.baseProject);
    }
  }

  function cancelStroke(event) {
    const drawing = stroke.current;
    if (!drawing || (event && drawing.pointer !== event.pointerId)) return;
    stroke.current = null;
    if (drawing.mode === 'pan') {
      setPan(drawing.pan);
      return;
    }
    if (['marquee', 'move-selection', 'lasso-selection'].includes(drawing.mode)) {
      setLassoPath(null);
      markSelection(drawing.area?.rectangle, drawing.area?.mask);
    }
    update(drawing.baseProject);
  }

  function download(file, name) {
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportName() {
    return fileSlug(project.name) || 'sprite';
  }

  function saveEditableCopy() {
    const { libraryId, ...editable } = project;
    download(new Blob([JSON.stringify(editable)], { type: 'application/json' }), exportName() + '.pixelsprout.json');
  }

  function downloadPixels(frames, name, columns, onDownload, environment = false) {
    const { width, height } = sheetSize(project.w, project.h, frames.length, columns);
    const tooLarge = () => setToast('This sheet is too large. Try exporting one frame.');
    if (width > 16384 || height > 16384) { tooLarge(); return; }
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) { tooLarge(); return; }
    let time = 0;
    frames.forEach((item, index) => {
      paintFrame(context, project, item, {
        offsetX: project.w * (index % columns), offsetY: project.h * Math.floor(index / columns), environment, time,
      });
      time += frameDuration(item, fps);
    });
    canvas.toBlob(blob => {
      if (!blob) { tooLarge(); return; }
      download(blob, name);
      onDownload?.();
    }, 'image/png');
  }

  function downloadBackground(environment) {
    const canvas = document.createElement('canvas');
    canvas.width = project.w;
    canvas.height = project.h;
    const context = canvas.getContext('2d');
    if (!context) return;
    paintEnvironment(context, project.w, project.h, environment);
    const name = exportName() + '-' + (environment.scene === 'none' ? 'layout' : environment.scene) + '-background.png';
    canvas.toBlob(blob => { if (blob) download(blob, name); }, 'image/png');
  }

  function downloadTileset(layout, atlas, type, assets) {
    const suffix = '-' + atlas.tileSize + 'px' + (atlas.onlyUsed ? '-placed' : '');
    const image = exportName() + '-tileset' + suffix + '.png';
    if (type === 'map') {
      const data = environmentMap(layout, atlas, image);
      download(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), exportName() + '-map' + suffix + '.json');
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = atlas.width;
    canvas.height = atlas.height;
    const context = canvas.getContext('2d');
    if (!context) return;
    paintTileset(context, atlas, assets);
    canvas.toBlob(blob => { if (blob) download(blob, image); }, 'image/png');
  }

  function downloadTile(tile, scale, type) {
    const strip = tileStrip(tile, scale);
    const name = exportName() + '-' + (fileSlug(tile.name) || 'tile') + '-' + strip.tileWidth + 'px';
    const image = name + '.png';
    if (type === 'json') {
      const data = { version: 1, image, id: tile.id, name: tile.name, layer: tile.layer, collision: tile.collision, fps: tile.fps, ...strip };
      download(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), name + '.json');
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = strip.width;
    canvas.height = strip.height;
    const context = canvas.getContext('2d');
    if (!context) return;
    strip.frames.forEach(frame => paintTile(context, tile, frame.x, frame.y, frame.width, frame.height, frame.frame));
    canvas.toBlob(blob => { if (blob) download(blob, image); }, 'image/png');
  }

  async function exportProject() {
    const name = exportName() + (project.animations.length > 1 ? '-' + (fileSlug(animation.name) || 'animation') : '');
    if (exportType === 'project') {
      saveEditableCopy();
    } else if (exportType === 'gif') {
      if (gifExporting) return;
      setGifExporting(true);
      try {
        const { exportAnimatedGif } = await import('./animatedGif');
        const gif = await exportAnimatedGif(project, animation, { loop: gifLoop, environment: exportEnvironment });
        download(gif, name + '.gif');
      } catch {
        setToast('The GIF could not be created.');
        return;
      } finally {
        setGifExporting(false);
      }
    } else {
      const exportFrames = exportType === 'frame' ? [frame] : frames;
      downloadPixels(exportFrames, name + (exportType === 'sheet' ? '-sheet' : '') + '.png', exportColumns, () => {
        if (tutorialStep === 3 && exportType === 'sheet' && exportFrames.length > 1) {
          setTutorial(progress => progress?.firstId === tutorial.firstId ? { ...progress, exported: true } : progress);
        }
      }, exportEnvironment);
    }
    setDialog(null);
  }

  function chooseImport(types = IMPORT_TYPES) {
    upload.current.accept = types;
    upload.current.click();
    setMenu(false);
  }

  async function importProject(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    const request = ++importRequest.current;
    try {
      let next;
      if (file.name.toLowerCase().endsWith('.json')) {
        next = readProject(JSON.parse(await file.text()));
        if (!next) throw new Error('Choose a valid PixelSprout project file.');
      } else if (file.type === 'image/gif' || /\.gif$/i.test(file.name)) {
        setToast('Reading GIF frames…');
        const { importAnimatedGif } = await import('./animatedGif');
        next = await importAnimatedGif(file);
      } else {
        const bitmap = await createImageBitmap(file);
        try {
          const { width: w, height: h } = bitmap;
          if (w > MAX_CANVAS_SIZE || h > MAX_CANVAS_SIZE) throw new Error('Choose an image up to ' + MAX_CANVAS_SIZE + ' × ' + MAX_CANVAS_SIZE + ' pixels.');
          next = makeProject('Blank', w, h);
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const context = canvas.getContext('2d');
          context.drawImage(bitmap, 0, 0);
          const rgba = context.getImageData(0, 0, w, h).data;
          next.name = file.name.replace(/\.[^.]+$/, '');
          activeAnimation(next).frames[0].pixels[next.layers[0].id] = pixelsFromImageData(rgba);
        } finally {
          bitmap.close();
        }
      }
      if (request !== importRequest.current || originalProject.current) return;
      replaceProject(next);
      setToast('Project imported.');
    } catch (error) {
      if (request === importRequest.current)
        setToast(error instanceof SyntaxError ? 'This project file could not be read.' : error.message || 'This file could not be imported.');
    }
  }

  useEffect(() => {
    function keyboard(event) {
      if (event.key === 'Escape') setMenu(false);
      if (dialog || event.target.closest('input, textarea, select, [contenteditable]')) return;
      const key = event.key.toLowerCase();
      if (key === 'escape' && frameDrawer) {
        setFrameDrawer(false);
        return;
      }
      if (key === 'escape' && wheelRotation.current) {
        finishWheelRotation(true);
        return;
      }
      if (key === 't' && !event.ctrlKey && !event.metaKey && !event.altKey) {
        rotateHeld.current = true;
        return;
      }
      if (key === 'escape' && selectionMode && (rectangle || stroke.current)) {
        cancelStroke();
        markSelection(null);
        return;
      }
      if ((event.ctrlKey || event.metaKey) && key === 'a') {
        event.preventDefault();
        selectSprite();
        return;
      }
      if ((event.ctrlKey || event.metaKey) && ((selectionMode && rectangle && ['c', 'x'].includes(key)) ||
          (key === 'v' && clipboard))) {
        event.preventDefault();
        if (key === 'v') pasteSelection();
        else copySelection(key === 'x');
        return;
      }
      if ((event.ctrlKey || event.metaKey) && ['z', 'y'].includes(key)) {
        event.preventDefault();
        if (event.shiftKey || key === 'y') redo(); else undo();
        return;
      }
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.shiftKey && key === 'd') {
        event.preventDefault();
        if (!event.repeat) duplicateFrame();
        return;
      }
      if (selectionMode && rectangle && !playback && key.startsWith('arrow')) {
        event.preventDefault();
        if (!stroke.current) nudgeSelection(
          Number(key === 'arrowright') - Number(key === 'arrowleft'),
          Number(key === 'arrowdown') - Number(key === 'arrowup'),
        );
        return;
      }
      const next = TOOLS.find(item => item[2].toLowerCase() === key);
      if (next) setTool(next[0]);
      if (key === ' ' && event.target.tagName !== 'BUTTON') { event.preventDefault(); togglePlayback(); }
      if (key === 'arrowleft' || key === 'arrowright') { event.preventDefault(); selectFrame(frameIndex + (key === 'arrowleft' ? -1 : 1)); }
      if (key === '+' || key === '=') adjustZoom(25);
      if (key === '[' || key === ']') setBrushSize(size => Math.max(1, Math.min(MAX_BRUSH_SIZE, size + (key === '[' ? -1 : 1))));
      if (key === '-') adjustZoom(-25);
      if (key === '0') fit();
      if (key === '?') setDialog('help');
    }
    function wheel(event) {
      if (!rotateHeld.current || dialog || playback || stroke.current || !event.deltaY) return;
      event.preventDefault();
      const previous = wheelRotation.current;
      const sameTargets = previous?.project === project && previous.frame === frame && previous.checkedIds === checkedIds;
      const angle = rotationAngle((sameTargets ? previous.angle : 0)
        + Math.sign(event.deltaY) * 90);
      wheelRotation.current = { project, frame, checkedIds, angle };
      setRotationPreview(angle);
    }
    function release(event) {
      if (event?.type === 'keyup' && event.key.toLowerCase() !== 't') return;
      rotateHeld.current = false;
      if (wheelRotation.current) finishWheelRotation();
    }
    const surface = workbench.current;
    window.addEventListener('keydown', keyboard);
    window.addEventListener('keyup', release);
    window.addEventListener('blur', release);
    surface.addEventListener('wheel', wheel, { passive: false });
    return () => {
      window.removeEventListener('keydown', keyboard);
      window.removeEventListener('keyup', release);
      window.removeEventListener('blur', release);
      surface.removeEventListener('wheel', wheel);
    };
  });

  function closeDialog() { setDialog(null); }

  function showToolHint(event) {
    const target = event.target.closest('[data-rail-description]');
    if (!target || (event.type === 'focus' && !event.target.matches(':focus-visible'))) {
      setToolHint(null);
      return;
    }
    const { top, height, right } = target.getBoundingClientRect();
    const { railLabel, railDescription } = target.dataset;
    setToolHint({ label: railLabel, description: railDescription,
      top: Math.max(35, Math.min(window.innerHeight - 35, top + height / 2)), left: right + 9 });
  }

  return <div className="app">
    <header className="topbar">
      <div className="brand">
        <div className="brand-mark" aria-hidden="true">{Array.from({ length: 9 }, (_, pixel) => <i key={pixel} />)}</div>
        <div className="brand-text">Pixel<span>Sprout</span><small>SPRITE STUDIO</small></div>
      </div>
      <div className="top-divider brand-divider" />
      <div className="project-menu">
        <button className="text-button project-button" onClick={() => setMenu(!menu)}
          aria-expanded={menu}>File <ChevronDown size={13} /></button>
        {menu && <div className="dropdown">
          {practicing
            ? <button onClick={() => { setDialog('tutorial-exit'); setMenu(false); }}><FolderOpen size={16} /> Return to original project</button>
            : <>
              <button onClick={() => { setDialog('new'); setMenu(false); }}><FilePlus size={16} /> New project</button>
              <button onClick={() => { setDialog('library'); setMenu(false); }}><FolderOpen size={16} /> Project library</button>
              <button onClick={() => { setDialog('sprite-generator'); setMenu(false); }}><Sparkles size={16} /> Sprite generator</button>
              <button onClick={() => chooseImport()}><FolderOpen size={16} /> Open project or image</button>
              <button onClick={() => chooseImport('image/gif,.gif')}><Film size={16} /> Import animated GIF</button>
              <button onClick={() => { setDialog('sheet-import'); setMenu(false); }}><Columns2 size={16} /> Import sprite sheet</button>
              <button onClick={openCanvasSettings}><Frame size={16} /> Resize or flip canvas</button>
            </>}
          <button onClick={() => { setRenamingTitle(true); setMenu(false); }}><Pencil size={16} /> Rename project</button>
        </div>}
      </div>
      <div className="top-divider" />
      <div className="document-title">
        {renamingTitle
          ? <Rename label="Project name" value={project.name} maxLength={70} save={name => commit({ ...project, name })} close={() => setRenamingTitle(false)} />
          : <button className="name-button" title="Rename project" onClick={() => setRenamingTitle(true)}>{project.name}<Pencil size={12} /></button>}
      </div>
      <div className={'save-status ' + (practicing ? 'practice-status' : saved ? '' : 'save-error')}
        title={practicing ? 'Practice canvas. Download an editable copy to save it.' : saved ? 'Saved in this browser' : 'Browser storage unavailable'}>
        {practicing ? <GraduationCap size={14} /> : saved && <Check size={13} />}
        <span>{practicing ? 'Practice' : saved ? 'Autosaved' : 'Unsaved'}</span>
      </div>
      <div className="top-actions">
        <button className="text-button feedback-button" aria-label="Send feedback" title="Send feedback"
          onClick={() => setDialog('feedback')}><MessageSquare size={16} /> <span>Feedback</span></button>
        <button className="text-button help-button" aria-label="Quick guide" onClick={() => setDialog('help')}><CircleHelp size={16} /> <span>Quick guide</span></button>
        <button className={'primary-button ' + (tutorialStep === 3 && !tutorial.exported ? 'tutorial-highlight' : '')} onClick={() => {
          if (playback) selectFrame(playIndex);
          setExportType('sheet');
          if (layout === 'grid' && !validGrid) setGridColumns(String(Math.min(4, frames.length)));
          setExportEnvironment(false);
          setDialog('export');
        }}><ArrowDownToLine size={16} /> Export <ChevronDown className="export-chevron" size={13} /></button>
      </div>
      <input ref={upload} type="file" accept={IMPORT_TYPES} hidden onChange={importProject} />
    </header>

    <main className="editor">
      <aside className="toolrail" aria-label="Drawing tools"
        onPointerOver={event => { if (event.pointerType === 'mouse' || event.pointerType === 'pen') showToolHint(event); }}
        onPointerLeave={() => setToolHint(null)} onFocus={showToolHint}
        onBlur={() => setToolHint(null)}
        onKeyDown={event => { if (event.key === 'Escape') setToolHint(null); }}>
        <div className="rail-label">TOOLS</div>
        <IconButton icon={ListVideo} className={'animation-toggle' + (tutorialStep === 1 ? ' tutorial-highlight' : '')}
          label="Frames" title={undefined}
          aria-expanded={frameDrawer} aria-controls="frame-sidebar"
          {...railTip('Frames', 'Open the frame list for the current animation.')}
          onClick={() => { setToolHint(null); setFrameDrawer(!frameDrawer); }} />
        <div className="rail-tools" onScroll={() => setToolHint(null)}>
          {TOOLS.map(([value, label, shortcut, Icon, description], index) => <React.Fragment key={value}>
            {(index === 4 || index === 8) && <div className="rail-divider" />}
            {value === 'pencil' ? <div className="pencil-tools">
              <IconButton icon={Icon} label={label + ' (' + shortcut + ')'} active={tool === value} title={undefined}
                {...railTip(label + ' (' + shortcut + ')', description)} onClick={() => setTool(value)} />
              <div className="quick-brushes" role="group" aria-label="Quick brush sizes">
                {[1, 2, 3].map(size => <button key={size} type="button" aria-label={'Brush size ' + size + ' px'}
                  aria-pressed={size === brushSize} {...railTip(size + ' px', 'Set the brush size to ' + size + ' px.')}
                  onClick={() => { setBrushSize(size); if (!SIZED_TOOLS.includes(tool)) setTool('pencil'); }}>
                  <span aria-hidden="true" style={{ '--brush-dot': (size + 1) * 2 + 'px' }} />
                </button>)}
              </div>
            </div> : <IconButton icon={Icon} label={label + ' (' + shortcut + ')'} active={tool === value} title={undefined}
              {...railTip(label + ' (' + shortcut + ')', description)}
              className={value === 'ellipse' ? 'ellipse-tool' : ''} onClick={() => setTool(value)} />}
          </React.Fragment>)}
        </div>
        <IconButton icon={RotateCw} label="Rotate 90° clockwise" title={undefined}
          {...railTip('Rotate 90° clockwise', 'Turn checked frames, or the current frame, a quarter turn clockwise.')}
          onClick={() => transformArtwork({ rotate: 90 }, quickRotationScope)} />
        <IconButton icon={Settings2} label="Canvas settings" title={undefined}
          {...railTip('Canvas settings', 'Resize the canvas, flip artwork, or rotate multiple frames.')}
          onClick={() => { setToolHint(null); openCanvasSettings(); }} />
        <div className="rail-bottom">
          <label className="rail-color" {...railTip('Primary color', 'Choose the color for left-click drawing.')}
            style={{ '--color': color }} onClick={() => setColorTarget('primary')}>
            <input type="color" aria-label="Choose brush color" value={color.slice(0, 7)}
              onChange={event => setColor(colorWithOpacity(event.target.value, brushOpacity(color)))} />
          </label>
          <label className="rail-color"
            {...railTip('Secondary color', 'Choose the color for right-click drawing. Transparent erases.')}
            style={{ '--color': secondaryColor }} onClick={() => setColorTarget('secondary')}>
            <input type="color" aria-label="Choose secondary brush color" value={(secondaryColor || '#000000').slice(0, 7)}
              onChange={event => setSecondaryColor(colorWithOpacity(event.target.value, secondaryColor ? brushOpacity(secondaryColor) : 100))} />
          </label>
          <button className="rail-opacity" aria-label="Brush opacity"
            {...railTip('Brush opacity', 'Set how transparent your brush color is.')}
            onClick={() => { setToolHint(null); setDialog('brush-opacity'); }}>{brushOpacity(paletteColor)}%</button>
        </div>
        {toolHint && <div className="rail-tooltip" role="tooltip" style={{ top: toolHint.top, left: toolHint.left }}>
          <strong>{toolHint.label}</strong><span>{toolHint.description}</span>
        </div>}
      </aside>

      <aside className={'media-sidebar' + (frameDrawer ? ' expanded' : '')} id="frame-sidebar" aria-label="Frames">
        <section className="timeline" aria-label="Animation timeline">
          <div className="timeline-heading">
            <h2>Frames <span>{frames.length}</span></h2>
            <IconButton icon={X} label="Close frames" className="animation-close" onClick={() => setFrameDrawer(false)} />
          </div>
          <div className="frame-tools">
            <div className="frame-selection-actions">
              <button type="button" className="secondary-button" aria-label="Select all frames"
                disabled={checkedFrames.length === frames.length}
                onClick={() => setFrameChecks({ clip: animation.id, ids: frames.map(item => item.id), anchor: frame.id })}>All</button>
              {checkedFrames.length > 0 && <IconButton icon={X} label="Clear frame selection" onClick={() => setFrameChecks(null)} />}
            </div>
            <div className="timeline-actions">
              <IconButton icon={Copy} label="Duplicate frame" title="Duplicate frame (Shift+D)" onClick={duplicateFrame}
                className={tutorialStep === 1 && !checks[0][1] ? 'tutorial-highlight' : ''} />
              <IconButton icon={Trash2} label="Delete frame" onClick={deleteFrame} disabled={frames.length < 2} />
            </div>
          </div>
          <FrameStrip key={animation.id} frames={frames} currentIndex={frameIndex} displayedId={displayFrame.id} selectedIds={checkedIds}
            renderFrame={item => <Bitmap project={project} frame={item} />}
            select={index => { selectFrame(index); setFrameDrawer(false); }} check={checkFrame}
            add={addFrame} reorder={reorderFrame} expanded={frameDrawer} />
        </section>
      </aside>

      <section className="workarea" aria-label="Sprite editor">
        <div className="workbar">
          <div className="history-buttons">
            <IconButton icon={Undo2} label="Undo (Ctrl+Z)" disabled={!history.current.past.length} onClick={undo} />
            <IconButton icon={Redo2} label="Redo (Ctrl+Shift+Z)" disabled={!history.current.future.length} onClick={redo} />
          </div>
          <div className="bar-divider" />
          <div className="active-tool"><ToolIcon size={15} /><span>{toolName}</span><kbd>{toolKey}</kbd></div>
          <div className="workbar-actions">
            {SIZED_TOOLS.includes(tool) && <label className="brush-size" title="Brush size ([ and ])">
              <span>Brush</span><select aria-label="Brush size" value={brushSize} onChange={event => setBrushSize(Number(event.target.value))}>
                {Array.from({ length: MAX_BRUSH_SIZE }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1} px</option>)}
              </select>
            </label>}
            {selectionMode ? <>
              <button className={'toggle-button ' + (selectVisible ? 'active' : '')}
                title="Select across visible layers" aria-label="Select across visible layers" aria-pressed={selectVisible}
                onClick={() => { setSelectVisible(!selectVisible); markSelection(null); }}><Layers size={15} /> <span>Visible layers</span></button>
              <button className="toggle-button" title="Select the whole sprite (Ctrl+A)" aria-label="Select sprite"
                onClick={selectSprite}><Scan size={15} /> <span>Select sprite</span></button>
              <IconButton icon={Copy} label="Copy selection (Ctrl+C)" disabled={!rectangle || playback} onClick={() => copySelection()} />
              <IconButton icon={Scissors} label="Cut selection (Ctrl+X)" disabled={!rectangle || playback} onClick={() => copySelection(true)} />
              <IconButton icon={Clipboard} label="Paste selection (Ctrl+V)" disabled={!clipboard || playback} onClick={pasteSelection} />
              <IconButton icon={X} label="Clear selection (Esc)" disabled={!rectangle} onClick={() => markSelection(null)} />
            </> : <>
              <button className={'toggle-button ' + (grid ? 'active' : '')} title="Toggle pixel grid" aria-label="Grid" aria-pressed={grid} onClick={() => setGrid(!grid)}><Grid2X2 size={15} /> <span>Grid</span></button>
              <label className={'symmetry-control ' + (symmetry !== 'off' ? 'active' : '')} title="Choose which axes mirror drawing">
                <FlipHorizontal2 size={16} aria-hidden="true" /><span>Symmetry</span>
                <select aria-label="Symmetry" value={symmetry} onChange={event => setSymmetry(event.target.value)}>
                  {SYMMETRY_MODES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <button className={'toggle-button ' + (onion ? 'active' : '')} title="Onion skin · Previous in orange, next in blue" aria-label="Onion skin" aria-pressed={onion} onClick={() => setOnion(!onion)}><Layers size={15} /> <span>Onion skin</span></button>
            </>}
          </div>
        </div>
        <div ref={workbench} className={'workbench tool-' + (selectionMode ? 'select' : tool)} onPointerDown={pointerDown}
          onPointerMove={pointerMove} onPointerUp={pointerEnd} onPointerCancel={cancelStroke}
          onLostPointerCapture={cancelStroke} onPointerLeave={() => setPosition(null)}
          onContextMenu={event => event.preventDefault()}>
          <div className="workbench-hint"><ScanLine size={14} /> <span>{rotationPreview ? 'ROTATE ' + rotationPreview + '°'
            : selectionMode ? (rectangle ? 'DRAG INSIDE TO MOVE' : tool === 'wand' ? 'CLICK A COLOR REGION'
              : tool === 'lasso' ? 'TRACE AROUND PIXELS' : 'DRAG TO SELECT') : 'CANVAS'}</span></div>
          {onion && !playback && <div className="onion-key"><span>Previous</span><span>Next</span></div>}
          <div className="board-position" style={{ transform: 'translate(' + pan[0] + 'px, ' + pan[1] + 'px)' }}>
            <div className={'artboard checker ' + (selectionMode && !playback && position && selectionContains(...position) ? 'movable-selection ' : '') +
              ((tutorialStep === 0 && !checks[0][1]) ||
              (tutorialStep === 1 && checks[0][1] && !checks[1][1]) ? 'tutorial-board' : '')} style={{
              width: project.w * pixelSize, height: project.h * pixelSize,
              '--pixel': pixelSize + 'px', '--tile': pixelSize * 2 + 'px',
            }}>
              <canvas className="drawing-canvas bitmap" ref={board} width={project.w} height={project.h} aria-label="Sprite drawing canvas" />
              {grid && pixelSize >= 5 && <div className="pixel-grid" />}
              {mirrorX && <div className="axis axis-x" />}
              {mirrorY && <div className="axis axis-y" />}
              {selectionMode && !playback && !rotationPreview && (selectionArea?.mask || lassoPath) && <SelectionOverlay
                mask={selectionArea?.mask} path={lassoPath} width={project.w} height={project.h} pixelSize={pixelSize} />}
              {selectionMode && rectangle && !selectionArea?.mask && !playback && !rotationPreview && <div className="sprite-selection" style={{
                left: rectangle.left * pixelSize, top: rectangle.top * pixelSize,
                width: (rectangle.right - rectangle.left + 1) * pixelSize,
                height: (rectangle.bottom - rectangle.top + 1) * pixelSize,
              }} />}
              {position && tool !== 'hand' && !selectionMode && <div className="pixel-cursor" style={{
                left: Math.max(0, brushLeft) * pixelSize, top: Math.max(0, brushTop) * pixelSize,
                width: (Math.min(project.w, brushLeft + cursorSize) - Math.max(0, brushLeft)) * pixelSize,
                height: (Math.min(project.h, brushTop + cursorSize) - Math.max(0, brushTop)) * pixelSize,
              }} />}
            </div>
          </div>
          <div className="workbench-footer" onPointerDown={event => event.stopPropagation()} onPointerMove={event => event.stopPropagation()}>
            <div className="dimensions"><Frame size={14} /> {project.w} × {project.h} px</div>
            <div className="zoom-controls">
              <IconButton icon={Minus} label="Zoom out" onClick={() => adjustZoom(-25)} disabled={zoom === 25} />
              <span>{zoom}%</span>
              <IconButton icon={Plus} label="Zoom in" onClick={() => adjustZoom(25)} disabled={zoom === 300} />
              <i />
              <IconButton icon={Maximize} label="Fit canvas (0)" onClick={fit} />
            </div>
          </div>
        </div>
        {practicing && <TutorialCoach step={tutorial.step} checks={checks}
          advance={() => setTutorial(progress => ({ ...progress, step: progress.step + 1 }))}
          previous={() => setTutorial(progress => ({ ...progress, step: progress.step - 1 }))}
          exit={() => setDialog('tutorial-exit')} restore={restoreOriginalProject} saveCopy={saveEditableCopy} />}
      </section>

      <aside className="inspector" aria-label="Sprite panels">
        <div className="inspector-content">
          <section className="inspector-panel preview-panel">
            <div className="panel-heading"><h2><Eye size={16} /> Preview</h2><span className="panel-meta"><i /> LIVE</span></div>
            <div className="preview checker">
              <Bitmap project={previewProject} frame={previewFrame} environment />
            </div>
          </section>

          <div className="inspector-settings">
            <button className="secondary-button" onClick={() => setDialog('character-settings')}><Shirt size={15} /> Character</button>
            <button className="secondary-button" onClick={() => setDialog('environment-settings')}><Mountain size={15} /> Environment</button>
          </div>

          <section className="inspector-panel layers-panel">
            <div className="panel-heading"><h2><Layers size={16} /> Layers</h2><IconButton icon={Plus} label="Add layer" onClick={addLayer} /></div>
            <div className="layer-actions">
              <button type="button" className="icon-button layer-command" aria-label="Duplicate layer" title="Duplicate layer"
                onClick={duplicateLayer}><Copy size={14} /><span>Duplicate</span></button>
              <button type="button" className="icon-button layer-command" aria-label="Merge layer down" disabled={!layer.visible || !below?.visible}
                title={below && (!layer.visible || !below.visible) ? 'Show both layers before merging' : 'Merge layer down'}
                onClick={() => setDialog('merge-layer')}><Merge size={14} /><span>Merge</span></button>
              <IconButton icon={ArrowUp} label="Move layer up" onClick={() => moveLayer(-1)} disabled={layer === project.layers[0]} />
              <IconButton icon={ArrowDown} label="Move layer down" onClick={() => moveLayer(1)} disabled={layer === project.layers.at(-1)} />
              <IconButton icon={Trash2} label="Delete layer" onClick={deleteLayer} disabled={project.layers.length < 2} />
            </div>
            <OpacitySlider key={layer.id} label="Layer opacity" name="Layer opacity" value={draftOpacity ?? layer.opacity ?? 1}
              preview={value => setOpacityPreview(value === null ? null : { id: layer.id, value })}
              save={value => {
                setOpacityPreview(null);
                if (value !== (layer.opacity ?? 1)) changeLayer(layer, { opacity: value });
              }} />
            <div className="layer-list">
              {project.layers.map(item => <div key={item.id} className={'layer-row ' + (item.id === layer.id ? 'selected' : '')}>
                <IconButton icon={item.visible ? Eye : EyeOff} label={(item.visible ? 'Hide ' : 'Show ') + item.name}
                  onClick={() => changeLayer(item, { visible: !item.visible })} />
                {renamingLayer === item.id
                  ? <Rename label="Layer name" value={item.name} maxLength={40} save={name => changeLayer(item, { name })} close={() => setRenamingLayer(null)} />
                  : <button className="layer-name" title="Double-click to rename layer" onClick={() => setLayerId(item.id)} onDoubleClick={() => setRenamingLayer(item.id)}>
                    <span className="layer-thumbnail checker"><Bitmap project={project} frame={frame} layer={item} /></span>
                    <span>{item.name}</span>
                  </button>}
                {item.id === layer.id && <span className="layer-indicator" />}
              </div>)}
            </div>
          </section>
        </div>
        <AnimationBar project={project} selected={animation} select={selectAnimation}
          motion={() => { setPlayIndex(null); setFrameDrawer(false); setDialog('motion'); }}
          highlightMotion={tutorialStep === 1 && !checks[0][1]}
          create={() => { setFrameDrawer(false); setDialog('animation-new'); }}
          rename={() => { setFrameDrawer(false); setDialog('animation-rename'); }}
          remove={() => { setFrameDrawer(false); setDialog('animation-delete'); }}
          speedControl={
            <label className="fps-control" title={hasCustomTiming ? 'Using individual frame durations. Choose an FPS to give all frames the same duration.' : 'Animation speed'}>
              <select aria-label="Frames per second" value={hasCustomTiming ? 'custom' : fps} onChange={event => setAnimationFps(Number(event.target.value))}>
                {hasCustomTiming && <option value="custom" disabled>Custom</option>}
                {Array.from({ length: 30 }, (_, n) => <option key={n + 1} value={n + 1}>{n + 1} FPS</option>)}
              </select><ChevronDown size={12} />
            </label>
          }
          playbackControls={<>
            <IconButton icon={SkipBack} label="Previous frame" onClick={() => selectFrame((playIndex ?? frameIndex) - 1)} />
            <button type="button" className={'secondary-button preview-playback' +
              (tutorialStep === 2 && !checks[0][1] ? ' tutorial-highlight' : '')} onClick={togglePlayback}>
              {playback ? <Pause size={14} /> : <Play size={14} />}
              {playback ? 'Pause preview' : 'Play preview'}
            </button>
            <IconButton icon={SkipForward} label="Next frame" onClick={() => selectFrame((playIndex ?? frameIndex) + 1)} />
          </>} />
      </aside>

      <aside className="palette-dock" aria-label="Color palettes">
        <section className="palette-panel" aria-label="Palette">
          <div className="panel-heading">
            <div className="palette-pick">
              <h2><PaintBucket size={15} /> Palette</h2>
              <select aria-label="Choose palette" value={palette.id} onChange={event => {
                if (!updatePaletteLibrary({ ...paletteLibrary, activeId: event.target.value }))
                  setToast('The browser could not save the palette choice.');
              }}>
                {[DEFAULT_PALETTE, ...paletteLibrary.palettes].map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
              <IconButton icon={FolderPlus} label="Create palette" onClick={() => setDialog('palette-new')} />
              <IconButton icon={Pencil} label="Edit palette" disabled={palette.id === DEFAULT_PALETTE.id}
                onClick={() => setDialog('palette-edit')} />
            </div>
            <div className="brush-colors" role="group" aria-label="Palette color target">
              {[['primary', 'Primary', 'Left click', color], ['secondary', 'Secondary', 'Right click', secondaryColor]].map(([target, label, mouseButton, value]) =>
                <div className="brush-color-row" key={target}>
                  <button className="color-info" aria-label={label + ' brush color'} aria-pressed={colorTarget === target}
                    title={mouseButton + ' · ' + (value?.toUpperCase() || 'Transparent')} onClick={() => setColorTarget(target)}>
                    <span className={'color-chip ' + (!value ? 'checker' : '')} style={{ backgroundColor: value }} />
                    <span>{label}</span>
                  </button>
                  {target === 'secondary' && <IconButton icon={Eraser} label="Reset secondary color to transparent"
                    disabled={!secondaryColor} onClick={() => setSecondaryColor(null)} />}
                </div>)}
              <IconButton icon={Plus} label="Add a custom color" onClick={() => setDialog('color')} />
            </div>
          </div>
          <div className="swatches" style={{ '--palette-columns': Math.max(1, Math.ceil(palette.colors.length / 2)) }}>
            {palette.colors.map((value, index) => <button key={value + index} className={'swatch ' + (paletteColor === value ? 'selected' : '')}
              style={{ '--swatch': value }} aria-label={'Select ' + value} aria-pressed={paletteColor === value} title={value}
              onClick={() => choosePaletteColor(value, false)}
              onContextMenu={event => {
                event.preventDefault();
                setSecondaryColor(colorWithOpacity(value, secondaryColor ? brushOpacity(secondaryColor) : 100));
              }} />)}
            {!palette.colors.length && <p className="artwork-empty">Add colors to this palette.</p>}
          </div>
        </section>
        <ArtworkPalette project={project} frame={frame} color={paletteColor} choose={choosePaletteColor}
          chooseSecondary={setSecondaryColor} replace={() => setDialog('replace-color')}
          opacity={<OpacitySlider label="Frame opacity" name="Frame opacity"
            scope={checkedFrames.length ? checkedFrames.length + ' selected' : 'Current frame'}
            mixed={mixedFrameOpacity && frameOpacityPreview === null} value={frameOpacityPreview ?? baseFrameOpacity}
            preview={setFrameOpacityPreview} save={applyFrameOpacity} />} />
      </aside>
    </main>

    <footer className="statusbar">
      <span><span className="ready-dot" /> Ready to draw</span>
      <span className="status-separator" />
      <span className="coordinates">{position ? 'X: ' + position[0] + '  Y: ' + position[1] : 'X: —  Y: —'}</span>
      <span className="status-end"><kbd>?</kbd> <button onClick={() => setDialog('help')}>Shortcuts</button></span>
    </footer>

    {menu && <div className="menu-scrim" onClick={() => setMenu(false)} />}
    {toast && <div role="status" className="toast">{toast}</div>}

    {dialog === 'feedback' && <Modal title="Send feedback" close={closeDialog}>
      <FeedbackForm close={closeDialog} />
    </Modal>}

    {dialog === 'canvas' && <Modal title="Canvas settings" close={closeDialog}>
      <CanvasSettings width={project.w} height={project.h} selectionCount={checkedFrames.length} apply={transformArtwork} close={closeDialog} />
    </Modal>}

    {dialog === 'brush-opacity' && <Modal title="Brush opacity" close={closeDialog}>
      <BrushOpacity color={paletteColor} target={colorTarget} setTarget={setColorTarget} setOpacity={setActiveOpacity} close={closeDialog} />
    </Modal>}

    {dialog === 'replace-color' && <Modal title="Replace artwork color" close={closeDialog}>
      <ColorReplacement project={project} animation={animation} frame={frame} layer={layer} currentColor={paletteColor}
        apply={next => { commit(next); closeDialog(); setToast('Artwork colors replaced.'); }} />
    </Modal>}
    {dialog === 'merge-layer' && below && <Modal title="Merge layers" close={closeDialog}>
      <p>Merge <strong>{layer.name}</strong> into <strong>{below.name}</strong> across all animations. You can undo this change.</p>
      {[layer.id, below.id].includes(project.character?.layerId) &&
        <p>The merged character will be editable as pixels. Undo restores linked color and gear controls.</p>}
      <div className="dialog-actions">
        <button className="secondary-button" onClick={closeDialog}>Cancel</button>
        <button className="primary-button" onClick={mergeLayer}>Merge layers</button>
      </div>
    </Modal>}
    {dialog === 'sheet-import' && <Modal title="Import sprite sheet" close={closeDialog}>
      <SheetImport openProject={replaceProject} />
    </Modal>}

    {dialog === 'library' && <Modal title="Project library" close={closeDialog} className="library-dialog">
      <ProjectLibrary current={project} openProject={next => replaceProject(next, true)} />
    </Modal>}

    {dialog === 'motion' && <MotionDialog project={project} frame={frame} layer={layer} fps={fps} close={closeDialog}
      insert={frames => { insertFrames(frames, frame); closeDialog(); setToast('Motion frames added.'); }}
      exportLoop={(frames, preset) => downloadPixels(frames, exportName() + '-' + preset + '.png', frames.length)}
      saveAnimation={saveMotionAnimation} openAnimation={id => { selectAnimation(id); closeDialog(); }} />}

    {dialog === 'character-settings' && <Modal title="Character settings" close={closeDialog} className="project-settings-dialog">
      <CharacterSettings Bitmap={Bitmap} project={project} animation={animation} layer={layer}
        commit={next => { commit(next); closeDialog(); }} />
    </Modal>}

    {dialog === 'environment-settings' && <Modal title="Environment" close={closeDialog} className="project-settings-dialog environment-dialog">
      <EnvironmentSettings Bitmap={Bitmap} project={project} animation={animation} download={downloadBackground}
        downloadTileset={downloadTileset} downloadTile={downloadTile}
        commit={next => { commit(next); closeDialog(); }} />
    </Modal>}

    {dialog === 'animation-new' && <AnimationNameDialog title="New animation" initialValue="" existing={project.animations} close={closeDialog}
      save={name => { addAnimation(name, [makeFrame(project.w, project.h, project.layers)], true); closeDialog(); }} />}

    {dialog === 'animation-rename' && <AnimationNameDialog title="Rename animation" initialValue={animation.name}
      existing={project.animations.filter(item => item.id !== animation.id)} close={closeDialog}
      save={name => { if (name !== animation.name) commit(changeAnimation(project, animation.id, { name })); closeDialog(); }} />}

    {dialog === 'animation-delete' && <Modal title="Delete animation?" close={closeDialog}>
      <p>Delete <strong>{animation.name}</strong> and its {frames.length === 1 ? 'frame' : frames.length + ' frames'}?</p>
      <div className="dialog-actions">
        <button className="secondary-button" onClick={closeDialog}>Cancel</button>
        <button className="danger-button" onClick={deleteAnimation}>Delete animation</button>
      </div>
    </Modal>}

    {dialog === 'help' && <Modal title="Quick guide" close={closeDialog}>
      <div className="tutorial-intro">
        <GraduationCap size={22} />
        <div>
          <h3>Your first sprite</h3>
          <p>Draw, animate, and export a sprite on a practice canvas. Return to your project anytime.</p>
          <button className="primary-button" onClick={startTutorial}>{practicing ? 'Resume tutorial' : 'Start interactive tutorial'}</button>
        </div>
      </div>
      <div className="guide-features">
        <div><SquareDashed size={17} /><span><strong>Select &amp; move</strong> lets you box in pixels, then drag inside the box to move them.</span></div>
        <div><Eraser size={17} /><span><strong>Right-click</strong> erases by default. Right-click a palette swatch to set a secondary color.</span></div>
        <div><FlipHorizontal2 size={17} /><span><strong>Symmetry</strong> mirrors strokes left/right, top/bottom, or across both axes.</span></div>
        <div><Layers size={17} /><span><strong>Onion skin</strong> shows the previous frame in orange and the next in blue.</span></div>
        <div><Sparkles size={17} /><span><strong>Motion Maker</strong> turns a single drawing into a walk, run, jump, or other loop.</span></div>
      </div>
      <h3>Keyboard shortcuts</h3>
      <div className="shortcut-list">
        {TOOLS.map(([value, label, key]) => <div key={value}><span>{label}</span><kbd>{key}</kbd></div>)}
        <div><span>Play or pause</span><kbd>Space</kbd></div>
        <div><span>Previous or next frame</span><kbd>← / →</kbd></div>
        <div><span>Duplicate frame</span><kbd>Shift + D</kbd></div>
        <div><span>Select a range of frames</span><kbd>Shift + click</kbd></div>
        <div><span>Select sprite</span><kbd>Ctrl / ⌘ + A</kbd></div>
        <div><span>Nudge selection</span><kbd>Arrow keys</kbd></div>
        <div><span>Copy, cut, paste selection</span><kbd>Ctrl / ⌘ + C / X / V</kbd></div>
        <div><span>Fit canvas</span><kbd>0</kbd></div>
        <div><span>Smaller or larger brush</span><kbd>[ / ]</kbd></div>
        <div><span>Rotate checked or current frame in 90° steps</span><kbd>T + wheel</kbd></div>
      </div>
      <div className="dialog-actions">
        {!practicing && <button className="secondary-button" onClick={() => setDialog('new')}><Sparkles size={16} /> Browse templates</button>}
        <button className="secondary-button" onClick={closeDialog}>Back to drawing</button>
      </div>
    </Modal>}

    {dialog === 'tutorial-exit' && <Modal title="Exit tutorial?" close={closeDialog}>
      <p>Download an editable copy of your practice sprite if you want to keep working on it later.</p>
      <div className="dialog-actions tutorial-exit-actions">
        <button className="secondary-button" onClick={saveEditableCopy}><ArrowDownToLine size={15} /> Download editable copy</button>
        <button className="primary-button" onClick={restoreOriginalProject}>Return to original project</button>
      </div>
    </Modal>}

    {dialog === 'new' && <Modal title="New project" close={closeDialog}>
      <NewProject Bitmap={Bitmap} environment={project.environment} size={newSize} setSize={setNewSize}
        openProject={replaceProject} openGenerator={setDialog} />
    </Modal>}

    {dialog === 'color' && <Modal title="Add color" close={closeDialog}>
      <form onSubmit={event => {
        event.preventDefault();
        const value = new FormData(event.currentTarget).get('hex').toLowerCase();
        choosePaletteColor(value);
        if (palette.colors.includes(value)) { closeDialog(); return; }
        storePalette({
          id: palette.id === DEFAULT_PALETTE.id ? null : palette.id,
          name: palette.id === DEFAULT_PALETTE.id ? newPaletteName('My colors') : palette.name,
          colors: [...palette.colors, value],
        });
      }}>
        <label className="field-label color-field">Hex color <input name="hex" defaultValue={(paletteColor || '#000000').slice(0, 7)} pattern="#[0-9A-Fa-f]{6}" required /></label>
        <div className="dialog-actions"><button className="primary-button"><Plus size={16} /> Add to palette</button></div>
      </form>
    </Modal>}

    {(dialog === 'palette-new' || dialog === 'palette-edit') && <Modal title={dialog === 'palette-new' ? 'New palette' : 'Edit palette'} close={closeDialog}>
      <PaletteEditor initial={dialog === 'palette-new' ? { id: null, name: newPaletteName(), colors: [] } : palette}
        existing={[DEFAULT_PALETTE, ...paletteLibrary.palettes]} currentColor={(paletteColor || color).slice(0, 7)}
        save={storePalette} close={closeDialog}
        download={item => download(new Blob([exportPaletteText(item)], { type: 'text/plain;charset=utf-8' }), (fileSlug(item.name) || 'palette') + '.gpl')} />
    </Modal>}

    {(dialog === 'sprite-generator' || dialog === 'sprite-templates') && <Modal title="Sprite generator" close={closeDialog} className="generator-dialog">
      <SpriteGenerator Bitmap={Bitmap} openProject={replaceProject} initialMode={dialog === 'sprite-templates' ? 'templates' : 'builder'} />
    </Modal>}

    {dialog === 'export' && <Modal title="Export sprite" close={gifExporting ? () => {} : closeDialog}>
      <div className="export-options">
        {[
          ['sheet', Columns2, 'Sprite sheet', 'Frames from ' + animation.name + ' in one transparent PNG'],
          ['frame', Image, 'Current frame', 'One transparent PNG'],
          ['gif', Film, 'Animated GIF', 'Share the current animation'],
          ['project', FolderOpen, 'Editable project', 'Reopen with all animations, frames, and layers intact'],
        ].map(([type, Icon, label, description]) => <label key={type} className={'export-option ' + (exportType === type ? 'selected' : '')}>
          <input type="radio" name="export-type" checked={exportType === type} disabled={gifExporting} onChange={() => setExportType(type)} />
          <Icon size={19} /><span><strong>{label}</strong><small>{description}</small></span>
        </label>)}
      </div>
      {exportType === 'sheet' && <label className="field-label export-layout"><ArrowLeftRight size={16} /> Layout
        <select value={layout} onChange={event => {
          if (event.target.value === 'grid' && !validGrid) setGridColumns(String(Math.min(4, frames.length)));
          setLayout(event.target.value);
        }}>
          <option value="horizontal">Horizontal strip</option><option value="vertical">Vertical strip</option>
          <option value="grid">Grid</option>
        </select>
      </label>}
      {exportType === 'sheet' && layout === 'grid' && <label className="field-label export-layout studio-dialog-fields">Columns
        <input type="number" min="1" max={frames.length} value={gridColumns} onChange={event => setGridColumns(event.target.value)} />
        <span>{validGrid ? Math.ceil(frames.length / exportColumns) + ' rows' : 'Use 1 to ' + frames.length + ' columns'}</span>
      </label>}
      {exportType !== 'project' && hasEnvironment(project.environment) &&
        <label className="environment-visible export-environment">
          <input type="checkbox" checked={exportEnvironment} disabled={gifExporting} onChange={event => setExportEnvironment(event.target.checked)} />
          {exportType === 'gif' ? 'Include environment in GIF' : 'Include environment in PNG'}
        </label>}
      {exportType === 'gif' && <label className="environment-visible export-environment">
        <input type="checkbox" checked={gifLoop} disabled={gifExporting} onChange={event => setGifLoop(event.target.checked)} />
        Loop GIF
      </label>}
      <div className="dialog-actions">
        {exportType !== 'project' && <span className="export-dimensions">
          {exportSize.width} × {exportSize.height} px
        </span>}
        <button className="primary-button" disabled={gifExporting || (exportType === 'sheet' && layout === 'grid' && !validGrid)}
          onClick={exportProject}><ArrowDownToLine size={16} /> {gifExporting ? 'Creating GIF…' : 'Download'}</button>
      </div>
    </Modal>}
  </div>;
}

loadProject().then(initialProject => createRoot(document.getElementById('root')).render(<App initialProject={initialProject} />));
