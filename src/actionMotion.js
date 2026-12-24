import { empty } from './studio';

// Pose channels: x travel, y travel, width change, height change, turns, effect intensity.
export const ACTION_MOTIONS = [
  { id: 'double-jump', name: 'Double jump', group: 'movement', description: 'A second lift in midair', aliases: 'double jump|double-jump|air jump',
    poses: [[0, 0], [0, 0, .07, -.15], [0, -.55], [0, -.8], [0, -.63], [0, -.92, .03, .08, -.08, .8], [0, -1], [0, -.64], [0, -.22], [0, 0, .06, -.1, 0, .4]], effect: 'dust' },
  { id: 'crouch', name: 'Crouch', group: 'movement', description: 'Lower into a compact pose', aliases: 'crouch|duck|sneak',
    poses: [[0, 0], [0, 0, .05, -.15], [0, 0, .11, -.31], [0, 0, .11, -.31], [0, 0, .06, -.18]] },
  { id: 'slide', name: 'Slide', group: 'movement', description: 'A low slide with a dust trail', aliases: 'slide|sliding', effect: 'dust',
    poses: [[0, 0], [-.17, 0, .05, -.19], [.36, 0, .15, -.36, -.06, .85], [.83, 0, .17, -.39, -.07, 1], [.6, 0, .14, -.32, -.06, .65], [.23, 0, .04, -.13]] },
  { id: 'roll', name: 'Roll', group: 'movement', description: 'Tuck into a forward tumble', aliases: 'roll|dodge roll|dodge|tumble', anchor: 'center', effect: 'dust',
    poses: [[0, 0], [-.16, .15, .03, -.22], [.2, .12, -.16, -.26, .22, .35], [.62, .12, -.22, -.3, .5, .7], [.86, .12, -.13, -.22, .77, .5], [.48, .05, .05, -.13, 1, .3], [.16, 0]] },
  { id: 'climb', name: 'Climb', group: 'movement', description: 'Alternate reaching and pulling up', aliases: 'climb|climbing|ladder', gesture: 'climb',
    poses: [[0, 0], [-.22, -.24, -.04, .07, -.025, 0, .8], [-.28, -.52, 0, .04, -.03, 0, 1], [-.12, -.62], [.2, -.68, -.04, .07, .025, 0, -.8], [.25, -.92, 0, .04, .03, 0, -1], [0, -.66]] },
  { id: 'swim', name: 'Swim', group: 'movement', description: 'Paddle through a ripple', aliases: 'swim|swimming|paddle', anchor: 'center', effect: 'water',
    poses: [[0, 0], [.2, -.33, .08, -.09, -.065, .6], [.52, -.5, .13, -.16, -.09, .9], [.23, -.21, .04, -.06, -.04, 1], [-.15, -.12, .07, -.08, -.07, .6], [-.23, -.22, .05, -.05, -.04, .3]] },
  { id: 'fly', name: 'Fly', group: 'movement', description: 'Lift and hover on wingbeats', aliases: 'fly|flying|flap|glide', anchor: 'center', gesture: 'fly',
    poses: [[0, 0], [.05, -.45, .15, -.07, 0, 0, .75], [.12, -.85, .12, -.06, -.02, 0, 1], [.07, -1, -.08, .04, 0, 0, -.7], [-.06, -.6, -.1, .1, .02, 0, -1], [0, -.25]] },
  { id: 'fall', name: 'Fall', group: 'movement', description: 'Drop with a stretched silhouette', aliases: 'fall|falling|drop',
    poses: [[0, 0], [0, -1, .03, -.04], [.1, -.8, -.04, .1, .03], [.15, -.64, -.1, .19, .05], [.09, -.35, -.08, .2, .04], [0, 0, .06, -.11]] },
  { id: 'land', name: 'Land', group: 'movement', description: 'Absorb a landing and recover', aliases: 'land|landing|land softly', effect: 'dust',
    poses: [[0, 0], [0, -.55, -.06, .12], [0, -.21, -.02, .07], [0, 0, .15, -.26, 0, 1], [0, 0, .1, -.18, 0, .6], [0, 0, .04, -.08]] },

  { id: 'block', name: 'Block', group: 'combat', description: 'Brace behind a guard flash', aliases: 'block|guard|parry|defend', effect: 'guard',
    poses: [[0, 0], [-.19, 0, .06, -.11, -.03, .4], [-.36, 0, .1, -.18, -.04, 1], [-.26, 0, .08, -.12, -.02, .7], [-.08, 0, .03, -.07, 0, .3]] },
  { id: 'hurt', name: 'Hurt', group: 'combat', description: 'Recoil with a hit flash', aliases: 'hurt|flinch|hit reaction|take damage|stagger', effect: 'hit', anchor: 'center',
    poses: [[0, 0], [-.63, -.4, -.09, .06, -.08, 1], [-.47, -.22, -.04, .03, -.07, .8], [-.28, 0, .09, -.11, -.04, .36], [-.1, 0, .02, -.04]] },
  { id: 'knockout', name: 'Knockout', group: 'combat', description: 'Topple with cartoon stars', aliases: 'knockout|knock out|faint|death|defeat', anchor: 'center', effect: 'stars',
    poses: [[0, 0], [-.4, -.3, -.05, .08, -.07, .55], [-.6, -.1, -.1, -.13, -.15, .85], [-.5, .55, -.2, -.31, -.25, 1], [-.48, .7, -.21, -.36, -.25, .66], [-.48, .7, -.21, -.36, -.25, .4], [-.48, .7, -.21, -.36, -.25, .25]] },
  { id: 'cast', name: 'Magic cast', group: 'combat', description: 'Gather and release magic sparks', aliases: 'magic cast|cast a spell|cast spell|casting|cast|magic attack|spell', effect: 'magic', gesture: 'wave',
    poses: [[0, 0], [-.14, -.1, 0, 0, 0, .32, .55], [-.22, -.32, -.06, .06, -.02, .48, 1], [.26, -.24, .1, .04, .03, 1, .45], [.12, -.12, .05, .02, .03, .72, .24], [0, 0, 0, 0, 0, .36]] },
  { id: 'throw', name: 'Projectile', group: 'combat', description: 'Release an animated energy shot', aliases: 'projectile|fireball|energy shot|ranged attack|throw|shoot|shooting|bow shot', effect: 'projectile', gesture: 'wave',
    poses: [[0, 0], [-.25, 0, -.05, .02, -.03, .1, .65], [-.19, 0, -.03, .04, -.03, .28, .95], [.36, -.07, .06, -.03, .04, .46, .3], [.24, 0, .03, -.02, .02, .7], [.1, 0, .01, .01, 0, .93], [0, 0]] },
  { id: 'spin-attack', name: 'Spin attack', group: 'combat', description: 'Turn through a ring of energy', aliases: 'spin attack|spinning attack|whirlwind|spin slash', anchor: 'center', effect: 'ring',
    poses: [[0, 0], [-.14, 0, -.12, -.06, -.05, .24], [.12, -.26, -.27, -.13, .21, .63], [.28, -.38, -.18, -.12, .5, 1], [.21, -.16, -.22, -.06, .77, .78], [.1, 0, .04, -.06, 1, .32], [0, 0]] },

  { id: 'wave', name: 'Wave', group: 'actions', description: 'Raise and wave an arm', aliases: 'wave|waving|wave hello|greet', gesture: 'wave',
    poses: [[0, 0], [0, 0, 0, 0, -.02, 0, .65], [.13, -.14, .02, .02, .025, 0, 1], [0, -.12, 0, .015, -.025, 0, .62], [.13, -.14, .02, .02, .025, 0, 1], [0, -.12, 0, .015, -.025, 0, .62], [0, 0, 0, 0, 0, 0, .2]] },
  { id: 'celebrate', name: 'Celebrate', group: 'actions', description: 'Hop with confetti sparks', aliases: 'celebrate|celebration|cheer|victory|taunt', effect: 'stars', gesture: 'fly',
    poses: [[0, 0], [0, 0, .09, -.17], [-.2, -.53, -.03, .07, -.035, .74, .75], [.09, -.88, .05, .06, .03, 1, 1], [.15, -.41, .05, .01, .04, .76, .54], [0, 0, .08, -.13, 0, .43], [0, -.19, .01, .03, 0, .3]] },
  { id: 'pickup', name: 'Pick up', group: 'actions', description: 'Bend down and lift an item', aliases: 'pick up|pickup|pick-up|collect|loot', effect: 'magic',
    poses: [[0, 0], [.21, 0, .045, -.14, .04], [.36, 0, .12, -.29, .06], [.22, 0, .05, -.17, .04, .45], [.07, -.16, 0, .02, .015, .85], [0, 0, 0, 0, 0, .3]] },
  { id: 'push', name: 'Push', group: 'actions', description: 'Lean into a heavy push', aliases: 'push|pushing|shove', effect: 'dust',
    poses: [[0, 0], [-.12, 0, .06, -.11, -.035], [.24, 0, .12, -.11, .07, .36], [.53, 0, .16, -.14, .08, .64], [.6, 0, .21, -.13, .1, .4], [.28, 0, .08, -.07, .06]] },
  { id: 'work', name: 'Work', group: 'actions', description: 'A repeating tool swing', aliases: 'work|working|repair|repairing|mining|mine|chop|hammer|farming', effect: 'hit', gesture: 'wave',
    poses: [[0, 0], [-.23, -.21, -.05, .04, -.05, 0, .85], [-.19, -.28, -.03, .05, -.07, 0, 1], [.37, 0, .1, -.14, .08, 1, -.4], [.27, 0, .08, -.1, .06, .7, -.24], [.12, 0, .02, -.04, .03, .28], [0, 0]] },

  { id: 'blink', name: 'Blink', group: 'effects', description: 'A quick eye-level blink', aliases: 'blink|eye blink', effect: 'blink',
    poses: [[0, 0], [0, 0], [0, 0, 0, 0, 0, .45], [0, 0, 0, 0, 0, 1], [0, 0, 0, 0, 0, .4], [0, 0]] },
  { id: 'charge', name: 'Charge', group: 'effects', description: 'Build a pulsing energy ring', aliases: 'charge|power up|power-up|charging|buff', effect: 'ring',
    poses: [[0, 0], [0, 0, -.03, -.08, 0, .22], [0, -.16, 0, .04, 0, .43], [0, -.23, .05, .1, 0, .75], [0, -.28, .07, .1, 0, 1], [0, -.2, .03, .06, 0, .72], [0, 0, -.02, 0, 0, .4]] },
  { id: 'teleport', name: 'Teleport', group: 'effects', description: 'Phase into sparks and reappear', aliases: 'teleport|teleporting|warp|phase|vanish', effect: 'phase',
    poses: [[0, 0], [0, -.12, -.06, .08, 0, .25], [0, -.19, -.23, .21, 0, .62], [0, -.25, -.55, .28, 0, 1], [0, -.17, -.35, .25, 0, .78], [0, -.1, -.1, .12, 0, .45], [0, 0, 0, 0, 0, .22]] },
  { id: 'spawn', name: 'Spawn', group: 'effects', description: 'Materialize inside a bright ring', aliases: 'spawn|appear|emerge|respawn', sourceLast: true, effect: 'phase',
    poses: [[0, 0], [0, 0, -.65, -.64, 0, 1], [0, -.15, -.45, -.52, 0, .86], [0, -.23, -.23, -.26, 0, .64], [0, -.28, .07, .07, 0, .5], [0, 0, .08, -.08, 0, .3], [0, 0]] },
];

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const symmetricRound = value => Math.sign(value) * Math.round(Math.abs(value));

