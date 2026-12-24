import { useLayoutEffect, useRef } from 'react';

export function SelectionOverlay({ mask, path, width, height, pixelSize }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const ctx = ref.current.getContext('2d');
    ctx.clearRect(0, 0, width * pixelSize, height * pixelSize);
    ctx.strokeStyle = '#dddddd';
    ctx.fillStyle = '#ffffff1c';
    ctx.beginPath();
    if (path?.length) {
      const [first, ...rest] = path;
      ctx.moveTo((first[0] + .5) * pixelSize, (first[1] + .5) * pixelSize);
      for (const [x, y] of rest) ctx.lineTo((x + .5) * pixelSize, (y + .5) * pixelSize);
      if (rest.length > 1) ctx.closePath();
      ctx.setLineDash([4, 3]);
    } else if (mask) {
      ctx.setLineDash([]);
      for (const index of mask) {
        const x = index % width * pixelSize, y = Math.floor(index / width) * pixelSize;
        const right = x + pixelSize, bottom = y + pixelSize;
        ctx.fillRect(x, y, pixelSize, pixelSize);
        if (index % width === 0 || !mask.has(index - 1)) { ctx.moveTo(x + .5, y); ctx.lineTo(x + .5, bottom); }
        if (index % width === width - 1 || !mask.has(index + 1)) { ctx.moveTo(right - .5, y); ctx.lineTo(right - .5, bottom); }
        if (!mask.has(index - width)) { ctx.moveTo(x, y + .5); ctx.lineTo(right, y + .5); }
        if (!mask.has(index + width)) { ctx.moveTo(x, bottom - .5); ctx.lineTo(right, bottom - .5); }
      }
    }
    ctx.stroke();
  }, [mask, path, width, height, pixelSize]);
  return <canvas ref={ref} className="selection-overlay" width={width * pixelSize} height={height * pixelSize} aria-hidden="true" />;
}
