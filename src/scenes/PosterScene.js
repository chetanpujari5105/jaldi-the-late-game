import { GAME_W, GAME_H } from '../config.js';
import { audio } from '../audio.js';
import { store } from '../store.js';
import { makeButton, makePosterTexture, FONT_TITLE, FONT_UI, FONT_QUOTE } from '../ui.js';

export default class PosterScene extends Phaser.Scene {
  constructor() {
    super('Poster');
  }

  create() {
    audio.attach(this);
    const cx = GAME_W / 2;
    const save = store.get();

    this.cameras.main.setBackgroundColor('#0d0806');
    makePosterTexture(this, 'poster_crop', GAME_W, 980);
    this.add.image(cx, 300, 'poster_crop').setOrigin(0.5, 0).setAlpha(0.98);

    // ---- title block
    this.add
      .text(cx, 118, 'A  L A T E D I O U S   O R I G I N A L', {
        fontFamily: FONT_UI,
        fontSize: '19px',
        color: '#e8b98a',
      })
      .setOrigin(0.5)
      .setAlpha(0.85);

    const title = this.add
      .text(cx, 196, 'JALDI\nTHE LATE', {
        fontFamily: FONT_TITLE,
        fontSize: '104px',
        color: '#e50914',
        align: 'center',
        lineSpacing: -18,
      })
      .setOrigin(0.5);
    title.setShadow(0, 8, 'rgba(0,0,0,0.85)', 14, false, true);

    this.add
      .text(cx, 292, 'CAST:  RAVI  KISAN', {
        fontFamily: FONT_UI,
        fontSize: '22px',
        color: '#ffd9a8',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    // ---- tagline over the art
    this.add
      .text(cx, 900, '“Maun vrat hai…\nbut the reporters won’t stop.”', {
        fontFamily: FONT_QUOTE,
        fontSize: '30px',
        color: '#ffffff',
        fontStyle: 'italic',
        align: 'center',
        lineSpacing: 6,
      })
      .setOrigin(0.5)
      .setShadow(0, 4, 'rgba(0,0,0,0.9)', 8);

    // ---- play button
    const play = makeButton(this, cx, 1030, 330, 92, '▶   RUN', () => this.start(), {
      size: 40,
    });
    this.tweens.add({
      targets: play,
      scaleX: 1.05,
      scaleY: 1.05,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // ---- best score + controls hint
    this.add
      .text(cx, 1108, `BEST  ${save.best}   •   ₹ ${save.totalCoins} PAISA COLLECTED`, {
        fontFamily: FONT_UI,
        fontSize: '22px',
        color: '#ffc93c',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.add
      .text(
        cx,
        1168,
        'SWIPE ←/→ to change lane   •   SWIPE ↑ or TAP to jump   •   SWIPE ↓ to slide\nKeyboard:  A/D or ←/→   •   W / ↑ / SPACE   •   S / ↓   •   P to pause',
        {
          fontFamily: FONT_UI,
          fontSize: '18px',
          color: '#e9d6bd',
          align: 'center',
          lineSpacing: 6,
        }
      )
      .setOrigin(0.5)
      .setAlpha(0.8);

    // ---- top-5 board
    if (save.board.length) {
      const rows = save.board
        .map((e, i) => `${i + 1}.  ${e.score}   (${Math.round(e.meters)}m)`)
        .join('   ');
      this.add
        .text(cx, 1236, rows, { fontFamily: FONT_UI, fontSize: '17px', color: '#bda88d' })
        .setOrigin(0.5);
    }

    // ---- mute toggle
    const mute = this.add
      .text(GAME_W - 32, 40, save.muted ? '🔇' : '🔊', { fontSize: '34px' })
      .setOrigin(1, 0.5)
      .setInteractive({ useHandCursor: true });
    mute.on('pointerdown', () => {
      const next = !audio.muted;
      audio.setMuted(next);
      store.setMuted(next);
      mute.setText(next ? '🔇' : '🔊');
    });

    this.add
      .text(24, GAME_H - 22, 'Parody / tribute. Made with permission.', {
        fontFamily: FONT_UI,
        fontSize: '15px',
        color: '#7a6552',
      })
      .setOrigin(0, 1);

    // Browsers only unlock audio after a gesture — start the menu loop then.
    if (this.sound.locked) {
      this.sound.once('unlocked', () => audio.playMusic('menu_loop', 0.36));
    } else {
      audio.playMusic('menu_loop', 0.36);
    }

    this.input.keyboard.on('keydown-SPACE', () => this.start());
    this.input.keyboard.on('keydown-ENTER', () => this.start());
  }

  start() {
    if (this.starting) return;
    this.starting = true;
    audio.ui();
    audio.stopMusic();
    this.cameras.main.fadeOut(260, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Game'));
  }
}