function paintEffect(pixels, w, h, bounds, kind, power, side, phase) {
  if (!kind || !power) return;
  const centerX = (bounds.left + bounds.right) / 2;
  const centerY = (bounds.top + bounds.bottom) / 2;
  const floor = bounds.bottom;
  const width = Math.max(3, bounds.width);
  const height = Math.max(3, bounds.height);
  const x = clamp(Math.round(centerX + side * width * .47), 1, Math.max(1, w - 2));
  const y = Math.round(centerY);
  const put = (px, py, color, overlay = false) => {
    const index = py * w + px;
    if (px >= 0 && px < w && py >= 0 && py < h && (overlay || !pixels[index])) pixels[index] = color;
  };
  const spark = (px, py, inner, outer) => {
    put(px, py, inner, true);
    if (power > .45) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) put(px + dx, py + dy, outer);
  };
  if (kind === 'blink') {
    const start = Math.round(bounds.top + height * .32);
    const row = clamp(start, bounds.top, bounds.bottom);
    const shade = '#29283d';
    for (let px = bounds.left + 1; px < bounds.right; px++) {
      if (pixels[row * w + px] && (power > .6 || px % 2 === 0)) put(px, row, shade, true);
    }
  } else if (kind === 'dust' || kind === 'water') {
    const shade = kind === 'dust' ? '#bd9368' : '#3a96c7';
    const glow = kind === 'dust' ? '#ffe2a7' : '#a0eeff';
    const radius = Math.max(2, Math.round(width * (.22 + power * .35)));
    for (let index = -radius; index <= radius; index++) {
      if ((index + phase) % 3 === 0) put(Math.round(centerX) + index, Math.min(h - 1, floor + 1), shade);
    }
    spark(clamp(x - side * radius, 0, w - 1), Math.max(0, floor - 1), glow, shade);
  } else if (kind === 'guard') {
    const radius = Math.max(1, Math.round(height * (.19 + .21 * power)));
    for (let dy = -radius; dy <= radius; dy++) {
      put(x + side * (Math.abs(dy) < radius * .7 ? 1 : 0), y + dy, dy % 2 ? '#7eddff' : '#c9faff', true);
    }
  } else if (kind === 'projectile') {
    const travel = Math.max(0, (side > 0 ? w - 2 - x : x - 1));
    const head = x + side * Math.round(travel * power);
    const headY = y - symmetricRound(Math.sin(power * Math.PI) * height * .12);
    spark(head, headY, '#faffcf', '#79f8c5');
    put(head - side * 2, headY, '#3cc8ae', true);
  } else if (kind === 'hit' || kind === 'stars' || kind === 'magic') {
    const hi = kind === 'hit' ? '#ffe1ab' : kind === 'stars' ? '#fff3a1' : '#f6d3ff';
    const lo = kind === 'hit' ? '#ff8967' : kind === 'stars' ? '#ef97dd' : '#a68dff';
    const lift = kind === 'hit' ? 0 : Math.round(height * .38);
    spark(x, Math.max(0, y - lift), hi, lo);
    spark(clamp(Math.round(centerX - side * width * .46), 0, w - 1), Math.max(0, y - lift + (phase % 3) - 4), hi, lo);
  } else {
    const rangeX = width * (.43 + power * .11);
    const rangeY = height * (kind === 'phase' ? .48 : .17);
    for (let point = 0; point < 14; point++) {
      const angle = (point / 14 + phase * .035) * 2 * Math.PI;
      const px = Math.round(centerX + Math.cos(angle) * rangeX);
      const py = Math.round(centerY + Math.sin(angle) * rangeY);
      put(px, py, point % 3 ? '#9779ef' : '#ecdbff', kind === 'phase');
    }
  }
}

