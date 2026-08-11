// Procedural art factory.
//
// Every sprite in the game is drawn into a canvas texture at boot instead of
// shipping a sprite sheet. That keeps the repo asset-light, lets the run cycle
// be parameterised, and means nothing can 404 on deploy.

import { SIGN_BARRICADE, SIGN_BARRIER, SIGN_CART } from './config.js';

const TAU = Math.PI * 2;
const INK = '#1c130b';

// ---------------------------------------------------------------- primitives

function tex(scene, key, w, h) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const t = scene.textures.createCanvas(key, w, h);
  const ctx = t.getContext();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  return { t, ctx };
}

function ink(ctx, w = 3.5) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = w;
}

function poly(ctx, pts, fill, outline = 3.2) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (outline) {
    ink(ctx, outline);
    ctx.stroke();
  }
}

function rr(ctx, x, y, w, h, r, fill, outline = 3.2) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (outline) {
    ink(ctx, outline);
    ctx.stroke();
  }
}

function ell(ctx, x, y, rx, ry, fill, outline = 3.2, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (outline) {
    ink(ctx, outline);
    ctx.stroke();
  }
}

function limb(ctx, ax, ay, bx, by, w, fill) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = w + 4;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.stroke();
  ctx.strokeStyle = fill;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.stroke();
}

/**
 * Stencilled signage. Shrinks to fit `maxW`, and breaks a two-word label onto
 * two lines when that reads better — the obstacles in the reference all carry
 * text ("DELHI POLICE", "BUDGET SESSION"), so this gets used a lot.
 */
function signText(ctx, text, cx, cy, maxW, size, colour = '#1d2734', twoLine = false) {
  const words = text.split(' ');
  const lines = twoLine && words.length > 1 ? [words[0], words.slice(1).join(' ')] : [text];
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colour;
  let s = size;
  for (;;) {
    ctx.font = `bold ${s}px Arial, Helvetica, sans-serif`;
    const w = Math.max(...lines.map((l) => ctx.measureText(l).width));
    if (w <= maxW || s <= 8) break;
    s -= 1;
  }
  const lh = s * 1.05;
  const y0 = cy - ((lines.length - 1) * lh) / 2;
  lines.forEach((l, i) => ctx.fillText(l, cx, y0 + i * lh));
  ctx.textBaseline = 'alphabetic';
}

// ------------------------------------------------------------------ palettes

const P = {
  skin: '#c07d43',
  skinDark: '#9a5f2e',
  hair: '#17110d',
  kurta: '#fbf8f0',
  kurtaShade: '#ddd6c6',
  pyjama: '#f6f2e8',
  scarf: '#ff7f1f',
  scarfLine: '#fff3e0',
  case: '#2a2019',
  caseTrim: '#c9a24a',
  sandal: '#4a3020',
  suit: '#4d5261',
  suitDark: '#3a3e4a',
  shirt: '#d7e0ef',
  tie: '#b3202c',
  mic: '#1a1a1e',
  micHead: '#d8232a',
  khaki: '#7c7a58',
  // golden-hour sandstone, straight off the reference frame
  stoneLit: '#e3a163',
  stone: '#c2733d',
  stoneShade: '#96502a',
  stoneDeep: '#6f3a1e',
  cornice: '#f2caa0',
  gold: '#ffc233',
  goldLit: '#ffe9a3',
  goldDeep: '#a86a12',
};

// ------------------------------------------------------------------ the hero
// Drawn from behind and turned ~30° so the glasses + moustache still read.
// `pose` drives the skeleton; `phase` (0..1) drives the run cycle.

