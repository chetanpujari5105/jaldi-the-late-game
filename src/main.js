import { GAME_W, GAME_H } from './config.js';
import BootScene from './scenes/BootScene.js';
import PosterScene from './scenes/PosterScene.js';
import GameScene from './scenes/GameScene.js';
import UIScene from './scenes/UIScene.js';
import GameOverScene from './scenes/GameOverScene.js';

const config = {
  type: Phaser.AUTO,
  width: GAME_W,
  height: GAME_H,
  parent: 'game',
  backgroundColor: '#0d0806',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  render: {
    antialias: true,
    roundPixels: false,
  },
  input: { activePointers: 2 },
  scene: [BootScene, PosterScene, GameScene, UIScene, GameOverScene],
};

// eslint-disable-next-line no-new
window.game = new Phaser.Game(config);

// Stop mobile browsers from scrolling / rubber-banding under the canvas.
document.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
window.addEventListener('contextmenu', (e) => e.preventDefault());
