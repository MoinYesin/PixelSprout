import { empty, linePoints } from './studio';

// The four values in each pose are horizontal lean, lift, extension, and trail frame.
export const COMBAT_MOTIONS = [
  {
    id: 'kick', name: 'Kick', description: 'Plant, chamber, and sweep through the kick', combat: 'leg', fps: 14,
    poses: [[0, 0, 0, 0], [-0.4, 0, -0.25, 0], [-0.2, 0.3, -0.4, 0],
      [0.45, 0.25, 0.9, 1], [0.65, 0.28, 1, 2], [0.35, 0.1, 0.55, 3], [-0.1, 0, 0, 0], [0, 0, 0, 0]],
    trails: [{ path: [[0.66, 0.97], [0.91, 0.91], [1.07, 0.76], [1.1, 0.59]], colors: ['#438ddd', '#7deaff', '#e5fdff'] }],
  },
  {
    id: 'punch', name: 'Punch', description: 'A short windup and a quick hit', combat: 'arm', fps: 16,
    poses: [[0, 0, 0, 0], [-0.45, 0, -0.45, 0], [-0.7, 0, -0.4, 0],
      [0.8, 0.08, 1, 1], [0.68, 0.02, 0.85, 2], [0.28, 0, 0.38, 3], [-0.15, 0, -0.18, 0], [0, 0, 0, 0]],
    trails: [{ path: [[0.63, 0.61], [0.88, 0.6], [1.07, 0.57]], colors: ['#e26946', '#ffc165', '#fff4c9'], burst: true }],
  },
  {
    id: 'sword-1', name: 'Sword attack 1', description: 'A wide, golden slash', combat: 'arm', fps: 14,
    poses: [[0, 0, 0, 0], [-0.3, 0.12, -0.35, 0], [-0.55, 0.22, -0.5, 0],
      [0.28, 0.12, 0.64, 1], [0.65, 0, 1, 2], [0.44, 0, 0.56, 3], [0.18, 0, 0.25, 0], [0, 0, 0, 0]],
    trails: [{ path: [[0.38, 0.25], [0.73, 0.24], [1.01, 0.37], [1.14, 0.55], [1.05, 0.69], [0.77, 0.76]], colors: ['#c77047', '#ffbb5a', '#fff1bf'] }],
  },
  {
    id: 'sword-2', name: 'Sword attack 2', description: 'A rising blue arc', combat: 'arm', fps: 14,
    poses: [[0, 0, 0, 0], [-0.28, 0, -0.37, 0], [-0.3, 0, -0.48, 0],
      [0.18, 0.26, 0.58, 1], [0.46, 0.66, 0.9, 2], [0.3, 0.48, 0.35, 3], [0.15, 0.22, 0, 0], [0, 0, 0, 0]],
    trails: [{ path: [[0.76, 0.95], [1.03, 0.77], [1.12, 0.54], [1.04, 0.28], [0.88, 0.1]], colors: ['#516ae2', '#82c9ff', '#f4fbff'] }],
  },
  {
    id: 'sword-3', name: 'Sword attack 3', description: 'A two-slash violet combo', combat: 'arm', fps: 16,
    poses: [[0, 0, 0, 0], [-0.46, 0, -0.4, 0], [0.4, 0.12, 0.67, 1], [0.67, 0.18, 1, 2],
      [0.2, 0, 0.32, 3], [-0.25, 0.12, -0.35, 0], [0.39, 0.3, 0.64, 4], [0.76, 0.22, 1, 5],
      [0.36, 0, 0.5, 6], [0.08, 0, 0.16, 0], [0, 0, 0, 0]],
    trails: [
      { path: [[0.49, 0.22], [0.76, 0.29], [0.98, 0.48], [1.08, 0.67], [0.93, 0.8]], colors: ['#8252b4', '#cf89ff', '#fbe4ff'] },
      { path: [[0.55, 0.83], [0.89, 0.7], [1.1, 0.49], [1.09, 0.27], [0.89, 0.19]], colors: ['#a64aa9', '#ff93dc', '#ffe5fd'], burst: true },
    ],
  },
];

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function fitTrailAxis(values, length, margin) {
  const low = Math.min(...values);
  const high = Math.max(...values);
  const room = Math.max(0, length - 1 - margin * 2);
  const scale = high > low ? Math.min(1, room / (high - low)) : 1;
  const start = clamp(low, margin, length - 1 - margin - (high - low) * scale);
  return values.map(value => Math.round(start + (value - low) * scale));
}