function drawRavi(ctx, W, H, pose, phase, opts = {}) {
  const cx = W / 2;
  const base = H - 14;
  const s = Math.sin(phase * TAU);
  const c = Math.cos(phase * TAU);

  let bob = Math.abs(Math.sin(phase * TAU * 2)) * 5;
  let lean = 0.1;
  let hipY = base - 118;
  let shoY = base - 190;
  let headY = base - 226;
  let liftA = Math.max(0, s);
  let liftB = Math.max(0, -s);
  let armSwing = c;
  let squash = 1;

  if (pose === 'jump') {
    bob = -6;
    lean = 0.16;
    hipY -= 6;
    liftA = 0.85;
    liftB = 0.35;
    armSwing = -1;
  } else if (pose === 'fall') {
    bob = -2;
    lean = 0.06;
    liftA = 0.25;
    liftB = 0.75;
    armSwing = 0.6;
  } else if (pose === 'slide') {
    bob = 0;
    lean = 0.5;
    hipY = base - 52;
    shoY = base - 96;
    headY = base - 124;
    liftA = 0.1;
    liftB = 0.6;
    armSwing = -0.8;
    squash = 1;
  } else if (pose === 'stumble') {
    bob = 8;
    lean = -0.22;
    hipY = base - 104;
    shoY = base - 168;
    headY = base - 206;
    liftA = 0.75;
    liftB = 0.15;
    armSwing = 1;
  } else if (pose === 'idle') {
    bob = Math.sin(phase * TAU) * 2;
    lean = 0.02;
    liftA = 0;
    liftB = 0;
    armSwing = 0.15;
  }

  const sway = pose === 'run' ? c * 5 : 0;
  const X = (v) => cx + v + sway;
  hipY += bob;
  shoY += bob;
  headY += bob;

  ctx.save();

  // ---- trailing gamachha (drawn first so it flows behind the body)
  const flow = pose === 'slide' ? 0.4 : 1;
  for (const dir of [-1, 1]) {
    const tipX = X(dir * (52 + 26 * flow) + s * 10 * dir);
    const tipY = shoY + 44 + Math.sin(phase * TAU + dir) * 16 * flow;
    ctx.beginPath();
    ctx.moveTo(X(dir * 20), shoY + 4);
    ctx.quadraticCurveTo(X(dir * 46), shoY + 10, tipX, tipY);
    ctx.quadraticCurveTo(X(dir * 40), tipY + 26, X(dir * 14), shoY + 44);
    ctx.closePath();
    ctx.fillStyle = P.scarf;
    ctx.fill();
    ink(ctx, 3);
    ctx.stroke();
    ctx.strokeStyle = P.scarfLine;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(X(dir * 24), shoY + 16);
    ctx.quadraticCurveTo(X(dir * 44), shoY + 22, tipX - dir * 4, tipY + 8);
    ctx.stroke();
  }

  // ---- legs (seen from behind: the trailing foot lifts, showing its sole)
  const legs = [
    { dx: -17, lift: liftA },
    { dx: 17, lift: liftB },
  ];
  for (const L of legs) {
    const hx = X(L.dx);
    const kneeX = hx + L.dx * 0.12;
    const kneeY = hipY + 56 - L.lift * 12;
    const footX = kneeX + L.dx * 0.1;
    const footY = kneeY + 56 - L.lift * 50;
    limb(ctx, hx, hipY, kneeX, kneeY, 23, P.pyjama);
    limb(ctx, kneeX, kneeY, footX, footY, 19, P.pyjama);
    // sandal
    ctx.save();
    ctx.translate(footX, footY + 6);
    ctx.rotate(L.lift * 0.7);
    rr(ctx, -13, -6, 26, 13, 6, P.sandal, 3);
    if (L.lift > 0.45) {
      rr(ctx, -10, -3, 20, 7, 3, '#6b4a30', 0);
    }
    ctx.restore();
  }

  // ---- torso: kurta with a flaring hem
  ctx.save();
  ctx.translate(cx + sway, shoY);
  ctx.rotate(-lean * 0.35);
  ctx.translate(-(cx + sway), -shoY);
  const hemY = hipY + 34;
  poly(
    ctx,
    [
      [X(-32), shoY],
      [X(32), shoY],
      [X(38), hipY],
      [X(44 + s * 6), hemY],
      [X(-44 + s * 6), hemY],
      [X(-38), hipY],
    ],
    P.kurta,
    3.5
  );
  // shading on the far side
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(X(14), shoY);
  ctx.lineTo(X(32), shoY);
  ctx.lineTo(X(44 + s * 6), hemY);
  ctx.lineTo(X(20 + s * 6), hemY);
  ctx.closePath();
  ctx.fillStyle = P.kurtaShade;
  ctx.fill();
  ctx.restore();

  // ---- arms
  const armY = shoY + 8;
  const swingL = armSwing;
  const swingR = -armSwing;
  // left arm pumps
  {
    const ex = X(-44 - Math.abs(swingL) * 4);
    const ey = armY + 44;
    const hx = X(-40 + swingL * 6);
    const hy = armY + 78 - swingL * 30;
    limb(ctx, X(-30), armY, ex, ey, 17, P.kurta);
    limb(ctx, ex, ey, hx, hy, 14, P.skin);
    ell(ctx, hx, hy + 4, 8, 8, P.skin, 3);
  }
  // right arm carries the briefcase
  {
    const ex = X(42 + Math.abs(swingR) * 3);
    const ey = armY + 46;
    const hx = X(46 + swingR * 4);
    const hy = armY + 84 - swingR * 14;
    limb(ctx, X(30), armY, ex, ey, 17, P.kurta);
    limb(ctx, ex, ey, hx, hy, 14, P.skin);
    ell(ctx, hx, hy + 3, 8, 8, P.skin, 3);
    // briefcase
    ctx.save();
    ctx.translate(hx, hy + 10);
    ctx.rotate(swingR * 0.18 + (opts.boost ? 0.1 : 0));
    ctx.beginPath();
    ctx.moveTo(-7, 0);
    ctx.quadraticCurveTo(0, -9, 7, 0);
    ink(ctx, 3);
    ctx.stroke();
    rr(ctx, -22, 0, 44, 34, 4, P.case, 3.2);
    ctx.fillStyle = P.caseTrim;
    ctx.fillRect(-22, 12, 44, 4);
    ctx.restore();
  }
  ctx.restore();

  // ---- head, turned three-quarters to the left
  const hx = cx + sway - 4;
  ell(ctx, hx, headY, 25, 27, P.skin, 3.5);
  // hair: covers the crown and the back of the skull
  ctx.beginPath();
  ctx.moveTo(hx - 26, headY + 2);
  ctx.quadraticCurveTo(hx - 26, headY - 30, hx + 2, headY - 29);
  ctx.quadraticCurveTo(hx + 27, headY - 28, hx + 26, headY + 12);
  ctx.quadraticCurveTo(hx + 10, headY - 2, hx - 12, headY - 6);
  ctx.quadraticCurveTo(hx - 22, headY - 6, hx - 26, headY + 2);
  ctx.closePath();
  ctx.fillStyle = P.hair;
  ctx.fill();
  ink(ctx, 3);
  ctx.stroke();
  // ear
  ell(ctx, hx + 19, headY + 4, 6, 8, P.skinDark, 2.5);
  // profile hints on the turned side
  poly(
    ctx,
    [
      [hx - 24, headY + 2],
      [hx - 32, headY + 8],
      [hx - 23, headY + 12],
    ],
    P.skin,
    2.5
  );
  // spectacles
  ctx.strokeStyle = '#241a12';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(hx - 15, headY + 1, 9, 8, 0, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(hx - 6, headY);
  ctx.lineTo(hx + 16, headY - 1);
  ctx.stroke();
  // moustache
  ctx.beginPath();
  ctx.moveTo(hx - 26, headY + 14);
  ctx.quadraticCurveTo(hx - 16, headY + 19, hx - 6, headY + 13);
  ctx.lineWidth = 5;
  ctx.strokeStyle = P.hair;
  ctx.stroke();

  ctx.restore();
}

// -------------------------------------------------------------- the reporter
// Faces the camera — he is running backwards, mic thrust at Ravi. Classic.
// The cameraman is a separate actor now (see drawCameraman) so the chase can
// stack three-deep in z: Ravi, reporter mid-lunge, cameraman trailing.

function drawReporter(ctx, W, H, pose, phase) {
  const cx = W / 2;
  const base = H - 12;
  const s = Math.sin(phase * TAU);
  const lunge = pose === 'lunge' ? 1 : 0;
  const bob = Math.abs(Math.sin(phase * TAU * 2)) * 4;
  const hipY = base - 104 + bob;
  const shoY = base - 172 + bob;
  const headY = base - 208 + bob - lunge * 8;

  // ---- legs
  for (const dx of [-16, 16]) {
    const sw = dx < 0 ? s : -s;
    const kneeX = cx + dx + sw * 16;
    const kneeY = hipY + 52;
    const footX = kneeX + sw * 16;
    const footY = kneeY + 50 - Math.max(0, sw) * 26;
    limb(ctx, cx + dx, hipY, kneeX, kneeY, 21, '#2b2f3a');
    limb(ctx, kneeX, kneeY, footX, footY, 17, '#2b2f3a');
    rr(ctx, footX - 12, footY + 1, 25, 11, 5, '#15171c', 3);
  }

  // ---- torso: shirt, tie, jacket
  poly(
    ctx,
    [
      [cx - 26, shoY],
      [cx + 26, shoY],
      [cx + 30, hipY + 14],
      [cx - 30, hipY + 14],
    ],
    P.shirt,
    3
  );
  poly(
    ctx,
    [
      [cx - 4, shoY + 2],
      [cx + 5, shoY + 2],
      [cx + 3, shoY + 46],
      [cx, shoY + 54],
      [cx - 3, shoY + 46],
    ],
    P.tie,
    2.5
  );
  poly(
    ctx,
    [
      [cx - 30, shoY - 2],
      [cx - 12, shoY + 2],
      [cx - 14, hipY + 16],
      [cx - 34, hipY + 14],
    ],
    P.suit,
    3
  );
  poly(
    ctx,
    [
      [cx + 30, shoY - 2],
      [cx + 12, shoY + 2],
      [cx + 14, hipY + 16],
      [cx + 34, hipY + 14],
    ],
    P.suitDark,
    3
  );
  // lanyard + press badge
  ctx.strokeStyle = '#1d2734';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 12, shoY + 4);
  ctx.lineTo(cx + 2, shoY + 40);
  ctx.lineTo(cx + 14, shoY + 4);
  ctx.stroke();
  rr(ctx, cx - 8, shoY + 38, 20, 15, 3, '#f7f3e8', 2.5);
  ctx.fillStyle = '#b3202c';
  ctx.fillRect(cx - 6, shoY + 41, 16, 4);

  // ---- arms: left pumps, right thrusts the mic at the camera
  {
    const ex = cx - 40 - s * 6;
    const ey = shoY + 42;
    limb(ctx, cx - 26, shoY + 8, ex, ey, 16, P.suit);
    limb(ctx, ex, ey, cx - 34 + s * 10, ey + 34, 13, P.skin);
  }
  {
    // He is permanently mid-lunge in the reference frame — the mic is always
    // out; the lunge pose only pushes it further into Ravi's face.
    const reach = 42 + lunge * 30;
    const ex = cx + 40;
    const ey = shoY + 30 - lunge * 10;
    const hxx = cx + 30 - lunge * 6;
    const hyy = ey + reach;
    limb(ctx, cx + 26, shoY + 8, ex, ey, 16, P.suitDark);
    limb(ctx, ex, ey, hxx, hyy, 14 + lunge * 3, P.skin);
    // microphone, foreshortened toward the viewer
    ctx.save();
    ctx.translate(hxx, hyy);
    ctx.rotate(0.35 + lunge * 0.2);
    const ml = 34 + lunge * 16;
    rr(ctx, -7, -4, 14, ml, 5, P.mic, 3);
    rr(ctx, -13, ml - 12, 26, 26, 6, P.micHead, 3.2);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('24', 0, ml + 5);
    ctx.restore();
  }

  // ---- head, mouth open mid-question
  ell(ctx, cx, headY, 24, 26, P.skin, 3.5);
  ctx.beginPath();
  ctx.moveTo(cx - 25, headY + 2);
  ctx.quadraticCurveTo(cx - 22, headY - 30, cx, headY - 28);
  ctx.quadraticCurveTo(cx + 23, headY - 29, cx + 25, headY + 2);
  ctx.quadraticCurveTo(cx + 12, headY - 12, cx - 12, headY - 10);
  ctx.closePath();
  ctx.fillStyle = P.hair;
  ctx.fill();
  ink(ctx, 3);
  ctx.stroke();
  for (const ex2 of [-9, 9]) {
    ell(ctx, cx + ex2, headY - 1, 6, 7, '#fff', 2.2);
    ell(ctx, cx + ex2 + (lunge ? 1 : 0), headY, 3, 3.4, '#1a1a1a', 0);
  }
  ell(ctx, cx, headY + 16, 8, 6 + lunge * 4, '#5e1f1f', 2.5);
  ctx.beginPath();
  ctx.moveTo(cx - 10, headY + 9);
  ctx.quadraticCurveTo(cx, headY + 13, cx + 10, headY + 9);
  ctx.lineWidth = 4;
  ctx.strokeStyle = P.hair;
  ctx.stroke();
}

