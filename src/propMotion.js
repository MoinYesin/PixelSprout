const motion = (effect, name, description, fps, poses) => ({
  id: 'prop-' + effect, name, description, fps, poses, propEffect: effect, group: 'props',
  directional: ['sway', 'shimmer', 'ripple'].includes(effect),
});

export const PROP_MOTIONS = [
  motion('sway', 'Breeze sway', 'Bend leaves and branches while the base stays put', 6, [0, .7, 1, .55, 0, -.7, -1, -.55]),
  motion('flicker', 'Warm flicker', 'Gently flicker lanterns, candles, or embers', 8, [0, .8, .25, -.55, .45, -.35, .15, .65]),
  motion('shimmer', 'Shimmer', 'Sweep a soft highlight across crystals or glass', 7, [0, 1, 2, 3, 4, 5, 6, 7]),
  motion('float', 'Gentle float', 'Lift and settle a floating prop', 6, [0, .4, .78, 1, 1, .78, .4, 0]),
  motion('ripple', 'Soft ripple', 'Move small waves through water or hanging cloth', 7, [0, 1, 2, 3, 4, 5, 6, 7]),
];

const clamp = (value, minimum, maximum) => Math.max(minimum, Math.min(maximum, value));
const round = value => Math.sign(value) * Math.round(Math.abs(value));

function shade(color, power, tint, threshold) {
  if (!color || !power) return color;
  const rgb = [1, 3, 5].map(offset => parseInt(color.slice(offset, offset + 2), 16));
  const brightness = (.2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2]) / 255;
  const weight = clamp((brightness - threshold) / (1 - threshold), 0, 1);
  const factor = Math.abs(power) * (.14 + weight * .86);
  return '#' + rgb.map((value, index) => {
    const target = power > 0 ? tint[index] : 0;
    return clamp(Math.round(value + (target - value) * factor), 0, 255).toString(16).padStart(2, '0');
  }).join('') + color.slice(7);
}

function driftRows(source, width, height, bounds, effect, pose, amount, direction) {
  const output = Array(width * height).fill(null);
  const strength = Math.max(1, Math.round(bounds.height / 14)) * amount;
  for (let y = bounds.top; y <= bounds.bottom; y++) {
    const start = y * width;
    const row = source.slice(start, start + width);
    const left = row.findIndex(Boolean);
    if (left < 0) continue;
    const right = row.findLastIndex(Boolean);
    const heightRatio = (bounds.bottom - y) / Math.max(1, bounds.height - 1);
    const wave = Math.sin((pose / 8 + heightRatio * .7) * 2 * Math.PI);
    const drift = round((effect === 'sway' ? pose * heightRatio : wave * heightRatio) * strength * direction);
    const seamless = effect === 'ripple' && left === 0 && right === width - 1 && row.every(Boolean);
    const shift = seamless ? drift : clamp(drift, -left, width - 1 - right);
    for (let x = left; x <= right; x++) {
      if (!row[x]) continue;
      const column = seamless ? ((x + shift) % width + width) % width : x + shift;
      const shine = effect === 'ripple' ? Math.max(0, Math.sin((x / Math.max(1, width) + pose / 8) * Math.PI * 2 + y)) : 0;
      output[start + column] = shade(row[x], shine * .13 * heightRatio * amount, [181, 245, 255], .24);
    }
  }
  return output;
}

export function propPose(source, width, height, bounds, effect, pose, amount, direction) {
  if (effect === 'sway' || effect === 'ripple') return driftRows(source, width, height, bounds, effect, pose, amount, direction);
  if (effect === 'flicker') return source.map(color => shade(color, pose * .27 * amount, [255, 244, 194], .36));
  if (effect === 'shimmer') {
    const beam = (pose / 7) * 1.65 - .25;
    return source.map((color, index) => {
      if (!color) return null;
      const x = (index % width - bounds.left) / Math.max(1, bounds.width - 1);
      const y = (Math.floor(index / width) - bounds.top) / Math.max(1, bounds.height - 1);
      const across = direction > 0 ? x : 1 - x;
      const band = Math.max(0, 1 - Math.abs(across + y * .32 - beam) / .27);
      return shade(color, band * .30 * amount, [220, 249, 255], .22);
    });
  }

  const room = bounds.top || height - 1 - bounds.bottom;
  const offset = Math.min(room, Math.round(pose * Math.max(1, bounds.height / 14) * amount)) * (bounds.top ? -1 : 1);
  const output = Array(width * height).fill(null);
  source.forEach((color, index) => { if (color) output[index + offset * width] = color; });
  return output;
}
