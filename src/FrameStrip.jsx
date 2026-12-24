import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { GripVertical, Plus } from 'lucide-react';

export function FrameStrip({ frames, currentIndex, displayedId, selectedIds, renderFrame, select, check, add, reorder, expanded }) {
  const strip = useRef(null);
  const drag = useRef(null);
  const scrollFrame = useRef(0);
  const [drop, setDrop] = useState(null);
  const currentId = frames[currentIndex].id;

  useLayoutEffect(() => {
    const element = strip.current;
    const card = element.children[currentIndex];
    if (card.offsetTop < element.scrollTop || card.offsetTop + card.offsetHeight > element.scrollTop + element.clientHeight)
      element.scrollTop = card.offsetTop - 5;
  }, [currentIndex, currentId, expanded]);

  useEffect(() => () => cancelAnimationFrame(scrollFrame.current), []);

  function track() {
    const movement = drag.current;
    if (!movement?.started) return;
    const element = strip.current;
    const neighbors = Array.from(element.children).slice(0, frames.length).filter((_, index) => index !== movement.from);
    const insertion = neighbors.findIndex(card => {
      const { top, height } = card.getBoundingClientRect();
      return movement.y < top + height / 2;
    });
    movement.to = insertion < 0 ? neighbors.length : insertion;
    const marker = neighbors[movement.to]?.dataset.frameId || 'end';
    setDrop(previous => previous?.marker === marker ? previous : { marker, id: frames[movement.from].id });
  }

  function autoScroll() {
    scrollFrame.current = 0;
    if (!drag.current?.started) return;
    const element = strip.current;
    const { top, bottom } = element.getBoundingClientRect();
    const y = drag.current.y;
    const delta = y < top + 26 ? -7 : y > bottom - 26 ? 7 : 0;
    if (delta) {
      element.scrollTop += delta;
      track();
    }
    scrollFrame.current = requestAnimationFrame(autoScroll);
  }

  function start(event, from) {
    if (event.button !== 0 || drag.current) return;
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { pointer: event.pointerId, from, to: from, y: event.clientY, origin: event.clientY };
  }

  function move(event) {
    const movement = drag.current;
    if (!movement || movement.pointer !== event.pointerId) return;
    movement.y = event.clientY;
    if (!movement.started && Math.abs(movement.y - movement.origin) < 5) return;
    movement.started = true;
    track();
    if (!scrollFrame.current) scrollFrame.current = requestAnimationFrame(autoScroll);
  }

  function end(event, cancelled = false) {
    const movement = drag.current;
    if (!movement || movement.pointer !== event.pointerId) return;
    if (movement.started && !cancelled) {
      const { left, right } = strip.current.getBoundingClientRect();
      if (event.clientX >= left - 12 && event.clientX <= right + 12) reorder(movement.from, movement.to);
    }
    drag.current = null;
    cancelAnimationFrame(scrollFrame.current);
    scrollFrame.current = 0;
    setDrop(null);
  }

  return <div className="frames" ref={strip}>
    {frames.map((item, index) => <div key={item.id} data-frame-id={item.id}
      className={'frame-entry' + (selectedIds.has(item.id) ? ' checked' : '') +
        (drop?.marker === item.id ? ' drop-before' : '') + (drop?.id === item.id ? ' dragging' : '')}>
      <button aria-label={'Frame ' + (index + 1)} aria-current={item.id === displayedId ? 'true' : undefined}
        className={'frame-card ' + (item.id === displayedId ? 'selected' : '')} onClick={event => {
          if (event.shiftKey || event.ctrlKey || event.metaKey) check(index, event.shiftKey);
          else select(index);
        }}>
        <span className="frame-image checker">{renderFrame(item)}</span>
        <span className="frame-number">{String(index + 1).padStart(2, '0')}</span>
      </button>
      <input className="frame-checkbox" type="checkbox" aria-label={'Select frame ' + (index + 1)}
        title="Select frame for editing together" checked={selectedIds.has(item.id)}
        onChange={event => check(index, event.nativeEvent.shiftKey)} />
      {(item.opacity ?? 1) < 1 && <span className="frame-opacity-badge" title="Frame opacity">
        {Math.round(item.opacity * 100)}%
      </span>}
      {frames.length > 1 && <button type="button" className="frame-grip"
        aria-label={'Reorder frame ' + (index + 1)} title="Drag to reorder or use the up and down arrow keys"
        onPointerDown={event => start(event, index)} onPointerMove={move}
        onPointerUp={end} onPointerCancel={event => end(event, true)} onLostPointerCapture={event => end(event, true)}
        onKeyDown={event => {
          if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;
          event.preventDefault();
          event.stopPropagation();
          reorder(index, index + (event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1 : 1));
        }}><GripVertical size={15} /></button>}
    </div>)}
    <button className={'add-frame' + (drop?.marker === 'end' ? ' drop-before' : '')} onClick={add}>
      <Plus size={19} /> <span>Add frame</span>
    </button>
  </div>;
}