// ------------------------------------------------------------- the cameraman
// Third in the chase line: khaki shirt, jeans, shoulder-mounted rig, one eye
// welded to the viewfinder. Runs a beat behind the reporter.

function drawCameraman(ctx, W, H, phase) {
  const cx = W / 2 - 4;
  const base = H - 12;
  const s = Math.sin(phase * TAU);
  const bob = Math.abs(Math.sin(phase * TAU * 2)) * 4;
  const hipY = base - 100 + bob;
  const shoY = base - 166 + bob;
  const headY = base - 202 + bob;

  // ---- legs in jeans
  for (const dx of [-15, 15]) {
    const sw = dx < 0 ? s : -s;
    const kneeX = cx + dx + sw * 15;
    const kneeY = hipY + 50;
    const footX = kneeX + sw * 15;
    const footY = kneeY + 48 - Math.max(0, sw) * 24;
    limb(ctx, cx + dx, hipY, kneeX, kneeY, 21, '#4a6180');
    limb(ctx, kneeX, kneeY, footX, footY, 17, '#3d5170');
    rr(ctx, footX - 12, footY + 1, 25, 11, 5, '#2b2118', 3);
  }

  // ---- torso: field khaki with a press lanyard
  poly(
    ctx,
    [
      [cx - 28, shoY],
      [cx + 28, shoY],
      [cx + 32, hipY + 16],
      [cx - 32, hipY + 16],
    ],
    P.khaki,
    3
  );
  ctx.fillStyle = '#5f5e42';
  ctx.fillRect(cx - 22, shoY + 30, 18, 14);
  ctx.fillRect(cx + 6, shoY + 30, 18, 14);
  ctx.strokeStyle = '#1d2734';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 12, shoY + 4);
  ctx.lineTo(cx + 1, shoY + 34);
  ctx.lineTo(cx + 13, shoY + 4);
  ctx.stroke();
  rr(ctx, cx - 8, shoY + 32, 19, 14, 3, '#f7f3e8', 2.5);
  ctx.fillStyle = '#1f7a4a';
  ctx.fillRect(cx - 6, shoY + 35, 15, 4);

  // ---- left arm braces the rig, right hand on the grip
  limb(ctx, cx - 26, shoY + 8, cx - 40 - s * 4, shoY + 40, 15, P.khaki);
  limb(ctx, cx - 40 - s * 4, shoY + 40, cx - 20, shoY + 4, 13, P.skin);
  limb(ctx, cx + 26, shoY + 8, cx + 44, shoY + 30, 15, P.khaki);
  limb(ctx, cx + 44, shoY + 30, cx + 34, shoY - 6, 13, P.skin);

  // ---- head, tilted into the eyecup
  ell(ctx, cx - 4, headY, 23, 25, P.skin, 3.5);
  ctx.beginPath();
  ctx.moveTo(cx - 27, headY + 2);
  ctx.quadraticCurveTo(cx - 24, headY - 29, cx - 4, headY - 27);
  ctx.quadraticCurveTo(cx + 17, headY - 28, cx + 19, headY + 2);
  ctx.quadraticCurveTo(cx + 6, headY - 12, cx - 16, headY - 10);
  ctx.closePath();
  ctx.fillStyle = P.hair;
  ctx.fill();
  ink(ctx, 3);
  ctx.stroke();
  ell(ctx, cx - 13, headY - 1, 5.5, 6.5, '#fff', 2.2);
  ell(ctx, cx - 12, headY, 3, 3.2, '#1a1a1a', 0);
  ctx.beginPath();
  ctx.moveTo(cx - 14, headY + 12);
  ctx.quadraticCurveTo(cx - 6, headY + 16, cx + 2, headY + 11);
  ctx.lineWidth = 4;
  ctx.strokeStyle = P.hair;
  ctx.stroke();

  // ---- shoulder rig, lens pointed straight down the road at Ravi
  ctx.save();
  ctx.translate(cx + 24, headY + 6);
  ctx.rotate(-0.06);
  rr(ctx, -34, -22, 62, 40, 6, '#22252b', 3.2);
  rr(ctx, 12, -14, 16, 22, 4, '#3b4049', 3);
  rr(ctx, -30, -34, 26, 14, 4, '#2d3138', 3);
  ell(ctx, -18, -2, 13, 13, '#11141a', 3);
  ell(ctx, -18, -2, 7, 7, '#7fd4ff', 2);
  ell(ctx, -21, -5, 3, 3, '#ffffff', 0);
  // tally light + channel flash
  ell(ctx, 4, -14, 4, 4, '#ff3b30', 0);
  ctx.restore();
}

// ------------------------------------------------------------------ obstacles

function drawCart(ctx, W, H, label = 'CHAI PE CHARCHA') {
  const cx = W / 2;
  const base = H - 10;
  // wheels
  ell(ctx, cx - 52, base - 22, 20, 20, '#2a2119', 3.5);
  ell(ctx, cx + 52, base - 22, 20, 20, '#2a2119', 3.5);
  ell(ctx, cx - 52, base - 22, 7, 7, '#8b7355', 2);
  ell(ctx, cx + 52, base - 22, 7, 7, '#8b7355', 2);
  // body
  rr(ctx, cx - 82, base - 74, 164, 44, 6, '#b4762f', 3.5);
  ctx.fillStyle = '#8d5a20';
  ctx.fillRect(cx - 78, base - 56, 156, 8);
  // pans of chaat
  ell(ctx, cx - 40, base - 78, 26, 11, '#cfd3d6', 3);
  ell(ctx, cx + 10, base - 80, 22, 10, '#e0c56a', 3);
  ell(ctx, cx + 48, base - 78, 16, 8, '#c4553a', 3);
  // canopy
  poly(
    ctx,
    [
      [cx - 92, base - 132],
      [cx + 92, base - 132],
      [cx + 78, base - 112],
      [cx - 78, base - 112],
    ],
    '#d9403c',
    3.5
  );
  ctx.fillStyle = '#f4e7c9';
  for (let i = 0; i < 5; i++) ctx.fillRect(cx - 88 + i * 36, base - 130, 16, 16);
  ink(ctx, 3);
  ctx.beginPath();
  ctx.moveTo(cx - 70, base - 112);
  ctx.lineTo(cx - 70, base - 74);
  ctx.moveTo(cx + 70, base - 112);
  ctx.lineTo(cx + 70, base - 74);
  ctx.stroke();
  // sign
  rr(ctx, cx - 60, base - 110, 120, 28, 4, '#f7e9c6', 3);
  signText(ctx, label, cx, base - 96, 108, 17);
}

function drawBarricade(ctx, W, H, label = 'DELHI POLICE') {
  const cx = W / 2;
  const base = H - 10;
  rr(ctx, cx - 96, base - 96, 192, 62, 5, '#f2c230', 3.5);
  ctx.save();
  ctx.beginPath();
  ctx.rect(cx - 93, base - 93, 186, 56);
  ctx.clip();
  ctx.fillStyle = '#d0362f';
  for (let i = -6; i < 12; i++) {
    ctx.save();
    ctx.translate(cx - 96 + i * 26, base - 96);
    ctx.transform(1, 0, -0.5, 1, 0, 0);
    ctx.fillRect(0, 0, 13, 62);
    ctx.restore();
  }
  ctx.restore();
  rr(ctx, cx - 74, base - 86, 148, 34, 4, '#f7f3e8', 3);
  signText(ctx, label, cx, base - 69, 134, 18);
  // legs
  poly(
    ctx,
    [
      [cx - 88, base - 34],
      [cx - 72, base - 34],
      [cx - 60, base],
      [cx - 78, base],
    ],
    '#b9902a',
    3
  );
  poly(
    ctx,
    [
      [cx + 72, base - 34],
      [cx + 88, base - 34],
      [cx + 78, base],
      [cx + 60, base],
    ],
    '#b9902a',
    3
  );
}