export function combatPose(source, w, h, bounds, motion, pose, amount, direction, refined = false) {
  const [lean, lift, reach, effect] = pose;
  const pixels = empty(w, h);
  const bodyShift = Math.round(lean * Math.max(1, bounds.width * 0.15 * amount));
  const rise = Math.min(bounds.top, Math.round(lift * Math.max(1, bounds.height * 0.24 * amount)));
  const shift = clamp(bodyShift * direction, -bounds.left, w - 1 - bounds.right);
  const reachDistance = Math.max(1, Math.round(bounds.width * 0.2 * amount));
  const width = Math.max(1, bounds.width - 1);
  const height = Math.max(1, bounds.height - 1);
  const set = (x, y, color) => {
    if (x >= 0 && x < w && y >= 0 && y < h) pixels[y * w + x] = color;
  };

  const extended = [];
  source.forEach((color, index) => {
    if (!color) return;
    const x = index % w;
    const y = Math.floor(index / w);
    const across = (direction > 0 ? x - bounds.left : bounds.right - x) / width;
    const down = (y - bounds.top) / height;
    const side = clamp((across - 0.36) / 0.64, 0, 1);
    const weight = motion.combat === 'leg' ? clamp((down - 0.67) / 0.33, 0, 1)
      : Math.max(0, 1 - Math.abs(down - 0.59) / 0.25);
    // Keep the supporting foot in place as the chest turns into a strike.
    const upperBody = refined ? clamp((1 - down) / .3, 0, 1) : 1;
    const strikingSide = refined && motion.combat === 'leg' ? clamp((across - .47) / .43, 0, 1) : side;
    const extension = Math.round(reachDistance * reach * strikingSide * weight) * direction;
    const legLift = refined ? Math.max(0, reach) * .22 + lift * .10 : Math.max(0, reach) * .18;
    const limbLift = motion.combat === 'leg' ? Math.round(height * legLift * weight * strikingSide) : 0;
    const nextX = clamp(x + Math.round(shift * upperBody) + extension, 0, w - 1);
    const nextY = Math.max(0, y - Math.round(rise * upperBody) - limbLift);
    if (extension || limbLift) extended.push([nextX, nextY, color]);
    else set(nextX, nextY, color);
  });
  for (const point of extended) set(...point);
  if (!effect) return pixels;

  const trail = motion.trails[Math.floor((effect - 1) / 3)];
  const phase = (effect - 1) % 3 + 1;
  const intensity = 0.85 + amount * 0.15;
  const [shade, glow, highlight] = trail.colors;
  const xPoints = fitTrailAxis(trail.path.map(([x]) =>
    (direction > 0 ? bounds.left : bounds.right) + direction * width * (0.5 + (x - 0.5) * intensity) + shift * 0.55),
  w, w >= 16 ? 1 : 0);
  const yPoints = fitTrailAxis(trail.path.map(([, y]) => bounds.top + height * y - rise * 0.55), h, h >= 16 ? 1 : 0);
  const coordinates = xPoints.map((x, index) => [x, yPoints[index]]);
  const path = coordinates.slice(1).flatMap((point, index) => linePoints(coordinates[index], point).slice(index ? 1 : 0));
  const start = phase === 3 ? Math.floor(path.length * 0.45) : 0;
  const end = phase === 1 ? Math.max(1, Math.ceil(path.length * 0.68)) : path.length;
  const visible = path.slice(start, end);

  if (bounds.height >= 12 && phase !== 3) {
    visible.forEach(([x, y], index) => {
      const before = visible[Math.max(0, index - 1)];
      const after = visible[Math.min(visible.length - 1, index + 1)];
      const dx = Math.sign(after[1] - before[1]);
      const dy = -Math.sign(after[0] - before[0]);
      set(x + dx, y + dy, glow);
      if (index > visible.length * 0.2 && index < visible.length * 0.8) set(x + dx * 2, y + dy * 2, shade);
      set(x - dx, y - dy, shade);
    });
  }
  for (const [x, y] of visible) set(x, y, phase === 3 ? shade : glow);
  if (phase !== 3) {
    visible.slice(-Math.max(2, Math.round(visible.length * 0.58))).forEach(([x, y]) => set(x, y, highlight));
  }
  if (trail.burst && phase >= 2) {
    const [x, y] = coordinates.at(-1);
    const radius = Math.max(1, Math.round(bounds.height * (phase === 2 ? 0.13 : 0.2)));
    for (const [dx, dy] of [[0, -radius], [0, radius], [-direction * radius, -1], [direction * radius, 1]]) {
      set(x + dx, y + dy, phase === 2 ? highlight : glow);
    }
  }
  return pixels;
}
