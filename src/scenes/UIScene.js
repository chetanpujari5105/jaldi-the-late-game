import * as C from '../config.js';
import { audio } from '../audio.js';
import { store } from '../store.js';
import { makeButton, FONT_UI, FONT_TITLE } from '../ui.js';

// HUD geometry, straight off the reference frame: pause + level counter top
// left, score / coins / high-score stacked top right, power-up tray bottom left.
const PAD = 22;
const RIGHT = C.GAME_W - PAD;
const PILL_H = 64;
const TRAY_SLOT = 104;

export default class UIScene extends Phaser.Scene {
  constructor() {
    super('UI');
  }

  create() {
    audio.attach(this);
    this.game_ = this.scene.get('Game');
    this.paused = false;
    this.best = store.get().best;

    this.buildTopLeft();
    this.buildTopRight();
    this.buildTray();

    this.overlay = null;
  }

  // ------------------------------------------------------------- top left

  buildTopLeft() {
    this.pauseBtn = this.add
      .image(PAD, PAD, 'hud_pause')
      .setOrigin(0, 0)
      .setDisplaySize(76, 80)
      .setDepth(4)
      .setInteractive({ useHandCursor: true });
    this.pauseBtn.on('pointerdown', () => this.togglePause());
    this.pauseBtn.on('pointerover', () => this.pauseBtn.setAlpha(0.85));
    this.pauseBtn.on('pointerout', () => this.pauseBtn.setAlpha(1));

    // level counter — Parliament crest + "2/5"
    const x = PAD + 92;
    const chip = this.add.graphics().setDepth(2);
    chip.fillStyle(0x0d0806, 0.62).fillRoundedRect(x, PAD + 6, 150, PILL_H, 18);
    chip.lineStyle(2, 0xffcd82, 0.35).strokeRoundedRect(x, PAD + 6, 150, PILL_H, 18);
    this.add.image(x + 38, PAD + 6 + PILL_H / 2, 'hud_crest').setDisplaySize(46, 46).setDepth(3);
    this.levelT = this.add
      .text(x + 68, PAD + 6 + PILL_H / 2, '1/5', {
        fontFamily: FONT_TITLE,
        fontSize: '38px',
        color: '#ffffff',
      })
      .setOrigin(0, 0.5)
      .setDepth(3);
    this.levelT.setShadow(0, 3, 'rgba(0,0,0,0.65)', 4);

    // press-proximity meter tucked under the chips, on its own plate so the
    // label survives against a bright sky
    this.heatBg = this.add.graphics().setDepth(2);
    this.heatBg.fillStyle(0x0d0806, 0.55).fillRoundedRect(PAD - 2, PAD + 82, 254, 52, 16);
    this.heatBg.fillStyle(0x2a1a12, 0.95).fillRoundedRect(PAD + 10, PAD + 110, 232, 14, 7);
    this.add
      .text(PAD + 12, PAD + 90, 'PRESS PROXIMITY', {
        fontFamily: FONT_UI,
        fontSize: '14px',
        color: '#ffd9a8',
        fontStyle: 'bold',
      })
      .setDepth(3);
    this.heatFill = this.add.graphics().setDepth(3);
  }

  // ------------------------------------------------------------ top right