/**
 * Wheeled works barrier — the yellow frame with red/white chevrons that sits
 * on the right of the reference frame carrying "BUDGET SESSION". Chest-high,
 * so it has to be dodged rather than jumped.
 */
function drawBarrier(ctx, W, H, label = 'BUDGET SESSION') {
  const cx = W / 2;
  const base = H - 10;

  // castor wheels
  for (const dx of [-72, 72]) {
    limb(ctx, cx + dx, base - 40, cx + dx, base - 20, 8, '#5b4a33');
    ell(ctx, cx + dx, base - 16, 15, 15, '#22242a', 3.2);
    ell(ctx, cx + dx, base - 16, 5, 5, '#7d7a70', 2);
  }

  // frame
  rr(ctx, cx - 96, base - 152, 192, 118, 7, '#f2c230', 4);
  // mesh panel at the top
  ctx.save();
  ctx.beginPath();
  ctx.rect(cx - 88, base - 146, 176, 40);
  ctx.clip();
  ctx.fillStyle = '#c99c1f';
  ctx.fillRect(cx - 88, base - 146, 176, 40);
  ctx.strokeStyle = '#8f6d12';
  ctx.lineWidth = 2.5;
  for (let i = -10; i < 14; i++) {
    ctx.beginPath();
    ctx.moveTo(cx - 88 + i * 16, base - 146);
    ctx.lineTo(cx - 88 + i * 16 + 40, base - 106);
    ctx.moveTo(cx - 88 + i * 16, base - 106);
    ctx.lineTo(cx - 88 + i * 16 + 40, base - 146);
    ctx.stroke();
  }
  ctx.restore();
  ink(ctx, 3);
  ctx.strokeRect(cx - 88, base - 146, 176, 40);

  // chevron band
  ctx.save();
  ctx.beginPath();
  ctx.rect(cx - 88, base - 100, 176, 26);
  ctx.clip();
  ctx.fillStyle = '#f4f0e6';
  ctx.fillRect(cx - 88, base - 100, 176, 26);
  ctx.fillStyle = '#d0362f';
  for (let i = -3; i < 10; i++) {
    ctx.save();
    ctx.translate(cx - 88 + i * 26, base - 100);
    ctx.transform(1, 0, -0.55, 1, 0, 0);
    ctx.fillRect(0, 0, 13, 26);
    ctx.restore();
  }
  ctx.restore();
  ink(ctx, 3);
  ctx.strokeRect(cx - 88, base - 100, 176, 26);

  // the placard everybody photographs
  rr(ctx, cx - 88, base - 70, 176, 34, 4, '#fdf6e6', 3);
  signText(ctx, label, cx, base - 53, 162, 20);
}

function drawCow(ctx, W, H) {
  const cx = W / 2;
  const base = H - 10;
  for (const dx of [-44, -18, 24, 50]) {
    limb(ctx, cx + dx, base - 66, cx + dx + (dx > 0 ? 5 : -5), base - 6, 15, '#efe7da');
  }
  ell(ctx, cx, base - 92, 74, 44, '#f4ede1', 3.5);
  // patches
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, base - 92, 71, 41, 0, 0, TAU);
  ctx.clip();
  ctx.fillStyle = '#a97c4e';
  ctx.beginPath();
  ctx.ellipse(cx - 26, base - 104, 24, 17, 0.4, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx + 30, base - 80, 19, 14, -0.3, 0, TAU);
  ctx.fill();
  ctx.restore();
  // tail
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx - 72, base - 106);
  ctx.quadraticCurveTo(cx - 96, base - 84, cx - 86, base - 48);
  ctx.stroke();
  // head
  ell(ctx, cx + 74, base - 118, 30, 26, '#f4ede1', 3.5);
  ell(ctx, cx + 92, base - 106, 17, 14, '#e2c9b4', 3);
  ell(ctx, cx + 96, base - 108, 3.5, 4, '#3b2b20', 0);
  ell(ctx, cx + 88, base - 104, 3.5, 4, '#3b2b20', 0);
  ell(ctx, cx + 66, base - 132, 8, 6, '#e6dccd', 2.5);
  ell(ctx, cx + 68, base - 122, 3.5, 4.5, '#2a2119', 0);
  // horns
  poly(
    ctx,
    [
      [cx + 62, base - 138],
      [cx + 52, base - 158],
      [cx + 68, base - 142],
    ],
    '#ddd0b8',
    2.5
  );
  poly(
    ctx,
    [
      [cx + 84, base - 138],
      [cx + 90, base - 160],
      [cx + 90, base - 138],
    ],
    '#ddd0b8',
    2.5
  );
  // bell
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx + 56, base - 108);
  ctx.lineTo(cx + 50, base - 86);
  ctx.stroke();
  ell(ctx, cx + 49, base - 80, 9, 9, '#e0a72e', 2.5);
}

function drawRickshaw(ctx, W, H) {
  const cx = W / 2;
  const base = H - 10;
  ell(ctx, cx - 56, base - 20, 18, 18, '#22242a', 3.5);
  ell(ctx, cx + 56, base - 20, 18, 18, '#22242a', 3.5);
  // body
  poly(
    ctx,
    [
      [cx - 84, base - 34],
      [cx - 78, base - 92],
      [cx + 72, base - 92],
      [cx + 84, base - 34],
    ],
    '#f2c230',
    3.5
  );
  poly(
    ctx,
    [
      [cx - 78, base - 92],
      [cx - 62, base - 148],
      [cx + 58, base - 148],
      [cx + 72, base - 92],
    ],
    '#1f7a4a',
    3.5
  );
  rr(ctx, cx - 52, base - 140, 104, 42, 5, '#0f1418', 3);
  ctx.fillStyle = '#7fd4ff';
  ctx.globalAlpha = 0.35;
  ctx.fillRect(cx - 48, base - 136, 96, 34);
  ctx.globalAlpha = 1;
  // driver silhouette
  ell(ctx, cx - 18, base - 118, 13, 14, '#2c2118', 2.5);
  // headlight + plate
  ell(ctx, cx, base - 56, 13, 13, '#fff1b8', 3);
  rr(ctx, cx - 34, base - 40, 68, 18, 3, '#f7f3e8', 2.5);
  ctx.fillStyle = '#1d2734';
  ctx.font = 'bold 13px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('DL 1 RK 420', cx, base - 27);
}

function drawBanner(ctx, W, H) {
  const cx = W / 2;
  // hanging ropes
  ctx.strokeStyle = '#4a3a2a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx - 130, 0);
  ctx.lineTo(cx - 130, 34);
  ctx.moveTo(cx + 130, 0);
  ctx.lineTo(cx + 130, 34);
  ctx.stroke();
  rr(ctx, cx - 168, 28, 336, 118, 6, '#1f7a4a', 4);
  rr(ctx, cx - 158, 38, 316, 98, 4, '#f7e9c6', 3);
  // meme face on the flex board
  ell(ctx, cx - 108, 88, 30, 33, P.skin, 3);
  ctx.beginPath();
  ctx.moveTo(cx - 138, 86);
  ctx.quadraticCurveTo(cx - 134, 50, cx - 108, 52);
  ctx.quadraticCurveTo(cx - 82, 51, cx - 78, 86);
  ctx.quadraticCurveTo(cx - 96, 68, cx - 120, 70);
  ctx.closePath();
  ctx.fillStyle = P.hair;
  ctx.fill();
  ink(ctx, 2.5);
  ctx.stroke();
  ctx.strokeStyle = '#241a12';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(cx - 119, 86, 9, 8, 0, 0, TAU);
  ctx.ellipse(cx - 97, 86, 9, 8, 0, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 120, 106);
  ctx.quadraticCurveTo(cx - 108, 112, cx - 96, 106);
  ctx.lineWidth = 5;
  ctx.strokeStyle = P.hair;
  ctx.stroke();
  ctx.fillStyle = '#c0392b';
  ctx.font = 'bold 34px Impact, Arial Black, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('JALDI THE LATE', cx - 62, 82);
  ctx.fillStyle = '#1d2734';
  ctx.font = 'bold 17px Arial';
  ctx.fillText('AAPKA APNA NETA — VOTE!', cx - 62, 112);
}

