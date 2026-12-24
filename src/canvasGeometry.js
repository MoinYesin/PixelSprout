export const MAX_CANVAS_SIZE = 128;

export function rotationAngle(value) {
  return Number.isFinite(value) ? value % 360 : 0;
}

export function transformPixels(pixels, width, height, operation) {
  const w = operation.w ?? width;
  const h = operation.h ?? height;
  const [anchorX = 0, anchorY = 0] = Array.isArray(operation.anchor) ? operation.anchor : [];
  const shiftX = Math.floor((w - width) * anchorX);
  const shiftY = Math.floor((h - height) * anchorY);
  const angle = rotationAngle(operation.rotate);
  if (angle) {
    const radians = angle * Math.PI / 180;
    const cos = Math.cos(radians), sin = Math.sin(radians);
    const cx = (width - 1) / 2, cy = (height - 1) / 2;
    return Array.from({ length: width * height }, (_, index) => {
      const x = index % width - cx, y = Math.floor(index / width) - cy;
      const srcX = Math.round(cx + x * cos + y * sin + 1e-9);
      const srcY = Math.round(cy - x * sin + y * cos + 1e-9);
      return srcX >= 0 && srcX < width && srcY >= 0 && srcY < height ? pixels[srcY * width + srcX] : null;
    });
  }
  return Array.from({ length: w * h }, (_, index) => {
    const x = index % w, y = Math.floor(index / w);
    const srcX = operation.flip === 'horizontal' ? width - 1 - x
      : operation.scale ? Math.floor(x * width / w) : x - shiftX;
    const srcY = operation.flip === 'vertical' ? height - 1 - y
      : operation.scale ? Math.floor(y * height / h) : y - shiftY;
    return srcX >= 0 && srcX < width && srcY >= 0 && srcY < height ? pixels[srcY * width + srcX] : null;
  });
}

export function ellipseOutline({ left, top, right, bottom }, thickness, paint) {
  const rx = (right - left + 1) / 2, ry = (bottom - top + 1) / 2;
  const cx = (left + right) / 2, cy = (top + bottom) / 2;
  const innerX = rx - thickness, innerY = ry - thickness;
  for (let y = top; y <= bottom; y++) {
    const dy = y - cy;
    for (let x = left; x <= right; x++) {
      const dx = x - cx;
      if ((dx / rx) ** 2 + (dy / ry) ** 2 > 1) continue;
      if (innerX > 0 && innerY > 0 && (dx / innerX) ** 2 + (dy / innerY) ** 2 < 1) continue;
      paint(x, y);
    }
  }
}
