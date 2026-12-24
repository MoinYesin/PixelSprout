import React, { useLayoutEffect, useRef, useState } from 'react';
import { Image, Scissors } from 'lucide-react';
import { MAX_CANVAS_SIZE } from './canvasGeometry';
import { MAX_SHEET_FRAMES, sheetCells, sliceSheet } from './spriteSheet';

const INITIAL_GRID = { w: '16', h: '16', x: '0', y: '0', gapX: '0', gapY: '0', limit: '' };
const MORE_FIELDS = [['x', 'Left margin'], ['y', 'Top margin'], ['gapX', 'Horizontal gap'], ['gapY', 'Vertical gap'], ['limit', 'Frame count limit']];

export function SheetImport({ openProject }) {
  const [sheet, setSheet] = useState(null);
  const [grid, setGrid] = useState(INITIAL_GRID);
  const [skipBlank, setSkipBlank] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const request = useRef(0);
  const preview = useRef(null);
  const values = Object.fromEntries(Object.entries(grid).map(([key, value]) => [key, Number(value)]));
  const valid = Object.entries(values).every(([key, value]) => Number.isInteger(value) &&
    (key === 'w' || key === 'h' ? value >= 1 && value <= MAX_CANVAS_SIZE : value >= 0 && value <= (key === 'limit' ? MAX_SHEET_FRAMES : 4096)));
  const layout = sheet && valid ? sheetCells(sheet.canvas.width, sheet.canvas.height, values) : null;
  const ready = Boolean(layout?.cells.length && !loading);

  async function chooseFile(event) {
    const file = event.target.files[0];
    if (!file) return;
    const token = ++request.current;
    setLoading(true);
    setError('');
    try {
      const bitmap = await createImageBitmap(file);
      try {
        if (token !== request.current) return;
        if (bitmap.width > 4096 || bitmap.height > 4096) throw new Error('Choose a sprite sheet up to 4096 × 4096 pixels.');
        const canvas = document.createElement('canvas');
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        canvas.getContext('2d', { willReadFrequently: true }).drawImage(bitmap, 0, 0);
        setSheet({ canvas, name: file.name.replace(/\.[^.]+$/, '') });
        setGrid({ ...INITIAL_GRID, w: String(Math.min(bitmap.width, 16)), h: String(Math.min(bitmap.height, 16)) });
      } finally {
        bitmap.close();
      }
    } catch (problem) {
      if (token === request.current) {
        setSheet(null);
        setError(problem.name === 'InvalidStateError' ? 'This image could not be opened.' : problem.message);
      }
    } finally {
      if (token === request.current) setLoading(false);
    }
  }

  useLayoutEffect(() => {
    if (!sheet || !preview.current) return;
    const canvas = preview.current;
    const scale = Math.min(420 / sheet.canvas.width, 230 / sheet.canvas.height, 6);
    canvas.width = Math.max(1, Math.round(sheet.canvas.width * scale));
    canvas.height = Math.max(1, Math.round(sheet.canvas.height * scale));
    const context = canvas.getContext('2d');
    context.imageSmoothingEnabled = false;
    context.drawImage(sheet.canvas, 0, 0, canvas.width, canvas.height);
    const sx = canvas.width / sheet.canvas.width, sy = canvas.height / sheet.canvas.height;
    context.strokeStyle = '#b5ff86';
    for (const cell of layout?.cells || [])
      context.strokeRect(cell.x * sx + .5, cell.y * sy + .5, Math.max(1, values.w * sx - 1), Math.max(1, values.h * sy - 1));
  });

  function field(key, label, max, min = 0) {
    return <label key={key} className="field-label">{label}
      <input type="number" min={min} max={max} value={grid[key]} onChange={event => {
        setError('');
        setGrid({ ...grid, [key]: event.target.value });
      }} />
    </label>;
  }

  return <form className="sheet-import studio-dialog-fields" onSubmit={event => {
    event.preventDefault();
    if (!ready) return;
    const project = sliceSheet(sheet.canvas, sheet.name, values.w, values.h, layout.cells, skipBlank);
    if (project) openProject(project);
    else setError('All the selected cells are transparent. Uncheck “Skip transparent cells” to import them.');
  }}>
    <p>Turn an existing sheet into editable frames. Frames are read left to right, then top to bottom.</p>
    <label className="field-label"><Image size={15} /> Sprite sheet image
      <input type="file" accept="image/png,image/jpeg,image/webp" onChange={chooseFile} />
    </label>
    {loading && <p role="status">Reading image…</p>}
    {sheet && <>
      <div className="sheet-image-preview checker"><canvas ref={preview} aria-label="Sprite sheet slice preview" /></div>
      <div className="studio-field-grid">
        {field('w', 'Frame width', MAX_CANVAS_SIZE, 1)}
        {field('h', 'Frame height', MAX_CANVAS_SIZE, 1)}
      </div>
      <details>
        <summary>Margins, gaps and frame limit</summary>
        <div className="studio-field-grid">{MORE_FIELDS.map(([key, label]) => field(key, label, key === 'limit' ? MAX_SHEET_FRAMES : 4096))}</div>
      </details>
      <label className="environment-visible"><input type="checkbox" checked={skipBlank}
        onChange={event => { setSkipBlank(event.target.checked); setError(''); }} /> Skip transparent cells</label>
      <p role="status">{!valid ? 'Enter valid frame dimensions and spacing.' : !layout.count ? 'No complete frames fit these settings.'
        : layout.count > MAX_SHEET_FRAMES ? 'Limit this import to ' + MAX_SHEET_FRAMES + ' frames or fewer.'
          : layout.columns + ' columns × ' + layout.rows + ' rows · ' + layout.count + (skipBlank ? ' cells before skipping blanks' : ' frames')}</p>
    </>}
    {error && <p role="alert" className="studio-error">{error}</p>}
    <div className="dialog-actions"><button className="primary-button" disabled={!ready}><Scissors size={15} /> Import frames</button></div>
  </form>;
}