// ------------------------------------------------------------------- pickups

/**
 * Gold star-medallion — the collectible from the reference: a fat gold disc
 * with a raised five-point star and a warm bloom around it. `squeeze` is the
 * horizontal foreshortening of the spin cycle.
 */
function drawMedallion(ctx, W, H, squeeze) {
  const cx = W / 2;
  const cy = H / 2;
  const R = 44;
  const rx = Math.max(3, R * squeeze);

  // bloom
  const g = ctx.createRadialGradient(cx, cy, 6, cx, cy, R + 18);
  g.addColorStop(0, 'rgba(255,214,110,0.55)');
  g.addColorStop(0.6, 'rgba(255,186,66,0.25)');
  g.addColorStop(1, 'rgba(255,186,66,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // rim + face
  ell(ctx, cx, cy + 3, rx, R, P.goldDeep, 0);
  ell(ctx, cx, cy, rx, R, P.gold, 3.5);
  if (squeeze > 0.3) {
    ell(ctx, cx, cy, rx * 0.78, R * 0.78, P.goldLit, 2.5);
    // the raised star
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(squeeze, 1);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? R * 0.28 : R * 0.7;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = P.gold;
    ctx.fill();
    ctx.strokeStyle = '#8a5f14';
    ctx.lineWidth = 3;
    ctx.stroke();
    // highlight on the upper-left facet, matching the low sun
    ctx.beginPath();
    ctx.moveTo(0, -R * 0.7);
    ctx.lineTo(-R * 0.16, -R * 0.24);
    ctx.lineTo(-R * 0.66, -R * 0.22);
    ctx.closePath();
    ctx.fillStyle = '#fff3c4';
    ctx.fill();
    ctx.restore();
  }
}

function drawPowerup(ctx, W, H, kind) {
  const cx = W / 2;
  const cy = H / 2;
  const ring = { shield: '#53d6a0', boost: '#ffc23d', bomb: '#6db3ff' }[kind];
  ell(ctx, cx, cy, 44, 44, '#1b2029', 4);
  ell(ctx, cx, cy, 38, 38, ring, 3);
  ell(ctx, cx, cy, 31, 31, '#101419', 0);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (kind === 'shield') {
    // zipped lips
    ctx.fillStyle = '#f2c8a0';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, 22, 12, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#7a3b3b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 20, cy + 4);
    ctx.lineTo(cx + 20, cy + 4);
    ctx.stroke();
    ctx.strokeStyle = '#e8e8e8';
    ctx.lineWidth = 2.5;
    for (let i = -16; i <= 16; i += 6) {
      ctx.beginPath();
      ctx.moveTo(cx + i, cy);
      ctx.lineTo(cx + i, cy + 8);
      ctx.stroke();
    }
    ctx.fillStyle = '#dcdcdc';
    ctx.beginPath();
    ctx.arc(cx + 22, cy + 4, 5, 0, TAU);
    ctx.fill();
  } else if (kind === 'boost') {
    rr(ctx, cx - 20, cy - 12, 40, 30, 4, '#2a2019', 3);
    ctx.fillStyle = '#c9a24a';
    ctx.fillRect(cx - 20, cy - 2, 40, 4);
    ctx.strokeStyle = '#2a2019';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 7, cy - 12);
    ctx.quadraticCurveTo(cx, cy - 22, cx + 7, cy - 12);
    ctx.stroke();
    ctx.strokeStyle = '#ffc23d';
    ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(cx - 34, cy - 8 + i * 9);
      ctx.lineTo(cx - 24, cy - 8 + i * 9);
      ctx.stroke();
    }
  } else {
    // rolled newspaper
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.35);
    rr(ctx, -26, -14, 52, 28, 3, '#efe9dc', 3);
    ctx.fillStyle = '#2b2f3a';
    ctx.font = 'bold 9px Arial';
    ctx.fillText('AKHBAR', 0, -6);
    ctx.strokeStyle = '#8d8577';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-22, 1 + i * 4);
      ctx.lineTo(22, 1 + i * 4);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawNewspaper(ctx, W, H) {
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate(0.2);
  poly(
    ctx,
    [
      [-24, -16],
      [24, -20],
      [22, 18],
      [-22, 16],
    ],
    '#efe9dc',
    2.5
  );
  ctx.strokeStyle = '#8d8577';
  ctx.lineWidth = 1.6;
  for (let i = -8; i <= 10; i += 5) {
    ctx.beginPath();
    ctx.moveTo(-18, i);
    ctx.lineTo(18, i);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- background

function drawSky(ctx, W, H) {
  // Golden hour: cool blue overhead falling into a hot, hazy horizon.
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#2d7cc0');
  g.addColorStop(0.3, '#6ea8d0');
  g.addColorStop(0.58, '#b9c9c6');
  g.addColorStop(0.8, '#f0bd7c');
  g.addColorStop(1, '#ffdda6');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // soft cumulus, warm-lit on their left flanks
  for (let i = 0; i < 11; i++) {
    const cxp = ((i * 213) % (W + 200)) - 100;
    const cyp = 30 + ((i * 97) % Math.round(H * 0.45));
    const rx = 70 + (i % 4) * 34;
    const ry = 15 + (i % 3) * 7;
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.ellipse(cxp, cyp, rx, ry, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,232,190,0.3)';
    ctx.beginPath();
    ctx.ellipse(cxp - rx * 0.3, cyp - ry * 0.4, rx * 0.55, ry * 0.8, 0, 0, TAU);
    ctx.fill();
  }

  // the low sun, sitting off the left shoulder of Parliament
  const sx = W * 0.13;
  const sy = H * 0.6;
  const sg = ctx.createRadialGradient(sx, sy, 6, sx, sy, W * 0.42);
  sg.addColorStop(0, 'rgba(255,252,236,0.98)');
  sg.addColorStop(0.12, 'rgba(255,236,180,0.8)');
  sg.addColorStop(0.4, 'rgba(255,198,110,0.35)');
  sg.addColorStop(1, 'rgba(255,180,90,0)');
  ctx.fillStyle = sg;
  ctx.fillRect(0, 0, W, H);
  ell(ctx, sx, sy, 44, 44, 'rgba(255,255,246,0.95)', 0);

  // horizontal flare streak
  const fg = ctx.createLinearGradient(0, sy, W, sy);
  fg.addColorStop(0, 'rgba(255,226,164,0)');
  fg.addColorStop(0.13, 'rgba(255,240,200,0.5)');
  fg.addColorStop(0.55, 'rgba(255,214,150,0.12)');
  fg.addColorStop(1, 'rgba(255,214,150,0)');
  ctx.fillStyle = fg;
  ctx.fillRect(0, sy - 26, W, 52);
}

/** A tricolour on a pole, drawn at (x, y) with the flag hanging to the right. */
function tricolour(ctx, x, y, poleH, flagW = 56) {
  ctx.strokeStyle = '#e6d3ae';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - poleH);
  ctx.stroke();
  const fy = y - poleH + 4;
  const band = flagW * 0.21;
  ctx.fillStyle = '#ff9933';
  ctx.fillRect(x + 2, fy, flagW, band);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + 2, fy + band, flagW, band);
  ctx.fillStyle = '#138808';
  ctx.fillRect(x + 2, fy + band * 2, flagW, band);
  ctx.strokeStyle = '#000080';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(x + 2 + flagW / 2, fy + band * 1.5, band * 0.42, 0, TAU);
  ctx.stroke();
}

/**
 * Sansad Bhavan: the circular red-sandstone colonnade, lit from the left by a
 * low sun. The whole thing is parameterised on θ ∈ [0, π] sweeping the front
 * half of the drum, so columns crowd toward the edges the way a real cylinder
 * foreshortens, and both the base line and the cornice bow toward the viewer.
 */
