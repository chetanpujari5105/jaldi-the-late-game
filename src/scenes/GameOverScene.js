import * as C from '../config.js';
import { audio } from '../audio.js';
import { store } from '../store.js';
import { buildShareCard, shareCard } from '../share.js';
import { makeButton, makePosterTexture, panel, FONT_TITLE, FONT_UI, FONT_QUOTE } from '../ui.js';

export default class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOver');
  }

  init(data) {
    this.stats = {
      score: Math.round(data.score || 0),
      meters: Math.round(data.meters || 0),
      coins: data.coins || 0,
    };
  }

  create() {
    audio.attach(this);
    const cx = C.GAME_W / 2;
    this.cameras.main.setBackgroundColor('#0d0806');
    this.cameras.main.fadeIn(300, 0, 0, 0);

    makePosterTexture(this, 'poster_crop', C.GAME_W, 980);
    this.add.image(cx, 240, 'poster_crop').setOrigin(0.5, 0).setAlpha(0.35);

    const result = store.submit(this.stats);
    this.quote = Phaser.Utils.Array.GetRandom(C.GAME_OVER_QUOTES);

    // ---- headline
    this.add
      .text(cx, 120, result.isBest ? 'NEW HIGH SCORE' : 'INTERVIEW GIVEN', {
        fontFamily: FONT_UI,
        fontSize: '22px',
        color: result.isBest ? '#ffc93c' : '#e8b98a',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const q = this.add
      .text(cx, 200, `“${this.quote}”`, {
        fontFamily: FONT_QUOTE,
        fontSize: '46px',
        color: '#ffffff',
        fontStyle: 'italic',
        align: 'center',
        wordWrap: { width: C.GAME_W - 90 },
      })
      .setOrigin(0.5);
    q.setShadow(0, 5, 'rgba(0,0,0,0.9)', 10);

    // ---- score panel
    panel(this, cx, 500, 600, 300);
    this.add
      .text(cx, 400, String(this.stats.score), {
        fontFamily: FONT_TITLE,
        fontSize: '120px',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    this.add
      .text(cx, 472, 'SCORE', { fontFamily: FONT_UI, fontSize: '20px', color: '#e9c9a8' })
      .setOrigin(0.5);
    this.add
      .text(cx - 130, 545, `${this.stats.meters} m`, {
        fontFamily: FONT_TITLE,
        fontSize: '44px',
        color: '#ffd9a8',
      })
      .setOrigin(0.5);
    this.add
      .text(cx - 130, 585, 'OUTRUN', { fontFamily: FONT_UI, fontSize: '16px', color: '#bda88d' })
      .setOrigin(0.5);
    this.add
      .text(cx + 130, 545, `₹ ${this.stats.coins}`, {
        fontFamily: FONT_TITLE,
        fontSize: '44px',
        color: '#ffc93c',
      })
      .setOrigin(0.5);
    this.add
      .text(cx + 130, 585, 'PAISA', { fontFamily: FONT_UI, fontSize: '16px', color: '#bda88d' })
      .setOrigin(0.5);
    this.add
      .text(cx, 622, `BEST  ${result.best}`, {
        fontFamily: FONT_UI,
        fontSize: '22px',
        color: '#e9d6bd',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    // ---- local leaderboard
    const rows = result.board
      .map((e, i) => `${i + 1}.  ${String(e.score).padStart(5, ' ')}   ${Math.round(e.meters)}m   ₹${e.coins}`)
      .join('\n');
    this.add
      .text(cx, 700, 'TOP 5 RUNS', { fontFamily: FONT_UI, fontSize: '17px', color: '#bda88d' })
      .setOrigin(0.5);
    this.add
      .text(cx, 780, rows, {
        fontFamily: 'Menlo, Consolas, monospace',
        fontSize: '20px',
        color: '#e9d6bd',
        align: 'center',
        lineSpacing: 6,
      })
      .setOrigin(0.5);

    // ---- buttons
    makeButton(this, cx, 940, 340, 88, '▶   RUN AGAIN', () => this.again(), { size: 36 });
    this.shareBtn = makeButton(this, cx, 1044, 340, 68, '📤  SHARE SCORE', () => this.doShare(), {
      fill: 0xff8a1f,
      size: 24,
    });
    makeButton(this, cx, 1124, 340, 58, 'BACK TO POSTER', () => this.menu(), {
      fill: 0x3a3128,
      size: 20,
    });

    this.add
      .text(cx, C.GAME_H - 40, `Parody / tribute — made with permission   •   ${C.CREATOR_HANDLE}`, {
        fontFamily: FONT_UI,
        fontSize: '15px',
        color: '#7a6552',
      })
      .setOrigin(0.5);

    if (result.isBest) {
      audio.sfx('sfx_victory', 0.8);
      this.confetti();
    }

    this.input.keyboard.on('keydown-SPACE', () => this.again());
    this.input.keyboard.on('keydown-ENTER', () => this.again());
  }

  confetti() {
    this.add.particles(C.GAME_W / 2, -20, 'medal_0', {
      x: { min: 0, max: C.GAME_W },
      speedY: { min: 120, max: 340 },
      speedX: { min: -60, max: 60 },
      scale: { start: 0.55, end: 0.35 },
      rotate: { min: -180, max: 180 },
      lifespan: 3200,
      frequency: 90,
      quantity: 1,
      duration: 2200,
    });
  }

  async doShare() {
    this.shareBtn.label.setText('PREPARING…');
    const hero = this.textures.exists('poster')
      ? this.textures.get('poster').getSourceImage()
      : null;
    const best = store.get().best;
    const cv = buildShareCard({ ...this.stats, best, quote: this.quote }, hero);
    const res = await shareCard(cv);
    this.shareBtn.label.setText(
      res === 'shared' ? 'SHARED ✓' : res === 'downloaded' ? 'SAVED TO DEVICE ✓' : '📤  SHARE SCORE'
    );
    audio.ui();
  }

  again() {
    audio.ui();
    this.cameras.main.fadeOut(220, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Game'));
  }

  menu() {
    audio.ui();
    this.cameras.main.fadeOut(220, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Poster'));
  }
}
