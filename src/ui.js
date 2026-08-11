// Shared chrome: buttons, panels, poster crop.

export const FONT_TITLE = 'Impact, "Arial Black", Haettenschweiler, sans-serif';
export const FONT_UI = 'Arial, Helvetica, sans-serif';
export const FONT_QUOTE = 'Georgia, "Times New Roman", serif';

export function makeButton(scene, x, y, w, h, label, onClick, opts = {}) {
  const {
    fill = 0xe50914,
    text = '#ffffff',
    size = 34,
    stroke = 0x000000,
    radius = 14,
  } = opts;

  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  g.fillStyle(stroke, 0.55).fillRoundedRect(-w / 2 + 4, -h / 2 + 6, w, h, radius);
  g.fillStyle(fill, 1).fillRoundedRect(-w / 2, -h / 2, w, h, radius);
  g.lineStyle(3, 0xffffff, 0.22).strokeRoundedRect(-w / 2, -h / 2, w, h, radius);
  const t = scene.add
    .text(0, 0, label, { fontFamily: FONT_UI, fontSize: `${size}px`, color: text, fontStyle: 'bold' })
    .setOrigin(0.5);
  c.add([g, t]);
  c.setSize(w, h);
  c.setInteractive(new Phaser.Geom.Rectangle(-w / 2, -h / 2, w, h), Phaser.Geom.Rectangle.Contains);
  c.on('pointerover', () => c.setScale(1.04));
  c.on('pointerout', () => c.setScale(1));
  c.on('pointerdown', () => {
    c.setScale(0.96);
    scene.time.delayedCall(70, () => c.setScale(1));
    onClick();
  });
  c.label = t;
  return c;
}

/** Crops the mock-HUD chrome off the concept poster and returns a texture key. */
export function makePosterTexture(scene, key, outW, outH) {
  if (scene.textures.exists(key)) return key;
  const src = scene.textures.get('poster').getSourceImage();
  const t = scene.textures.createCanvas(key, outW, outH);
  const ctx = t.getContext();
  const sx = Math.round(src.width * 0.115);
  const sy = Math.round(src.height * 0.26);
  const sw = Math.round(src.width * 0.885) - sx;
  const sh = Math.min(src.height - sy, Math.round(sw * (outH / outW)));
  ctx.drawImage(src, sx, sy, sw, sh, 0, 0, outW, outH);

  const g = ctx.createLinearGradient(0, 0, 0, outH);
  g.addColorStop(0, 'rgba(14,7,4,0.96)');
  g.addColorStop(0.22, 'rgba(14,7,4,0.28)');
  g.addColorStop(0.62, 'rgba(14,7,4,0.12)');
  g.addColorStop(1, 'rgba(14,7,4,0.98)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, outW, outH);
  t.refresh();
  return key;
}

export function panel(scene, x, y, w, h, alpha = 0.82) {
  const g = scene.add.graphics();
  g.fillStyle(0x0d0806, alpha).fillRoundedRect(x - w / 2, y - h / 2, w, h, 22);
  g.lineStyle(3, 0xff8a1f, 0.65).strokeRoundedRect(x - w / 2, y - h / 2, w, h, 22);
  return g;
}
