import { GAME_W, GAME_H } from '../config.js';
import { buildTextures } from '../art.js';
import { AUDIO_FILES, audio } from '../audio.js';
import { store } from '../store.js';

const TAGLINES = [
  'Maun vrat hai… but the reporters won’t stop.',
  'Warming up the gamachha…',
  'Briefcase: packed. Excuses: ready.',
  'Bribing the cows to move…',
  'Home from work. Very important.',
];

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    const cx = GAME_W / 2;

    this.cameras.main.setBackgroundColor('#160c07');
    this.add
      .text(cx, GAME_H * 0.36, 'JALDI THE LATE', {
        fontFamily: 'Impact, "Arial Black", sans-serif',
        fontSize: '76px',
        color: '#e50914',
      })
      .setOrigin(0.5);
    this.add
      .text(cx, GAME_H * 0.42, 'RUN, RAVI, RUN', {
        fontFamily: 'Arial, sans-serif',
        fontSize: '26px',
        color: '#f0d5a8',
      })
      .setOrigin(0.5)
      .setAlpha(0.85);

    const tag = this.add
      .text(cx, GAME_H * 0.58, Phaser.Utils.Array.GetRandom(TAGLINES), {
        fontFamily: 'Georgia, serif',
        fontSize: '24px',
        color: '#ffb46b',
        fontStyle: 'italic',
        align: 'center',
        wordWrap: { width: GAME_W - 120 },
      })
      .setOrigin(0.5);
    this.time.addEvent({
      delay: 1400,
      loop: true,
      callback: () => tag.setText(Phaser.Utils.Array.GetRandom(TAGLINES)),
    });

    const barW = GAME_W - 220;
    const barX = cx - barW / 2;
    const barY = GAME_H * 0.5;
    const g = this.add.graphics();
    g.lineStyle(3, 0xff8a1f, 1).strokeRoundedRect(barX - 3, barY - 3, barW + 6, 24, 12);
    const fill = this.add.graphics();
    this.load.on('progress', (p) => {
      fill.clear().fillStyle(0xff8a1f, 1).fillRoundedRect(barX, barY, Math.max(4, barW * p), 18, 9);
    });

    for (const [key, path] of AUDIO_FILES) this.load.audio(key, path);
    this.load.image('poster', 'assets/img/poster-src.png');
  }

  create() {
    buildTextures(this);

    this.anims.create({
      key: 'ravi_run',
      frames: Array.from({ length: 8 }, (_, i) => ({ key: `ravi_run_${i}` })),
      frameRate: 15,
      repeat: -1,
    });
    this.anims.create({
      key: 'rep_run',
      frames: Array.from({ length: 6 }, (_, i) => ({ key: `rep_run_${i}` })),
      frameRate: 13,
      repeat: -1,
    });
    this.anims.create({
      key: 'cam_run',
      frames: Array.from({ length: 6 }, (_, i) => ({ key: `cam_run_${i}` })),
      frameRate: 13,
      repeat: -1,
    });
    this.anims.create({
      key: 'medal_spin',
      frames: Array.from({ length: 8 }, (_, i) => ({ key: `medal_${i}` })),
      frameRate: 14,
      repeat: -1,
    });

    audio.attach(this);
    audio.setMuted(store.get().muted);

    this.scene.start('Poster');
  }
}