function drawSkyline(ctx, W, H) {
  const cx = W / 2;
  const groundY = H - 24; // where the building meets its lawn
  // Radius stays modest so both ends of the drum sit inside the frame.
  const R = W * 0.29;
  const N = 74;

  const X = (t) => cx - R * Math.cos(t);
  const near = (t) => Math.sin(t);
  // Both the base line and the cornice bow toward the viewer — that bow is the
  // other half of the "cylinder" cue.
  const yBase = (t) => groundY - 86 + 34 * near(t);
  const colH = (t) => 116 + 34 * near(t);
  const yTop = (t) => yBase(t) - colH(t);

  // ---- plinth: the arcaded ground floor the colonnade sits on
  ctx.beginPath();
  ctx.moveTo(X(0), yBase(0));
  for (let i = 1; i <= N; i++) ctx.lineTo(X((i / N) * Math.PI), yBase((i / N) * Math.PI));
  ctx.lineTo(X(Math.PI), H);
  ctx.lineTo(X(0), H);
  ctx.closePath();
  ctx.fillStyle = P.stoneShade;
  ctx.fill();

  // arches around the plinth
  for (let i = 0; i < 22; i++) {
    const t = ((i + 0.5) / 22) * Math.PI;
    const n = near(t);
    if (n < 0.16) continue;
    const w = 15 * n + 2;
    const x = X(t);
    const y = yBase(t) + 34;
    ctx.fillStyle = P.stoneDeep;
    ctx.beginPath();
    ctx.moveTo(x - w, groundY);
    ctx.lineTo(x - w, y);
    ctx.quadraticCurveTo(x, y - w * 1.5, x + w, y);
    ctx.lineTo(x + w, groundY);
    ctx.closePath();
    ctx.fill();
  }

  // ---- the colonnade drum
  ctx.beginPath();
  ctx.moveTo(X(0), yTop(0));
  for (let i = 1; i <= N; i++) ctx.lineTo(X((i / N) * Math.PI), yTop((i / N) * Math.PI));
  for (let i = N; i >= 0; i--) ctx.lineTo(X((i / N) * Math.PI), yBase((i / N) * Math.PI));
  ctx.closePath();
  ctx.fillStyle = P.stone;
  ctx.fill();

  // recessed wall behind the columns — kept dark so the columns read as ribs
  // with real shadow between them rather than as fluting on a flat wall
  ctx.save();
  ctx.clip();
  ctx.fillStyle = P.stoneDeep;
  ctx.fillRect(0, 0, W, H);
  // the columns themselves
  for (let i = 0; i < 46; i++) {
    const t = ((i + 0.5) / 46) * Math.PI;
    const n = near(t);
    const w = Math.max(1.5, 11 * n);
    const x = X(t);
    const top = yTop(t) + 18;
    const bot = yBase(t) - 10;
    ctx.fillStyle = P.stoneLit;
    ctx.fillRect(x - w, top, w * 2, bot - top);
    ctx.fillStyle = 'rgba(120,60,28,0.35)';
    ctx.fillRect(x + w * 0.25, top, w * 0.75, bot - top);
    // capital + base
    ctx.fillStyle = P.cornice;
    ctx.fillRect(x - w * 1.5, top - 7, w * 3, 7);
    ctx.fillRect(x - w * 1.4, bot, w * 2.8, 6);
  }
  ctx.restore();

  // cornice ring above the columns
  ctx.beginPath();
  ctx.moveTo(X(0), yTop(0));
  for (let i = 1; i <= N; i++) ctx.lineTo(X((i / N) * Math.PI), yTop((i / N) * Math.PI));
  for (let i = N; i >= 0; i--) ctx.lineTo(X((i / N) * Math.PI), yTop((i / N) * Math.PI) - 20);
  ctx.closePath();
  ctx.fillStyle = P.cornice;
  ctx.fill();

  // parapet blocks around the roof
  for (let i = 0; i < 30; i++) {
    const t = ((i + 0.5) / 30) * Math.PI;
    const n = near(t);
    if (n < 0.12) continue;
    const w = 10 * n + 1.5;
    ctx.fillStyle = P.stoneLit;
    ctx.fillRect(X(t) - w, yTop(t) - 32, w * 2, 14);
  }

  // ---- second storey set back inside the ring
  const R2 = R * 0.6;
  const X2 = (t) => cx - R2 * Math.cos(t);
  const y2Base = (t) => yTop(t) - 24 + 12 * near(t);
  const y2Top = (t) => y2Base(t) - 54 - 12 * near(t);
  ctx.beginPath();
  ctx.moveTo(X2(0), y2Top(0));
  for (let i = 1; i <= N; i++) ctx.lineTo(X2((i / N) * Math.PI), y2Top((i / N) * Math.PI));
  for (let i = N; i >= 0; i--) ctx.lineTo(X2((i / N) * Math.PI), y2Base((i / N) * Math.PI));
  ctx.closePath();
  ctx.fillStyle = P.stone;
  ctx.fill();
  for (let i = 0; i < 40; i++) {
    const t = ((i + 0.5) / 40) * Math.PI;
    const n = near(t);
    if (n < 0.2) continue;
    ctx.fillStyle = 'rgba(255,224,168,0.5)';
    ctx.fillRect(X2(t) - 5 * n, y2Top(t) + 20, 10 * n, 22);
  }
  ctx.fillStyle = P.cornice;
  ctx.beginPath();
  ctx.moveTo(X2(0), y2Top(0));
  for (let i = 1; i <= N; i++) ctx.lineTo(X2((i / N) * Math.PI), y2Top((i / N) * Math.PI));
  for (let i = N; i >= 0; i--) ctx.lineTo(X2((i / N) * Math.PI), y2Top((i / N) * Math.PI) - 14);
  ctx.closePath();
  ctx.fill();

  // ---- central portico: the arched entrance everybody sprints out of
  const pW = R * 0.3;
  const pBase = groundY - 4;
  const pTop = yBase(Math.PI / 2) - 34;
  ctx.fillStyle = P.stoneLit;
  ctx.fillRect(cx - pW, pTop, pW * 2, pBase - pTop);
  ctx.fillStyle = P.cornice;
  ctx.fillRect(cx - pW - 12, pTop - 16, pW * 2 + 24, 18);
  for (const dx of [-0.62, 0, 0.62]) {
    const ax = cx + dx * pW;
    const aw = pW * 0.24;
    ctx.fillStyle = P.stoneDeep;
    ctx.beginPath();
    ctx.moveTo(ax - aw, pBase);
    ctx.lineTo(ax - aw, pTop + 58);
    ctx.quadraticCurveTo(ax, pTop + 18, ax + aw, pTop + 58);
    ctx.lineTo(ax + aw, pBase);
    ctx.closePath();
    ctx.fill();
  }
  // warm light spilling out of the middle arch
  const lg = ctx.createLinearGradient(0, pTop + 30, 0, pBase);
  lg.addColorStop(0, 'rgba(255,206,120,0.55)');
  lg.addColorStop(1, 'rgba(255,166,80,0.05)');
  ctx.fillStyle = lg;
  ctx.fillRect(cx - pW * 0.24, pTop + 24, pW * 0.48, pBase - pTop - 24);

  // ---- flags: one on the crown, two on the flanking lawns
  tricolour(ctx, cx + 2, y2Top(Math.PI / 2) - 10, 82, 54);
  tricolour(ctx, X(Math.PI * 0.16), yTop(Math.PI * 0.16) - 24, 74, 40);
  tricolour(ctx, X(Math.PI * 0.86), yTop(Math.PI * 0.86) - 24, 74, 40);

  // ---- sun-side lighting pass: hot on the left, cooling to shadow right
  const sun = ctx.createLinearGradient(0, 0, W, 0);
  sun.addColorStop(0, 'rgba(255,214,150,0.5)');
  sun.addColorStop(0.32, 'rgba(255,196,120,0.2)');
  sun.addColorStop(0.62, 'rgba(120,58,26,0.08)');
  sun.addColorStop(1, 'rgba(86,40,20,0.28)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, W, H);

  // ---- treeline hugging the base
  for (let i = 0; i < 22; i++) {
    const x = 40 + i * ((W - 80) / 21) + ((i * 53) % 30);
    const inner = Math.abs(x - cx) < R * 0.82;
    if (inner) continue;
    const r = 34 + ((i * 37) % 22);
    ell(ctx, x, H - 18, r, r * 0.72, '#3f5a2c', 0);
    ell(ctx, x - r * 0.35, H - 30, r * 0.6, r * 0.5, '#557636', 0);
  }
}

function drawDustBand(ctx, W, H) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(233,190,132,0)');
  g.addColorStop(1, 'rgba(233,190,132,0.85)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function drawFlagPole(ctx, W, H) {
  const x = W / 2;
  ctx.strokeStyle = '#7b6446';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(x, H);
  ctx.lineTo(x, 20);
  ctx.stroke();
  ctx.fillStyle = '#ff9933';
  ctx.fillRect(x + 3, 22, 62, 16);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + 3, 38, 62, 16);
  ctx.fillStyle = '#138808';
  ctx.fillRect(x + 3, 54, 62, 16);
  ink(ctx, 2);
  ctx.strokeRect(x + 3, 22, 62, 48);
}

