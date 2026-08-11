// Instagram-Story sized share card (1080x1920) rendered on a plain canvas so
// it can be downloaded or handed to the Web Share API.

import { CREATOR_HANDLE } from './config.js';

const W = 1080;
const H = 1920;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * @param {{score:number, meters:number, coins:number, best:number, quote:string}} s
 * @param {HTMLImageElement|HTMLCanvasElement|null} hero  poster art, optional
 */
export function buildShareCard(s, hero) {
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d');

  // backdrop
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#241109');
  g.addColorStop(0.5, '#4a1f0c');
  g.addColorStop(1, '#120a06');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  if (hero) {
    ctx.save();
    ctx.globalAlpha = 0.9;
    // crop out the mock HUD in the source art, keep the chase
    const sw = hero.width;
    const sh = hero.height;
    const sx = sw * 0.12;
    const sy = sh * 0.26;
    const cw = sw * 0.88 - sx;
    const ch = cw * (1120 / 1080);
    ctx.drawImage(hero, sx, sy, cw, Math.min(ch, sh - sy), 0, 300, W, 1120);
    ctx.restore();
    const fade = ctx.createLinearGradient(0, 300, 0, 1420);
    fade.addColorStop(0, 'rgba(20,10,5,0.95)');
    fade.addColorStop(0.25, 'rgba(20,10,5,0.15)');
    fade.addColorStop(0.75, 'rgba(20,10,5,0.35)');
    fade.addColorStop(1, 'rgba(18,10,6,1)');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 300, W, 1120);
  }

  ctx.textAlign = 'center';

  // title
  ctx.fillStyle = '#e50914';
  ctx.font = 'bold 118px Impact, "Arial Black", sans-serif';
  ctx.fillText('JALDI THE LATE', W / 2, 210);
  ctx.fillStyle = 'rgba(255,236,206,0.8)';
  ctx.font = '30px Georgia, serif';
  ctx.fillText('Run, Ravi, Run.', W / 2, 258);

  // score slab
  roundRect(ctx, 90, 1170, W - 180, 330, 34);
  ctx.fillStyle = 'rgba(10,6,4,0.82)';
  ctx.fill();
  ctx.strokeStyle = '#ff8a1f';
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = '#ffd479';
  ctx.font = 'bold 40px Arial, sans-serif';
  ctx.fillText('I OUTRAN THE PRESS FOR', W / 2, 1245);
  ctx.fillStyle = '#fff6e2';
  ctx.font = 'bold 168px Impact, "Arial Black", sans-serif';
  ctx.fillText(String(Math.round(s.meters)) + 'm', W / 2, 1400);

  ctx.font = 'bold 40px Arial, sans-serif';
  ctx.fillStyle = '#ffc93c';
  ctx.fillText(`₹ ${s.coins} PAISA   •   SCORE ${s.score}`, W / 2, 1465);

  // quote
  ctx.fillStyle = '#ffffff';
  ctx.font = 'italic 54px Georgia, serif';
  const quote = `“${s.quote}”`;
  const lines = wrap(ctx, quote, W - 200);
  lines.forEach((ln, i) => ctx.fillText(ln, W / 2, 1600 + i * 66));

  // footer
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = 'bold 34px Arial, sans-serif';
  ctx.fillText(`Beat me → play JALDI THE LATE   •   ${CREATOR_HANDLE}`, W / 2, 1840);

  return cv;
}

function wrap(ctx, text, maxW) {
  const words = text.split(' ');
  const out = [];
  let line = '';
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && line) {
      out.push(line);
      line = w;
    } else line = t;
  }
  if (line) out.push(line);
  return out;
}

export async function shareCard(canvas, filename = 'jaldi-the-late.png') {
  const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
  if (!blob) return 'failed';
  const file = new File([blob], filename, { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        files: [file],
        title: 'Jaldi The Late',
        text: 'I outran the reporters. Beat my score.',
      });
      return 'shared';
    } catch (e) {
      if (e && e.name === 'AbortError') return 'cancelled';
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'downloaded';
}