export function actionPose(source, w, h, bounds, motion, pose, amount, side, phase) {
  const [dx = 0, dy = 0, sx = 0, sy = 0, turns = 0, effect = 0, gesture = 0] = pose;
  const pixels = empty(w, h);
  const ax = (bounds.left + bounds.right) / 2;
  const ay = motion.anchor === 'center' ? (bounds.top + bounds.bottom) / 2 : bounds.bottom;
  const angle = turns * side * Math.PI * 2;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  let scaleX = Math.max(.18, 1 + sx * amount);
  let scaleY = Math.max(.18, 1 + sy * amount);
  const fit = Math.min(1, w / (Math.abs(cos) * bounds.width * scaleX + Math.abs(sin) * bounds.height * scaleY),
    h / (Math.abs(sin) * bounds.width * scaleX + Math.abs(cos) * bounds.height * scaleY));
  scaleX *= fit;
  scaleY *= fit;

  const corners = [bounds.left, bounds.right].flatMap(x => [bounds.top, bounds.bottom].map(y => [
    (x - ax) * scaleX * cos - (y - ay) * scaleY * sin,
    (x - ax) * scaleX * sin + (y - ay) * scaleY * cos,
  ]));
  const left = Math.min(...corners.map(point => point[0]));
  const right = Math.max(...corners.map(point => point[0]));
  const top = Math.min(...corners.map(point => point[1]));
  const bottom = Math.max(...corners.map(point => point[1]));
  const targetX = clamp(ax + symmetricRound(dx * side * Math.max(2, bounds.width * .27) * amount), -left, w - 1 - right);
  const targetY = clamp(ay + symmetricRound(dy * Math.max(2, bounds.height * .33) * amount), -top, h - 1 - bottom);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = x - targetX;
      const py = y - targetY;
      const inputX = ax + (px * cos + py * sin) / scaleX;
      let inputY = ay + (py * cos - px * sin) / scaleY;
      if (gesture && motion.gesture) {
        const face = motion.gesture === 'climb' ? Math.sign(gesture) * side : side;
        const horizontal = motion.gesture === 'fly' ? Math.abs(inputX - ax) : (inputX - ax) * face;
        const edge = clamp(horizontal / (bounds.width / 2) - .25, 0, 1);
        const vertical = Math.max(0, 1 - Math.abs((inputY - bounds.top) / bounds.height - .61) / .35);
        inputY += symmetricRound((motion.gesture === 'climb' ? Math.abs(gesture) : gesture) * edge * vertical * bounds.height * .24 * amount);
      }
      const sourceX = Math.round(inputX);
      const sourceY = Math.round(inputY);
      if (sourceX >= bounds.left && sourceX <= bounds.right && sourceY >= bounds.top && sourceY <= bounds.bottom) {
        const color = source[sourceY * w + sourceX];
        if (kindVisible(motion.effect, effect, x, y, phase)) pixels[y * w + x] = color;
      }
    }
  }

  paintEffect(pixels, w, h, bounds, motion.effect, effect, side, phase);
  return pixels;
}

function kindVisible(effect, power, x, y, phase) {
  return effect !== 'phase' || ((x * 3 + y * 7 + phase) % 10) >= Math.floor(power * 8);
}