function drawStreetLamp(ctx, W, H) {
  const x = W / 2;
  ctx.strokeStyle = '#3f3a33';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(x, H);
  ctx.lineTo(x, 40);
  ctx.quadraticCurveTo(x, 16, x + 46, 18);
  ctx.stroke();
  ell(ctx, x + 52, 24, 16, 10, '#ffe9a8', 3);
}

/** Roadside street-name board: "SANSAD MARG", exactly as it hangs in frame. */
function drawSansadSign(ctx, W, H, label = 'SANSAD MARG') {
  const x = W / 2;
  ctx.strokeStyle = '#6d6a63';
  ctx.lineWidth = 9;
  for (const dx of [-58, 58]) {
    ctx.beginPath();
    ctx.moveTo(x + dx, H);
    ctx.lineTo(x + dx, 96);
    ctx.stroke();
  }
  rr(ctx, x - 108, 26, 216, 70, 8, '#1f4f96', 4);
  rr(ctx, x - 98, 34, 196, 54, 5, '#1f4f96', 0);
  ctx.strokeStyle = '#f2f6ff';
  ctx.lineWidth = 3;
  ctx.strokeRect(x - 98, 34, 196, 54);
  signText(ctx, label, x, 62, 178, 30, '#ffffff');
}

/** Terracotta planter — the sandstone-and-shrub kerb dressing from the frame. */
function drawPlanter(ctx, W, H) {
  const x = W / 2;
  const base = H - 8;
  // shrub
  for (const [dx, dy, r] of [
    [-34, -96, 34],
    [8, -112, 38],
    [40, -92, 30],
    [0, -78, 34],
  ]) {
    ell(ctx, x + dx, base + dy, r, r * 0.82, '#3f6b2f', 3);
    ell(ctx, x + dx - r * 0.3, base + dy - r * 0.3, r * 0.5, r * 0.4, '#5d8f3f', 0);
  }
  // pot
  poly(
    ctx,
    [
      [x - 66, base - 62],
      [x + 66, base - 62],
      [x + 50, base],
      [x - 50, base],
    ],
    '#b0603a',
    3.5
  );
  rr(ctx, x - 74, base - 74, 148, 18, 4, '#c97448', 3.2);
  ctx.fillStyle = 'rgba(255,214,160,0.35)';
  ctx.fillRect(x - 60, base - 56, 24, 50);
}

