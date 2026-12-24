import { useRef, useState } from 'react';
import { ArrowDownToLine, ArrowLeft, ArrowRight, Plus, Trash2, Upload } from 'lucide-react';
import { importPaletteFile } from './palettes';

export function PaletteEditor({ initial, existing, currentColor, save, download, close }) {
  const [name, setName] = useState(initial.name);
  const [colors, setColors] = useState(initial.colors);
  const [selected, setSelected] = useState(initial.colors.length ? 0 : -1);
  const [hex, setHex] = useState(initial.colors[0] || currentColor);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const dragged = useRef(null);
  const chosen = /^#[0-9a-f]{6}$/i.test(hex) ? hex.toLowerCase() : null;
  const nextName = name.trim();
  const duplicate = existing.some(item => item.id !== initial.id && item.name.toLowerCase() === nextName.toLowerCase());

  function reorder(from, to) {
    if (from < 0 || to < 0 || to >= colors.length || from === to) return;
    const next = colors.slice();
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setColors(next);
    setSelected(to);
    setHex(next[to]);
  }

  function remove() {
    const next = colors.filter((_, index) => index !== selected);
    const nextIndex = Math.min(selected, next.length - 1);
    setColors(next);
    setSelected(nextIndex);
    if (nextIndex >= 0) setHex(next[nextIndex]);
  }

  async function importFile(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setLoading(true);
    setError('');
    try {
      const palette = await importPaletteFile(file);
      setName(palette.name);
      setColors(palette.colors);
      setSelected(0);
      setHex(palette.colors[0]);
    } catch (problem) {
      setError(problem.name === 'InvalidStateError' ? 'Could not open this palette image.' : problem.message);
    } finally {
      setLoading(false);
    }
  }

  return <form className="palette-editor studio-dialog-fields" onSubmit={event => {
    event.preventDefault();
    if (nextName && !duplicate && !loading) save({ id: initial.id, name: nextName, colors });
  }}>
    <label className="field-label">Palette name <input maxLength={60} required value={name}
      onChange={event => setName(event.target.value)} /></label>
    {duplicate && <p role="status">That palette name is already used.</p>}
    <div className="palette-editor-swatches" role="group" aria-label="Colors in palette">
      {colors.map((color, index) => <button key={index} type="button" className={'swatch ' + (selected === index ? 'selected' : '')}
        style={{ '--swatch': color }} aria-pressed={selected === index} aria-label={'Color ' + (index + 1) + ' ' + color}
        title={color.toUpperCase()} draggable
        onDragStart={event => { dragged.current = index; event.dataTransfer.setData('text/plain', color); event.dataTransfer.effectAllowed = 'move'; }}
        onDragEnd={() => { dragged.current = null; }}
        onDragOver={event => { if (dragged.current !== null) event.preventDefault(); }}
        onDrop={event => {
          if (dragged.current === null) return;
          event.preventDefault();
          reorder(dragged.current, index);
          dragged.current = null;
        }}
        onClick={() => { setSelected(index); setHex(color); }} />)}
      {!colors.length && <p>Choose a color and add it, or import a palette file.</p>}
    </div>
    <div className="palette-editor-controls">
      <label className="field-label">Color <input type="color" aria-label="Pick color" value={chosen || '#000000'}
        onChange={event => setHex(event.target.value)} /></label>
      <label className="field-label">Hex <input value={hex} maxLength={7} placeholder="#000000" onChange={event => setHex(event.target.value)} /></label>
      <button className="secondary-button" type="button" disabled={!chosen} onClick={() => {
        setSelected(colors.length);
        setColors([...colors, chosen]);
      }}><Plus size={14} /> Add color</button>
      <button className="secondary-button" type="button" disabled={selected < 0 || !chosen || chosen === colors[selected]}
        onClick={() => setColors(items => items.map((color, index) => index === selected ? chosen : color))}>Update color</button>
    </div>
    <div className="palette-editor-controls">
      <button className="secondary-button" type="button" disabled={selected <= 0}
        aria-label="Move color earlier" onClick={() => reorder(selected, selected - 1)}><ArrowLeft size={14} /> Earlier</button>
      <button className="secondary-button" type="button" disabled={selected < 0 || selected >= colors.length - 1}
        aria-label="Move color later" onClick={() => reorder(selected, selected + 1)}><ArrowRight size={14} /> Later</button>
      <button className="secondary-button" type="button" disabled={selected < 0}
        onClick={remove}><Trash2 size={14} /> Remove color</button>
    </div>
    <div className="palette-editor-files">
      <label className="secondary-button palette-file"><Upload size={14} /> Import palette
        <input type="file" aria-label="Import palette file" accept=".gpl,.pal,.txt,image/png,image/jpeg,image/webp"
          disabled={loading} onChange={importFile} />
      </label>
      <button className="secondary-button" type="button" disabled={!colors.length || loading}
        onClick={() => download({ name: nextName || 'Palette', colors })}><ArrowDownToLine size={14} /> Export GPL</button>
    </div>
    {loading && <p role="status">Reading palette…</p>}
    {error && <p role="alert" className="studio-error">{error}</p>}
    <div className="dialog-actions">
      <button type="button" className="secondary-button" onClick={close}>Cancel</button>
      <button type="submit" className="primary-button" disabled={!nextName || duplicate || loading}>Save palette</button>
    </div>
  </form>;
}
