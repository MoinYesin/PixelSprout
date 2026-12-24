import React, { useState } from 'react';
import { FlipHorizontal2, FlipVertical2, RotateCcw, RotateCw } from 'lucide-react';
import { MAX_CANVAS_SIZE } from './canvasGeometry';

export function CanvasSettings({ width, height, selectionCount, apply, close }) {
  const [w, setWidth] = useState(String(width));
  const [h, setHeight] = useState(String(height));
  const [resizeMode, setResizeMode] = useState('dimensions');
  const [border, setBorder] = useState('1');
  const [scope, setScope] = useState('frame');
  const maxBorder = Math.floor((MAX_CANVAS_SIZE - Math.max(width, height)) / 2);
  const nextWidth = resizeMode === 'padding' ? width + 2 * Number(border) : Number(w);
  const nextHeight = resizeMode === 'padding' ? height + 2 * Number(border) : Number(h);
  const valid = Number.isInteger(nextWidth) && Number.isInteger(nextHeight) &&
    nextWidth >= width && nextHeight >= height && nextWidth <= MAX_CANVAS_SIZE && nextHeight <= MAX_CANVAS_SIZE;
  const changed = nextWidth !== width || nextHeight !== height;
  const extraX = nextWidth - width;
  const extraY = nextHeight - height;

  return <div className="canvas-settings studio-dialog-fields">
    <form onSubmit={event => {
      event.preventDefault();
      if (valid && changed) apply({ w: nextWidth, h: nextHeight }, 'project');
    }}>
      <h3>Resize canvas</h3>
      <p>Expand every frame with transparent space. Your artwork stays centered at its original size.</p>
      <div className="segments" role="group" aria-label="Resize method">
        <button type="button" aria-pressed={resizeMode === 'dimensions'} onClick={() => setResizeMode('dimensions')}>Set dimensions</button>
        <button type="button" aria-pressed={resizeMode === 'padding'} disabled={!maxBorder} onClick={() => setResizeMode('padding')}>Equal padding</button>
      </div>
      {resizeMode === 'dimensions' ? <div className="studio-field-grid">
        <label className="field-label">Width <input type="number" min={width} max={MAX_CANVAS_SIZE} required value={w} onChange={event => setWidth(event.target.value)} /></label>
        <label className="field-label">Height <input type="number" min={height} max={MAX_CANVAS_SIZE} required value={h} onChange={event => setHeight(event.target.value)} /></label>
      </div> : <label className="field-label">Pixels per side
        <input type="number" min="1" max={maxBorder} required value={border} onChange={event => setBorder(event.target.value)} />
      </label>}
      <p role="status">{!valid ? 'Keep at least ' + width + ' × ' + height + ' px, up to ' + MAX_CANVAS_SIZE + ' px per side.'
        : changed ? nextWidth + ' × ' + nextHeight + ' px. Adds ' + Math.floor(extraX / 2) + ' left, ' + Math.ceil(extraX / 2) +
          ' right, ' + Math.floor(extraY / 2) + ' top, and ' + Math.ceil(extraY / 2) + ' bottom.'
          : 'Current size is ' + width + ' × ' + height + ' px.'}</p>
      <button className="primary-button" disabled={!valid || !changed}>Expand canvas</button>
    </form>
    <section>
      <h3>Flip or rotate artwork</h3>
      <label className="field-label">Apply to <select value={scope} onChange={event => setScope(event.target.value)}>
        <option value="frame">Current frame</option>
        {selectionCount > 0 && <option value="selected">Checked frames ({selectionCount})</option>}
        <option value="animation">All frames in this animation</option>
        <option value="project">All frames in the project</option>
      </select></label>
      <div className="canvas-flips">
        <button className="secondary-button" onClick={() => apply({ flip: 'horizontal' }, scope)}><FlipHorizontal2 size={16} /> Flip left ↔ right</button>
        <button className="secondary-button" onClick={() => apply({ flip: 'vertical' }, scope)}><FlipVertical2 size={16} /> Flip top ↕ bottom</button>
      </div>
      <div className="canvas-flips">
        <button className="secondary-button" onClick={() => apply({ rotate: -90 }, scope)}><RotateCcw size={16} /> Rotate 90° left</button>
        <button className="secondary-button" onClick={() => apply({ rotate: 90 }, scope)}><RotateCw size={16} /> Rotate 90° right</button>
      </div>
      <p>Hold <kbd>T</kbd> and scroll over the canvas to rotate checked frames in 90° steps. With no frames checked, the current frame rotates.</p>
      <p>Rotation keeps the canvas size. Expand it first if the artwork needs more room.</p>
    </section>
    <div className="dialog-actions"><button className="secondary-button" onClick={close}>Done</button></div>
  </div>;
}