function drawSpeedPuff(ctx, W, H) {
  const g = ctx.createRadialGradient(W / 2, H / 2, 2, W / 2, H / 2, W / 2);
  g.addColorStop(0, 'rgba(230,206,168,0.9)');
  g.addColorStop(1, 'rgba(230,206,168,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

// -------------------------------------------------------------------- HUD art
// The reference HUD leans on chunky glossy icons: pause + level crest at top
// left, star/coin/high-score at top right, power-up tray bottom left.

function star(ctx, cx, cy, rOuter, rInner, fill, outline = '#8a5f14', lw = 4) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? rInner : rOuter;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = lw;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

function drawHudPause(ctx, W, H) {
  rr(ctx, 6, 10, W - 12, H - 14, 18, '#1b3560', 0);
  rr(ctx, 6, 4, W - 12, H - 14, 18, '#3c6bb4', 0);
  rr(ctx, 14, 12, W - 28, (H - 14) * 0.45, 12, 'rgba(255,255,255,0.22)', 0);
  ctx.fillStyle = '#ffffff';
  const bw = W * 0.13;
  ctx.fillRect(W / 2 - bw * 1.9, H * 0.28, bw, H * 0.42);
  ctx.fillRect(W / 2 + bw * 0.9, H * 0.28, bw, H * 0.42);
}

/** Tiny circular-Parliament crest used by the level counter. */
function drawHudCrest(ctx, W, H) {
  const cx = W / 2;
  const base = H * 0.8;
  ctx.fillStyle = '#d9dde6';
  ctx.beginPath();
  ctx.ellipse(cx, base, W * 0.4, H * 0.3, 0, Math.PI, TAU);
  ctx.fill();
  ctx.fillRect(cx - W * 0.4, base - 2, W * 0.8, H * 0.16);
  ctx.fillStyle = '#8e97a8';
  for (let i = 0; i < 7; i++) ctx.fillRect(cx - W * 0.33 + i * W * 0.1, base - H * 0.2, W * 0.045, H * 0.2);
  ctx.fillStyle = '#d9dde6';
  ctx.beginPath();
  ctx.ellipse(cx, base - H * 0.26, W * 0.16, H * 0.16, 0, Math.PI, TAU);
  ctx.fill();
  ctx.fillRect(cx - 1.5, base - H * 0.56, 3, H * 0.14);
}

function drawHudStar(ctx, W, H) {
  const g = ctx.createRadialGradient(W / 2, H / 2, 4, W / 2, H / 2, W / 2);
  g.addColorStop(0, 'rgba(255,214,110,0.5)');
  g.addColorStop(1, 'rgba(255,196,80,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  star(ctx, W / 2, H / 2 + 2, W * 0.42, W * 0.18, P.gold, '#7d5410', 5);
  star(ctx, W / 2 - W * 0.05, H / 2 - H * 0.06, W * 0.24, W * 0.1, '#ffeeae', null);
}

function drawHudCoin(ctx, W, H) {
  ell(ctx, W / 2, H / 2 + 3, W * 0.42, H * 0.42, P.goldDeep, 0);
  ell(ctx, W / 2, H / 2, W * 0.42, H * 0.42, P.gold, 4);
  ell(ctx, W / 2, H / 2, W * 0.3, H * 0.3, P.goldLit, 3);
  ctx.fillStyle = '#8a5f14';
  ctx.font = `bold ${Math.round(H * 0.42)}px Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('₹', W / 2, H / 2 + 1);
  ctx.textBaseline = 'alphabetic';
}

/** Ravi's mug in a rounded tile — the avatar on the high-score badge. */
function drawHudAvatar(ctx, W, H) {
  rr(ctx, 3, 3, W - 6, H - 6, 16, '#ff8a1f', 4);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(3 + 16, 3);
  ctx.arcTo(W - 3, 3, W - 3, H - 3, 16);
  ctx.arcTo(W - 3, H - 3, 3, H - 3, 16);
  ctx.arcTo(3, H - 3, 3, 3, 16);
  ctx.arcTo(3, 3, W - 3, 3, 16);
  ctx.closePath();
  ctx.clip();
  const cx = W / 2;
  const cy = H * 0.56;
  const r = W * 0.3;
  // shoulders in the white kurta
  ell(ctx, cx, H + r * 0.5, r * 1.5, r * 1.1, P.kurta, 3);
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.5, H);
  ctx.lineTo(cx - r * 0.2, H - r * 0.9);
  ctx.lineTo(cx + r * 0.2, H - r * 0.9);
  ctx.lineTo(cx + r * 0.5, H);
  ctx.closePath();
  ctx.fillStyle = P.scarf;
  ctx.fill();
  // head
  ell(ctx, cx, cy, r, r * 1.1, P.skin, 3.5);
  ctx.beginPath();
  ctx.moveTo(cx - r, cy);
  ctx.quadraticCurveTo(cx - r, cy - r * 1.5, cx, cy - r * 1.45);
  ctx.quadraticCurveTo(cx + r, cy - r * 1.5, cx + r, cy);
  ctx.quadraticCurveTo(cx + r * 0.4, cy - r * 0.5, cx - r * 0.4, cy - r * 0.5);
  ctx.closePath();
  ctx.fillStyle = P.hair;
  ctx.fill();
  ctx.strokeStyle = '#241a12';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.42, cy, r * 0.3, r * 0.28, 0, 0, TAU);
  ctx.ellipse(cx + r * 0.42, cy, r * 0.3, r * 0.28, 0, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.45, cy + r * 0.5);
  ctx.quadraticCurveTo(cx, cy + r * 0.72, cx + r * 0.45, cy + r * 0.5);
  ctx.lineWidth = 5;
  ctx.strokeStyle = P.hair;
  ctx.stroke();
  ctx.restore();
}

/** Bottom-left tray slot: glossy dark tile behind a power-up glyph. */
function drawTraySlot(ctx, W, H) {
  rr(ctx, 4, 8, W - 8, H - 12, 18, 'rgba(10,8,6,0.55)', 0);
  rr(ctx, 4, 4, W - 8, H - 12, 18, 'rgba(26,20,15,0.88)', 0);
  rr(ctx, 12, 10, W - 24, (H - 12) * 0.42, 12, 'rgba(255,255,255,0.12)', 0);
  ctx.strokeStyle = 'rgba(255,205,130,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(22, 4);
  ctx.arcTo(W - 4, 4, W - 4, H - 8, 18);
  ctx.arcTo(W - 4, H - 8, 4, H - 8, 18);
  ctx.arcTo(4, H - 8, 4, 4, 18);
  ctx.arcTo(4, 4, W - 4, 4, 18);
  ctx.closePath();
  ctx.stroke();
}

/** Additive sun bloom parked near the horizon. */
function drawSunFlare(ctx, W, H) {
  const g = ctx.createRadialGradient(W / 2, H / 2, 4, W / 2, H / 2, W / 2);
  g.addColorStop(0, 'rgba(255,248,224,0.95)');
  g.addColorStop(0.18, 'rgba(255,224,160,0.55)');
  g.addColorStop(0.48, 'rgba(255,186,96,0.2)');
  g.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

// --------------------------------------------------------------------- build

export function buildTextures(scene) {
  const CW = 230;
  const CH = 310;

  // Ravi: 8-frame run cycle plus one-off poses.
  for (let i = 0; i < 8; i++) {
    const { t, ctx } = tex(scene, `ravi_run_${i}`, CW, CH);
    drawRavi(ctx, CW, CH, 'run', i / 8);
    t.refresh();
  }
  for (const pose of ['jump', 'fall', 'slide', 'stumble', 'idle']) {
    const { t, ctx } = tex(scene, `ravi_${pose}`, CW, CH);
    drawRavi(ctx, CW, CH, pose, 0.25);
    t.refresh();
  }

  // Reporter: 6-frame run and a lunge.
  const RW = 250;
  const RH = 300;
  for (let i = 0; i < 6; i++) {
    const { t, ctx } = tex(scene, `rep_run_${i}`, RW, RH);
    drawReporter(ctx, RW, RH, 'run', i / 6);
    t.refresh();
  }
  {
    const { t, ctx } = tex(scene, 'rep_lunge', RW, RH);
    drawReporter(ctx, RW, RH, 'lunge', 0.25);
    t.refresh();
  }

  // Cameraman: third in the chase line, his own 6-frame cycle.
  for (let i = 0; i < 6; i++) {
    const { t, ctx } = tex(scene, `cam_run_${i}`, RW, RH);
    drawCameraman(ctx, RW, RH, i / 6);
    t.refresh();
  }

  // Obstacles. The signed ones get one texture per slogan.
  const signed = [
    ['obs_cart', 230, 200, drawCart, SIGN_CART],
    ['obs_barricade', 240, 130, drawBarricade, SIGN_BARRICADE],
    ['obs_barrier', 240, 200, drawBarrier, SIGN_BARRIER],
  ];
  for (const [key, w, h, fn, labels] of signed) {
    labels.forEach((label, i) => {
      const { t, ctx } = tex(scene, `${key}_${i}`, w, h);
      fn(ctx, w, h, label);
      t.refresh();
    });
  }
  const plain = [
    ['obs_cow', 240, 190, drawCow],
    ['obs_rickshaw', 220, 200, drawRickshaw],
    ['obs_banner', 380, 170, drawBanner],
  ];
  for (const [key, w, h, fn] of plain) {
    const { t, ctx } = tex(scene, key, w, h);
    fn(ctx, w, h);
    t.refresh();
  }

  // Star-medallion spin: 8 frames of horizontal squeeze.
  for (let i = 0; i < 8; i++) {
    const { t, ctx } = tex(scene, `medal_${i}`, 128, 128);
    drawMedallion(ctx, 128, 128, Math.abs(Math.cos((i / 8) * Math.PI)));
    t.refresh();
  }

  for (const kind of ['shield', 'boost', 'bomb']) {
    const { t, ctx } = tex(scene, `pu_${kind}`, 100, 100);
    drawPowerup(ctx, 100, 100, kind);
    t.refresh();
  }

  {
    const { t, ctx } = tex(scene, 'newspaper', 60, 50);
    drawNewspaper(ctx, 60, 50);
    t.refresh();
  }
  {
    const { t, ctx } = tex(scene, 'puff', 96, 96);
    drawSpeedPuff(ctx, 96, 96);
    t.refresh();
  }
  {
    const { t, ctx } = tex(scene, 'bg_sky', 960, 560);
    drawSky(ctx, 960, 560);
    t.refresh();
  }
  {
    const { t, ctx } = tex(scene, 'bg_skyline', 1560, 520);
    drawSkyline(ctx, 1560, 520);
    t.refresh();
  }
  {
    const { t, ctx } = tex(scene, 'bg_dust', 960, 120);
    drawDustBand(ctx, 960, 120);
    t.refresh();
  }
  {
    const { t, ctx } = tex(scene, 'sunflare', 512, 512);
    drawSunFlare(ctx, 512, 512);
    t.refresh();
  }
  {
    const { t, ctx } = tex(scene, 'deco_flag', 160, 240);
    drawFlagPole(ctx, 160, 240);
    t.refresh();
  }
  {
    const { t, ctx } = tex(scene, 'deco_lamp', 160, 240);
    drawStreetLamp(ctx, 160, 240);
    t.refresh();
  }
  {
    const { t, ctx } = tex(scene, 'deco_sign', 260, 260);
    drawSansadSign(ctx, 260, 260);
    t.refresh();
  }
  {
    const { t, ctx } = tex(scene, 'deco_planter', 200, 200);
    drawPlanter(ctx, 200, 200);
    t.refresh();
  }

  // ---- HUD chrome
  {
    const { t, ctx } = tex(scene, 'hud_pause', 96, 100);
    drawHudPause(ctx, 96, 100);
    t.refresh();
  }
  {
    const { t, ctx } = tex(scene, 'hud_crest', 56, 56);
    drawHudCrest(ctx, 56, 56);
    t.refresh();
  }
  {
    const { t, ctx } = tex(scene, 'hud_star', 92, 92);
    drawHudStar(ctx, 92, 92);
    t.refresh();
  }
  {
    const { t, ctx } = tex(scene, 'hud_coin', 68, 68);
    drawHudCoin(ctx, 68, 68);
    t.refresh();
  }
  {
    const { t, ctx } = tex(scene, 'hud_avatar', 96, 96);
    drawHudAvatar(ctx, 96, 96);
    t.refresh();
  }
  {
    const { t, ctx } = tex(scene, 'hud_slot', 108, 112);
    drawTraySlot(ctx, 108, 112);
    t.refresh();
  }

  // A 1x1 white pixel for flashes and bars.
  {
    const { t, ctx } = tex(scene, 'px', 4, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 4, 4);
    t.refresh();
  }
}

export { drawRavi, drawReporter, drawCameraman, P as PALETTE };