  buildTopRight() {
    // ---- score pill: multiplier, star, score
    this.scorePill = this.add.graphics().setDepth(2);
    this.multText = this.add
      .text(0, PAD + 6 + PILL_H / 2, 'x1', {
        fontFamily: FONT_TITLE,
        fontSize: '38px',
        color: '#ffc93c',
      })
      .setOrigin(0, 0.5)
      .setDepth(3);
    this.starIcon = this.add
      .image(0, PAD + 6 + PILL_H / 2, 'hud_star')
      .setDisplaySize(52, 52)
      .setDepth(3);
    this.scoreT = this.add
      .text(RIGHT - 18, PAD + 6 + PILL_H / 2, '0', {
        fontFamily: FONT_TITLE,
        fontSize: '44px',
        color: '#ffffff',
      })
      .setOrigin(1, 0.5)
      .setDepth(3);
    this.scoreT.setShadow(0, 3, 'rgba(0,0,0,0.7)', 4);

    // ---- coin pill
    const cy = PAD + 6 + PILL_H + 12 + 26;
    this.coinPill = this.add.graphics().setDepth(2);
    this.coinT = this.add
      .text(RIGHT - 58, cy, '0', { fontFamily: FONT_TITLE, fontSize: '36px', color: '#ffffff' })
      .setOrigin(1, 0.5)
      .setDepth(3);
    this.coinIcon = this.add
      .image(RIGHT - 28, cy, 'hud_coin')
      .setDisplaySize(44, 44)
      .setDepth(3);

    // ---- high-score badge
    const by = cy + 34;
    const bw = 150;
    const bh = 168;
    const bx = RIGHT - bw;
    const badge = this.add.graphics().setDepth(2);
    badge.fillStyle(0x0d0806, 0.62).fillRoundedRect(bx, by, bw, bh, 20);
    badge.lineStyle(2, 0xffcd82, 0.35).strokeRoundedRect(bx, by, bw, bh, 20);
    this.add
      .text(bx + bw / 2, by + 18, 'HIGH\nSCORE', {
        fontFamily: FONT_UI,
        fontSize: '19px',
        color: '#ffc93c',
        fontStyle: 'bold',
        align: 'center',
        lineSpacing: -2,
      })
      .setOrigin(0.5, 0)
      .setDepth(3);
    this.add.image(bx + bw / 2, by + 96, 'hud_avatar').setDisplaySize(66, 66).setDepth(3);
    this.bestT = this.add
      .text(bx + bw / 2, by + bh - 24, String(this.best), {
        fontFamily: FONT_TITLE,
        fontSize: '30px',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(3);
  }

  /** Right-aligned pill sized to whatever is sitting inside it this frame. */
  drawPill(g, rightX, y, w, h, accent) {
    g.clear();
    g.fillStyle(0x0d0806, 0.62).fillRoundedRect(rightX - w, y, w, h, h / 2);
    g.lineStyle(2, accent, 0.4).strokeRoundedRect(rightX - w, y, w, h, h / 2);
  }

  // --------------------------------------------------------------- tray

  buildTray() {
    this.slots = [];
    for (let i = 0; i < 3; i++) {
      const c = this.add.container(PAD + 6 + i * TRAY_SLOT, C.GAME_H - 128).setDepth(4);
      const bg = this.add.image(0, 0, 'hud_slot').setDisplaySize(94, 98);
      const icon = this.add.image(0, -4, 'pu_shield').setDisplaySize(58, 58);
      const badge = this.add.graphics();
      badge.fillStyle(0x0d0806, 0.92).fillCircle(32, 34, 19);
      badge.lineStyle(2.5, 0xffcd82, 0.8).strokeCircle(32, 34, 19);
      const count = this.add
        .text(32, 34, '', { fontFamily: FONT_TITLE, fontSize: '22px', color: '#ffffff' })
        .setOrigin(0.5);
      c.add([bg, icon, badge, count]);
      c.setAlpha(0);
      c.icon = icon;
      c.count = count;
      this.slots.push(c);
    }
  }

  /** Everything currently ticking down, in tray order. */
  trayItems(g) {
    const items = [];
    if (g.power.key === 'shield' || g.power.key === 'boost') {
      items.push({ kind: g.power.key, n: Math.ceil(g.power.time) });
    }
    if (g.stunTimer > 0) items.push({ kind: 'bomb', n: Math.ceil(g.stunTimer) });
    return items;
  }

  // -------------------------------------------------------------- update

  update() {
    const g = this.game_;
    if (!g || !g.scene.isActive()) return;

    // ---- score pill
    this.scoreT.setText(String(g.score));
    this.multText.setText(`x${g.mult}`);
    const inner = 26 + this.multText.width + 8 + 52 + 10 + this.scoreT.width + 18;
    const w = Math.max(230, inner);
    this.drawPill(this.scorePill, RIGHT, PAD + 6, w, PILL_H, 0xffc93c);
    this.multText.x = RIGHT - w + 22;
    this.starIcon.x = this.multText.x + this.multText.width + 32;
    this.multText.setScale(g.mult > 1 ? 1 : 0.86);
    this.starIcon.setAngle(g.mult > 1 ? Math.sin(g.elapsed * 6) * 8 : 0);

    // ---- coin pill
    this.coinT.setText(String(g.coins));
    const cw = Math.max(140, this.coinT.width + 110);
    this.drawPill(this.coinPill, RIGHT, this.coinT.y - 28, cw, 56, 0xffc93c);

    // ---- level counter
    this.levelT.setText(`${g.level}/${C.LEVELS_PER_SESSION}`);

    // ---- live high score: beat it mid-run and the badge tracks you
    if (g.score > this.best) {
      this.best = g.score;
      this.bestT.setText(String(this.best)).setColor('#ffc93c');
    }

    // ---- press proximity
    const t = Phaser.Math.Clamp(g.heat / C.HEAT_MAX, 0, 1);
    this.heatFill.clear();
    const col = t < 0.4 ? 0x53d6a0 : t < 0.75 ? 0xffc23d : 0xe5342a;
    this.heatFill.fillStyle(col, 1).fillRoundedRect(PAD + 12, PAD + 112, Math.max(4, 228 * t), 10, 5);
    this.heatFill.setAlpha(t > 0.8 ? 0.55 + Math.sin(g.elapsed * 12) * 0.45 : 1);

    // ---- power-up tray
    const items = this.trayItems(g);
    this.slots.forEach((slot, i) => {
      const item = items[i];
      if (!item) {
        if (slot.alpha > 0) slot.setAlpha(0);
        return;
      }
      if (slot.alpha < 1) slot.setAlpha(1);
      slot.icon.setTexture(`pu_${item.kind}`);
      slot.count.setText(String(item.n));
      slot.setScale(item.n <= 1 ? 0.94 + Math.sin(g.elapsed * 14) * 0.05 : 1);
    });
  }

  // --------------------------------------------------------------- pause

  togglePause() {
    if (this.game_.over) return;
    this.paused ? this.resumeGame() : this.pauseGame();
  }

  pauseGame() {
    this.paused = true;
    this.scene.pause('Game');
    audio.ui();
    const cx = C.GAME_W / 2;

    const o = this.add.container(0, 0).setDepth(900);
    const bg = this.add.rectangle(cx, C.GAME_H / 2, C.GAME_W, C.GAME_H, 0x0d0806, 0.88);
    const shade = this.add.graphics();
    shade.fillStyle(0x000000, 0.5).fillRoundedRect(cx - 300, 380, 600, 520, 26);
    shade.lineStyle(3, 0xff8a1f, 0.7).strokeRoundedRect(cx - 300, 380, 600, 520, 26);

    // reporter silhouette
    const sil = this.add.image(cx, 560, 'rep_run_0').setScale(0.62).setTint(0x120b06).setAlpha(0.9);

    const title = this.add
      .text(cx, 690, 'MAUN VRAT MODE', {
        fontFamily: FONT_TITLE,
        fontSize: '54px',
        color: '#ff8a1f',
      })
      .setOrigin(0.5);
    const sub = this.add
      .text(cx, 736, 'No comments. No questions. Just breathing.', {
        fontFamily: FONT_UI,
        fontSize: '20px',
        color: '#e9d6bd',
      })
      .setOrigin(0.5);

    const resume = makeButton(this, cx, 800, 300, 74, 'RESUME RUN', () => this.resumeGame());
    const quit = makeButton(this, cx, 880, 300, 62, 'GIVE INTERVIEW (QUIT)', () => this.quit(), {
      fill: 0x3a3128,
      size: 20,
    });
    const mute = this.add
      .text(cx + 250, 430, audio.muted ? '🔇' : '🔊', { fontSize: '34px' })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    mute.on('pointerdown', () => {
      const next = !audio.muted;
      audio.setMuted(next);
      store.setMuted(next);
      mute.setText(next ? '🔇' : '🔊');
    });

    o.add([bg, shade, sil, title, sub, resume, quit, mute]);
    this.overlay = o;
  }

  resumeGame() {
    this.paused = false;
    if (this.overlay) {
      this.overlay.destroy(true);
      this.overlay = null;
    }
    this.scene.resume('Game');
    audio.ui();
  }

  quit() {
    const g = this.game_;
    const stats = { score: g.score, meters: g.meters, coins: g.coins };
    if (this.overlay) {
      this.overlay.destroy(true);
      this.overlay = null;
    }
    this.paused = false;
    audio.stopMusic();
    this.scene.stop('Game');
    this.scene.start('GameOver', stats); // starting from here also stops this scene
  }
}
