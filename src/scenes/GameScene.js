import * as C from '../config.js';
import { audio } from '../audio.js';
import { FONT_UI } from '../ui.js';

const HALF_ROAD = C.LANE_W * 1.5 + 55;

// clear: how the player gets past it. 'jump' | 'slide' | 'dodge'
// variants: how many signage textures exist for the type (obs_x_0 … obs_x_n).
const OBS = {
  cart: { tex: 'obs_cart', clear: 'dodge', scale: 0.92, variants: C.SIGN_CART.length },
  barricade: { tex: 'obs_barricade', clear: 'jump', scale: 0.9, variants: C.SIGN_BARRICADE.length },
  barrier: { tex: 'obs_barrier', clear: 'dodge', scale: 0.95, variants: C.SIGN_BARRIER.length },
  cow: { tex: 'obs_cow', clear: 'dodge', scale: 0.95 },
  rickshaw: { tex: 'obs_rickshaw', clear: 'dodge', scale: 0.95, moving: true },
  banner: { tex: 'obs_banner', clear: 'slide', scale: 1.75, overhead: true, yOff: 118, span: 3 },
};

const DECOR = ['deco_flag', 'deco_lamp', 'deco_sign', 'deco_planter'];

export default class GameScene extends Phaser.Scene {
  constructor() {
    super('Game');
  }

  create() {
    audio.attach(this);
    this.cameras.main.fadeIn(260, 0, 0, 0);

    // ---- run state
    this.speed = C.SPEED_START;
    this.speedMult = 1;
    this.distance = 0;
    this.meters = 0;
    this.coins = 0;
    this.score = 0;
    this.bonus = 0; // medallion points, already multiplied
    this.mult = 1;
    this.multChain = 0;
    this.multT = 0;
    this.level = 1;
    this.session = 1;
    this.heat = 0;
    this.gap = C.GAP_FAR;
    this.camX = 0;
    this.scroll = 0;
    this.elapsed = 0;
    this.rampAt = C.SPEED_RAMP_EVERY;
    this.over = false;
    this.startGrace = 1.6; // no obstacles for the first moment

    this.power = { key: null, time: 0 };
    this.stunTimer = 0;
    this.lungeAt = Phaser.Math.FloatBetween(C.LUNGE_MIN * 0.6, C.LUNGE_MAX * 0.6);
    this.lungePhase = 'idle'; // idle | warn | strike
    this.lungeT = 0;
    this.lastDodgeT = -99;

    this.obstacles = [];
    this.pickups = [];
    this.decor = [];
    this.papers = [];
    this.nextSpawnAt = 700;
    this.nextDecorAt = 0;
    this.sinceSlide = 99;
    this.patternCount = 0;
    this.sincePower = 0;

    this.player = {
      lane: 1,
      worldX: 0,
      targetX: 0,
      yOff: 0,
      vy: 0,
      state: 'run', // run | jump | slide | stumble
      stateT: 0,
    };

    this.buildWorld();
    this.buildActors();
    this.bindInput();

    this.scene.launch('UI');
    this.scene.bringToTop('UI');

    audio.playMusic('chase_loop', 0.4);
    this.say(Phaser.Utils.Array.GetRandom(C.REPORTER_LINES), 2200);
  }

  // ------------------------------------------------------------------ world

  buildWorld() {
    const cx = C.GAME_W / 2;
    this.sky = this.add.image(cx, 0, 'bg_sky').setOrigin(0.5, 0).setDepth(-9000);
    this.sky.setDisplaySize(1000, C.HORIZON_Y + 90);

    // Sized so the full sweep of the drum sits inside the frame — at wider
    // display sizes you only see its flat middle and it stops reading round.
    this.skyline = this.add.image(cx, C.HORIZON_Y + 24, 'bg_skyline').setOrigin(0.5, 1);
    this.skyline.setDepth(-8900).setDisplaySize(1120, 373).setAlpha(0.97);

    // low sun burning through from behind the left flank of Parliament
    this.sunGlow = this.add.image(cx - 250, C.HORIZON_Y - 110, 'sunflare').setDepth(-8850);
    this.sunGlow.setDisplaySize(760, 760).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.75);

    this.ground = this.add.graphics().setDepth(-8800);
    this.ground.fillStyle(0xd0a468, 1).fillRect(0, C.HORIZON_Y, C.GAME_W, C.GAME_H - C.HORIZON_Y);

    this.road = this.add.graphics().setDepth(-8700);

    this.haze = this.add.image(cx, C.HORIZON_Y, 'bg_dust').setOrigin(0.5, 0.5);
    this.haze.setDepth(-8600).setDisplaySize(1000, 150).setAlpha(0.75);

    // golden-hour wash: warm light pooling on the tarmac in front of the camera
    this.sunPool = this.add.image(cx, C.GAME_H - 120, 'sunflare').setDepth(-40);
    this.sunPool.setDisplaySize(1100, 900).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.16);

    this.flash = this.add
      .rectangle(cx, C.GAME_H / 2, C.GAME_W, C.GAME_H, 0xffffff)
      .setDepth(5000)
      .setAlpha(0);
  }

  buildActors() {
    this.raviS = this.add.sprite(C.GAME_W / 2, 0, 'ravi_run_0').setOrigin(0.5, 1);
    this.raviS.play('ravi_run');

    this.repS = this.add.sprite(C.GAME_W / 2, 0, 'rep_run_0').setOrigin(0.5, 1);
    this.repS.play('rep_run');

    // Third in the line, half a beat behind the reporter's shoulder.
    this.camS = this.add.sprite(C.GAME_W / 2, 0, 'cam_run_0').setOrigin(0.5, 1);
    this.camS.play('cam_run');

    this.dust = this.add.particles(0, 0, 'puff', {
      speed: { min: 30, max: 130 },
      angle: { min: 240, max: 300 },
      scale: { start: 0.55, end: 0 },
      alpha: { start: 0.5, end: 0 },
      lifespan: 520,
      frequency: 55,
      quantity: 1,
      blendMode: 'NORMAL',
    });
    this.dust.setDepth(-100);

    // reporter speech bubble
    this.bubble = this.add.container(0, 0).setDepth(3000).setAlpha(0);
    this.bubbleBg = this.add.graphics();
    this.bubbleTxt = this.add
      .text(0, 0, '', { fontFamily: FONT_UI, fontSize: '22px', color: '#1b1209', fontStyle: 'bold' })
      .setOrigin(0.5);
    this.bubble.add([this.bubbleBg, this.bubbleTxt]);

    // shield aura
    this.aura = this.add.ellipse(0, 0, 200, 250, 0x53d6a0, 0.18).setDepth(-90).setVisible(false);
    this.auraRing = this.add.ellipse(0, 0, 200, 250).setDepth(-89).setVisible(false);
    this.auraRing.setStrokeStyle(4, 0x53d6a0, 0.8);
  }

  bindInput() {
    const k = this.input.keyboard;
    k.on('keydown-LEFT', () => this.moveLane(-1));
    k.on('keydown-A', () => this.moveLane(-1));
    k.on('keydown-RIGHT', () => this.moveLane(1));
    k.on('keydown-D', () => this.moveLane(1));
    k.on('keydown-UP', () => this.jump());
    k.on('keydown-W', () => this.jump());
    k.on('keydown-SPACE', () => this.jump());
    k.on('keydown-DOWN', () => this.slide());
    k.on('keydown-S', () => this.slide());
    k.on('keydown-P', () => this.togglePause());
    k.on('keydown-ESC', () => this.togglePause());

    let sx = 0;
    let sy = 0;
    let st = 0;
    this.input.on('pointerdown', (p) => {
      sx = p.x;
      sy = p.y;
      st = this.time.now;
    });
    this.input.on('pointerup', (p) => {
      const dx = p.x - sx;
      const dy = p.y - sy;
      const dt = this.time.now - st;
      const adx = Math.abs(dx);
      const ady = Math.abs(dy);
      if (adx < 34 && ady < 34 && dt < 350) {
        this.jump();
      } else if (adx > ady) {
        this.moveLane(dx > 0 ? 1 : -1);
      } else if (ady > 34) {
        if (dy > 0) this.slide();
        else this.jump();
      }
    });
  }

  // ------------------------------------------------------------- projection

  scaleAt(z) {
    return C.CAM_D / (C.CAM_D + Math.max(z, -C.CAM_D * 0.7));
  }
  projY(z) {
    return C.HORIZON_Y + (C.GROUND_Y - C.HORIZON_Y) * this.scaleAt(z);
  }
  projX(z, worldX) {
    return C.GAME_W / 2 + (worldX - this.camX) * this.scaleAt(z);
  }

  place(sprite, z, worldX, yOff, baseScale, originBottom = true) {
    const sc = this.scaleAt(z);
    sprite.setPosition(this.projX(z, worldX), this.projY(z) - yOff * sc);
    sprite.setScale(sc * baseScale);
    sprite.setDepth(-z);
    sprite.setVisible(z > C.DESPAWN_Z - 40 && sc > 0.05);
    return sc;
  }

  // ------------------------------------------------------------------ input

  moveLane(dir) {
    const p = this.player;
    if (this.over || p.state === 'stumble') return;
    const next = Phaser.Math.Clamp(p.lane + dir, 0, 2);
    if (next === p.lane) return;
    p.lane = next;
    p.targetX = C.LANE_X[next];
    this.lastDodgeT = this.elapsed;
    audio.swipe();
    if (p.state === 'slide') this.endSlide();
  }

  jump() {
    const p = this.player;
    if (this.over || p.state === 'stumble') return;
    if (p.yOff > 0.5) return;
    if (p.state === 'slide') this.endSlide();
    p.state = 'jump';
    p.vy = C.JUMP_V;
    this.lastDodgeT = this.elapsed;
    audio.jump();
  }

  slide() {
    const p = this.player;
    if (this.over || p.state === 'stumble' || p.state === 'slide') return;
    p.state = 'slide';
    p.stateT = C.SLIDE_TIME;
    if (p.yOff > 0) {
      p.vy = -C.JUMP_V * 0.8; // slam down
    }
    audio.slide();
  }

  endSlide() {
    if (this.player.state === 'slide') {
      this.player.state = 'run';
      this.player.stateT = 0;
    }
  }

  togglePause() {
    if (this.over) return;
    const ui = this.scene.get('UI');
    if (ui) ui.togglePause();
  }

  // ----------------------------------------------------------------- update

  update(time, deltaMs) {
    if (this.over) return;
    const dt = Math.min(deltaMs / 1000, 0.05);
    this.elapsed += dt;

    this.updateSpeed(dt);
    const move = this.speed * this.speedMult * dt;
    this.distance += move;
    this.meters = this.distance * C.METERS_PER_UNIT;
    this.scroll = (this.scroll + move) % 400;

    this.updatePlayer(dt);
    this.updateSpawns(move);
    this.updateEntities(move, dt);
    this.updateReporter(dt);
    this.updatePower(dt);
    this.updateHeat(dt);
    this.updateMultiplier(dt);
    this.updateLevel();
    this.drawRoad();
    this.updateBackground();

    this.score = Math.round(this.meters) + this.bonus;
  }

  /** The chain breaks if he goes too long without a medallion. */
  updateMultiplier(dt) {
    if (this.mult === 1 && this.multChain === 0) return;
    this.multT -= dt;
    if (this.multT <= 0) {
      this.mult = 1;
      this.multChain = 0;
      this.multT = 0;
    }
  }

  /** Levels tick over on distance; five of them make a session. */
  updateLevel() {
    const cleared = Math.floor(this.meters / C.LEVEL_METERS);
    const level = (cleared % C.LEVELS_PER_SESSION) + 1;
    const session = Math.floor(cleared / C.LEVELS_PER_SESSION) + 1;
    if (level === this.level && session === this.session) return;

    const rolledOver = session > this.session;
    this.level = level;
    this.session = session;
    audio.powerup();
    this.popText(
      this.raviS.x,
      this.raviS.y - 300,
      rolledOver ? `SESSION ${session}!` : `LEVEL ${level}/${C.LEVELS_PER_SESSION}`,
      rolledOver ? '#ffc23d' : '#ffe9a3',
      rolledOver ? 40 : 32
    );
  }

  updateSpeed(dt) {
    if (this.elapsed > this.rampAt) {
      this.rampAt += C.SPEED_RAMP_EVERY;
      this.speed = Math.min(C.SPEED_MAX, this.speed * C.SPEED_RAMP_MULT);
    }
    const boosting = this.power.key === 'boost';
    const target = boosting ? C.BOOST_MULT : this.player.state === 'stumble' ? 0.55 : 1;
    this.speedMult = Phaser.Math.Linear(this.speedMult, target, Math.min(1, dt * 6));
  }

  get difficulty() {
    return Phaser.Math.Clamp((this.speed - C.SPEED_START) / (C.SPEED_MAX - C.SPEED_START), 0, 1);
  }

  updatePlayer(dt) {
    const p = this.player;

    p.worldX = Phaser.Math.Linear(p.worldX, p.targetX, Math.min(1, dt / C.LANE_SWITCH_TIME));
    this.camX = Phaser.Math.Linear(this.camX, p.targetX * 0.5, Math.min(1, dt * 5));

    if (p.state === 'jump' || p.yOff > 0) {
      p.vy -= C.GRAVITY * dt;
      p.yOff += p.vy * dt;
      if (p.yOff <= 0) {
        p.yOff = 0;
        p.vy = 0;
        if (p.state === 'jump') p.state = 'run';
      }
    }
    if (p.state === 'slide' || p.state === 'stumble') {
      p.stateT -= dt;
      if (p.stateT <= 0) p.state = 'run';
    }

    // sprite + animation
    let key = null;
    if (p.state === 'stumble') key = 'ravi_stumble';
    else if (p.state === 'slide') key = 'ravi_slide';
    else if (p.yOff > 0.5) key = p.vy > 0 ? 'ravi_jump' : 'ravi_fall';

    if (key) {
      if (this.raviS.anims.isPlaying) this.raviS.anims.stop();
      this.raviS.setTexture(key);
    } else if (!this.raviS.anims.isPlaying || this.raviS.anims.currentAnim.key !== 'ravi_run') {
      this.raviS.play('ravi_run');
    }
    if (this.raviS.anims.isPlaying) {
      this.raviS.anims.timeScale = Phaser.Math.Clamp(0.8 + this.speedMult * (this.speed / 1200), 0.8, 2.4);
    }

    const sc = this.place(this.raviS, C.PLAYER_Z, p.worldX, p.yOff, 1);
    this.raviS.setRotation(p.state === 'stumble' ? -0.25 : 0);

    // dust + aura follow
    this.dust.setPosition(this.raviS.x, this.raviS.y - 6);
    this.dust.frequency = p.yOff > 4 ? -1 : Math.max(18, 70 - this.speed / 40);

    const shield = this.power.key === 'shield';
    this.aura.setVisible(shield);
    this.auraRing.setVisible(shield);
    if (shield) {
      const h = this.player.state === 'slide' ? 110 : 250;
      for (const a of [this.aura, this.auraRing]) {
        a.setPosition(this.raviS.x, this.raviS.y - h * 0.5 * sc);
        a.setSize(210 * sc, h * sc);
        a.setDisplaySize(210 * sc, h * sc);
      }
      this.auraRing.setAlpha(0.55 + Math.sin(this.elapsed * 9) * 0.3);
    }
  }

  get playerLane() {
    return Phaser.Math.Clamp(Math.round(this.player.worldX / C.LANE_W) + 1, 0, 2);
  }

  // ---------------------------------------------------------------- spawning

  updateSpawns(move) {
    this.nextSpawnAt -= move;
    this.nextDecorAt -= move;
    this.startGrace -= move / Math.max(1, this.speed);

    if (this.nextDecorAt <= 0) {
      this.spawnDecor();
      this.nextDecorAt = 900;
    }
    if (this.nextSpawnAt <= 0) {
      if (this.startGrace <= 0) this.spawnPattern();
      const d = this.difficulty;
      this.nextSpawnAt = this.speed * Phaser.Math.Linear(1.35, 0.78, d);
    }
  }

  spawnDecor() {
    const side = Math.random() < 0.5 ? -1 : 1;
    const tex = Phaser.Utils.Array.GetRandom(DECOR);
    const s = this.add.image(0, 0, tex).setOrigin(0.5, 1).setDepth(0);
    // planters hug the kerb; poles and boards stand further back on the verge
    const out = tex === 'deco_planter' ? 60 : 120;
    this.decor.push({ s, z: C.SPAWN_Z, worldX: side * (HALF_ROAD + out) });
  }

  freeLanes(used) {
    return [0, 1, 2].filter((l) => !used.includes(l));
  }

  spawnPattern() {
    this.patternCount++;
    this.sinceSlide++;
    this.sincePower++;
    const d = this.difficulty;
    const z = C.SPAWN_Z;

    const roll = Math.random();
    let used = [];

    if (this.sinceSlide > 4 && roll < 0.16) {
      // full-width banner: slide or eat it
      this.addObstacle('banner', 0, z);
      this.sinceSlide = 0;
      used = [0, 1, 2];
      this.addMedalRun(Phaser.Math.Between(0, 2), z + 620, 5);
    } else if (roll < 0.34) {
      // single dodge/jump obstacle
      const lane = Phaser.Math.Between(0, 2);
      const type = Math.random() < 0.45 ? 'barricade' : Math.random() < 0.5 ? 'cow' : 'cart';
      this.addObstacle(type, lane, z);
      used = [lane];
      if (type === 'barricade') this.addMedalArc(lane, z, 5);
    } else if (roll < 0.56) {
      // two lanes blocked, one safe
      const safe = Phaser.Math.Between(0, 2);
      for (const l of this.freeLanes([safe])) {
        this.addObstacle(Math.random() < 0.5 ? 'cart' : 'cow', l, z);
      }
      used = this.freeLanes([safe]);
      this.addMedalRun(safe, z, 4);
    } else if (roll < 0.72) {
      // barricade wall with a jumpable gap
      const lane = Phaser.Math.Between(0, 2);
      this.addObstacle('barricade', lane, z);
      const other = Phaser.Math.Between(0, 2);
      if (other !== lane) this.addObstacle('barricade', other, z + 40);
      used = [lane, other];
      this.addMedalArc(lane, z, 5);
    } else if (roll < 0.86) {
      // rickshaw drifting across the road
      const from = Math.random() < 0.5 ? -1 : 1;
      this.addObstacle('rickshaw', from < 0 ? 0 : 2, z, { drift: -from * 130 });
      used = [from < 0 ? 0 : 2];
      this.addMedalRun(1, z + 260, 4);
    } else {
      // breather: coin line, maybe airborne
      const lane = Phaser.Math.Between(0, 2);
      if (Math.random() < 0.5) this.addMedalArc(lane, z, 6);
      else this.addMedalRun(lane, z, 6);
    }

    // powerups show up in a lane that is not blocked
    const free = this.freeLanes(used);
    if (free.length && (this.sincePower > 6 || Math.random() < 0.1)) {
      this.sincePower = 0;
      const kind = Phaser.Utils.Array.GetRandom(['shield', 'boost', 'bomb']);
      this.addPickup(kind, Phaser.Utils.Array.GetRandom(free), z + 300, 90);
    }

    // extra hazard once things get fast
    if (d > 0.45 && Math.random() < 0.35) {
      const free2 = this.freeLanes(used);
      if (free2.length > 1) {
        const l = Phaser.Utils.Array.GetRandom(free2);
        this.addObstacle(Math.random() < 0.5 ? 'cow' : 'cart', l, z + 780);
      }
    }
  }

  addObstacle(type, lane, z, extra = {}) {
    const def = OBS[type];
    const key = def.variants ? `${def.tex}_${Phaser.Math.Between(0, def.variants - 1)}` : def.tex;
    const s = this.add.image(0, 0, key).setOrigin(0.5, 1);
    const o = {
      s,
      type,
      def,
      z,
      lane,
      worldX: def.span === 3 ? 0 : C.LANE_X[lane],
      yOff: def.yOff || 0,
      drift: extra.drift || 0,
      hit: false,
      dead: false,
    };
    this.obstacles.push(o);
    return o;
  }

  /** A shallow garland of medallions floating at chest height over one lane. */
  addMedalRun(lane, z, n) {
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0.5 : i / (n - 1);
      const h = 96 + Math.sin(t * Math.PI) * 46;
      this.addPickup('medal', lane, z + i * 150, h);
    }
  }

  /** Medallion arc that peaks where a jump peaks — rewards clearing the barricade. */
  addMedalArc(lane, z, n) {
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const h = 70 + Math.sin(t * Math.PI) * 175;
      this.addPickup('medal', lane, z - 140 + i * 150, h);
    }
  }

  addPickup(kind, lane, z, yOff) {
    const isMedal = kind === 'medal';
    const s = isMedal ? this.add.sprite(0, 0, 'medal_0') : this.add.image(0, 0, `pu_${kind}`);
    if (isMedal) s.play('medal_spin');
    s.setOrigin(0.5, 0.5);
    this.pickups.push({
      s,
      kind,
      z,
      lane,
      worldX: C.LANE_X[lane],
      yOff,
      dead: false,
      bob: Math.random() * 6,
    });
  }

  // -------------------------------------------------------------- entities

  updateEntities(move, dt) {
    const p = this.player;
    const invincible = this.power.key === 'shield' || this.power.key === 'boost';

    // obstacles
    for (const o of this.obstacles) {
      o.z -= move;
      if (o.drift) {
        o.worldX = Phaser.Math.Clamp(o.worldX + o.drift * dt, -C.LANE_W, C.LANE_W);
        o.lane = Phaser.Math.Clamp(Math.round(o.worldX / C.LANE_W) + 1, 0, 2);
      }
      if (o.z < C.DESPAWN_Z) o.dead = true;

      if (!o.hit && !o.dead && o.z < C.PLAYER_Z + 60 && o.z > C.PLAYER_Z - 90) {
        const spans = o.def.span === 3 || o.lane === this.playerLane;
        if (spans) {
          o.hit = true;
          if (invincible) {
            this.smash(o);
          } else if (o.def.clear === 'jump' && p.yOff > C.JUMP_CLEAR_H) {
            // cleared
          } else if (o.def.clear === 'slide' && p.state === 'slide') {
            // cleared
          } else if (o.def.clear === 'dodge' && p.yOff > 190) {
            // a very big hop can clear a cow — generous, but funny
          } else {
            this.stumble(o);
          }
        }
      }

      this.place(o.s, o.z, o.worldX, o.yOff, o.def.scale);
    }

    // pickups
    for (const q of this.pickups) {
      q.z -= move;
      if (q.z < C.DESPAWN_Z) q.dead = true;
      if (!q.dead && q.z < C.PLAYER_Z + 55 && q.z > C.PLAYER_Z - 70 && q.lane === this.playerLane) {
        const lo = p.yOff - 60;
        const hi = p.yOff + (p.state === 'slide' ? 90 : 200);
        const magnet = this.power.key === 'boost';
        if (magnet || (q.yOff > lo && q.yOff < hi)) {
          this.collect(q);
        }
      }
      const sc = this.place(q.s, q.z, q.worldX, q.yOff + Math.sin(this.elapsed * 4 + q.bob) * 6, 1);
      q.s.setOrigin(0.5, 0.5);
      if (q.kind !== 'medal') q.s.setRotation(Math.sin(this.elapsed * 2.4) * 0.18);
      q.s.y -= 30 * sc; // pickups float, so nudge off the ground plane
    }

    // decor
    for (const d of this.decor) {
      d.z -= move;
      if (d.z < C.DESPAWN_Z) d.dead = true;
      this.place(d.s, d.z, d.worldX, 0, 1.1);
    }

    // thrown newspapers
    for (const n of this.papers) {
      n.z += n.vz * dt;
      n.life -= dt;
      if (n.life <= 0) n.dead = true;
      this.place(n.s, n.z, n.worldX, n.yOff, 1);
      n.s.rotation += dt * 9;
      n.s.setDepth(2000);
    }

    this.reap(this.obstacles);
    this.reap(this.pickups);
    this.reap(this.decor);
    this.reap(this.papers);
  }

  reap(list) {
    for (let i = list.length - 1; i >= 0; i--) {
      if (list[i].dead) {
        list[i].s.destroy();
        list.splice(i, 1);
      }
    }
  }

  collect(q) {
    q.dead = true;
    if (q.kind !== 'medal') {
      this.grantPower(q.kind);
      return;
    }

    this.coins++;
    this.multChain++;
    this.multT = C.MULT_WINDOW;
    const stepped = Math.min(C.MULT_MAX, 1 + Math.floor(this.multChain / C.MULT_STEP));
    if (stepped > this.mult) {
      this.mult = stepped;
      this.popText(q.s.x, q.s.y - 40, `x${this.mult}`, '#ffe9a3', 30);
    }
    this.bonus += C.COIN_VALUE * this.mult;

    this.comboPitch = (this.comboPitch || 0) + 1;
    audio.coin(Math.min(this.comboPitch, 8));
    this.time.delayedCall(400, () => {
      this.comboPitch = Math.max(0, (this.comboPitch || 1) - 1);
    });
    this.popText(q.s.x, q.s.y, `+${C.COIN_VALUE * this.mult}`, '#ffc93c', 22);
  }

  smash(o) {
    o.dead = true;
    const colour = this.power.key === 'shield' ? '#53d6a0' : '#ffc23d';
    this.popText(o.s.x, o.s.y - 40, 'HATT!', colour, 30);
    audio.thud();
    this.cameras.main.shake(120, 0.006);
  }

  stumble(o) {
    const p = this.player;
    p.state = 'stumble';
    p.stateT = C.STUMBLE_TIME;
    p.vy = 0;
    p.yOff = 0;
    this.heat = Math.min(C.HEAT_MAX, this.heat + C.HEAT_ON_STUMBLE);
    // trip over a barricade and the medallion chain dies with your dignity
    this.mult = 1;
    this.multChain = 0;
    this.multT = 0;
    audio.thud();
    audio.sfx('sfx_stumble', 0.85);
    audio.duckMusic(0.16, 900);
    this.cameras.main.shake(240, 0.014);
    this.popText(this.raviS.x, this.raviS.y - 220, Phaser.Utils.Array.GetRandom(C.STUMBLE_LINES), '#ff6b3d', 34);
    // papers fly
    for (let i = 0; i < 5; i++) {
      const s = this.add.image(0, 0, 'newspaper').setDepth(2500);
      this.papers.push({
        s,
        z: C.PLAYER_Z + 20,
        worldX: p.worldX + Phaser.Math.Between(-90, 90),
        yOff: 120,
        vz: Phaser.Math.Between(200, 620),
        life: 1.1,
        dead: false,
      });
    }
  }

  popText(x, y, msg, colour, size) {
    const t = this.add
      .text(x, y, msg, { fontFamily: FONT_UI, fontSize: `${size}px`, color: colour, fontStyle: 'bold' })
      .setOrigin(0.5)
      .setDepth(4000);
    t.setShadow(0, 3, 'rgba(0,0,0,0.7)', 5);
    this.tweens.add({
      targets: t,
      y: y - 70,
      alpha: 0,
      duration: 650,
      onComplete: () => t.destroy(),
    });
  }

  // --------------------------------------------------------------- powerups

  grantPower(kind) {
    audio.powerup();
    if (kind === 'bomb') {
      this.throwPapers();
      this.stunTimer = C.BOMB_STUN;
      this.heat = Math.max(0, this.heat + C.HEAT_ON_BOMB);
      this.popText(this.raviS.x, this.raviS.y - 250, 'AKHBAR BOMB!', '#6db3ff', 32);
      this.say('Arre ye kya…!', 1500);
      return;
    }
    this.power.key = kind;
    this.power.time = kind === 'shield' ? C.SHIELD_TIME : C.BOOST_TIME;
    if (kind === 'boost') {
      audio.sfx('sfx_money', 0.85);
      audio.duckMusic(0.15, 1800);
      this.popText(this.raviS.x, this.raviS.y - 250, 'MONEY FOLLOWS MAAH BROTHAA', '#ffc23d', 26);
    } else {
      this.popText(this.raviS.x, this.raviS.y - 250, 'MAUN VRAT!', '#53d6a0', 32);
    }
  }

  updatePower(dt) {
    if (!this.power.key) return;
    this.power.time -= dt;
    if (this.power.time <= 0) {
      this.power.key = null;
      this.power.time = 0;
    }
  }

  throwPapers() {
    for (let i = 0; i < 9; i++) {
      const s = this.add.image(0, 0, 'newspaper').setDepth(2500);
      this.papers.push({
        s,
        z: C.PLAYER_Z,
        worldX: this.player.worldX + Phaser.Math.Between(-60, 60),
        yOff: 90 + Phaser.Math.Between(0, 120),
        vz: Phaser.Math.Between(700, 1400),
        life: 1.4,
        dead: false,
      });
    }
  }

  // --------------------------------------------------------------- reporter

  updateHeat(dt) {
    if (this.player.state !== 'stumble') {
      let decay = C.HEAT_DECAY;
      if (this.power.key === 'boost') decay += C.HEAT_BOOST_DRAIN;
      if (this.power.key === 'shield') decay += 5;
      this.heat = Math.max(0, this.heat - decay * dt);
    }
    if (this.heat >= C.HEAT_MAX - 0.01) this.gameOver();
  }

  updateReporter(dt) {
    this.stunTimer = Math.max(0, this.stunTimer - dt);

    // lunge cycle
    this.lungeAt -= dt;
    if (this.lungePhase === 'idle' && this.lungeAt <= 0 && this.stunTimer <= 0) {
      this.lungePhase = 'warn';
      this.lungeT = C.LUNGE_WARN;
      this.say(Phaser.Utils.Array.GetRandom(C.REPORTER_LINES), C.LUNGE_WARN * 1000 + 400);
    } else if (this.lungePhase === 'warn') {
      this.lungeT -= dt;
      if (this.lungeT <= 0) {
        this.lungePhase = 'strike';
        this.lungeT = 0.4;
        this.resolveLunge();
      }
    } else if (this.lungePhase === 'strike') {
      this.lungeT -= dt;
      if (this.lungeT <= 0) {
        this.lungePhase = 'idle';
        this.lungeAt = Phaser.Math.FloatBetween(C.LUNGE_MIN, C.LUNGE_MAX);
      }
    }

    // gap driven by heat, squeezed during a lunge, blown open by a stun
    let target = Phaser.Math.Linear(C.GAP_FAR, C.GAP_CAUGHT, this.heat / C.HEAT_MAX);
    if (this.lungePhase === 'warn') target *= 0.62;
    if (this.lungePhase === 'strike') target *= 0.34;
    if (this.stunTimer > 0) target = C.GAP_FAR + 380;
    this.gap = Phaser.Math.Linear(this.gap, target, Math.min(1, dt * 2.6));

    const z = C.PLAYER_Z + Math.max(30, this.gap);
    this.repWorldX = Phaser.Math.Linear(
      this.repWorldX ?? 0,
      this.player.worldX * 0.75,
      Math.min(1, dt * 2.4)
    );

    const lunging = this.lungePhase === 'strike';
    if (lunging) {
      if (this.repS.anims.isPlaying) this.repS.anims.stop();
      this.repS.setTexture('rep_lunge');
    } else if (!this.repS.anims.isPlaying) {
      this.repS.play('rep_run');
    }
    if (this.repS.anims.isPlaying) this.repS.anims.timeScale = this.stunTimer > 0 ? 0.35 : 1.25;

    this.place(this.repS, z, this.repWorldX, this.stunTimer > 0 ? -6 : 0, 1);
    this.repS.setRotation(this.stunTimer > 0 ? 0.12 : 0);

    // Cameraman holds the third slot: same lane line, one body-length deeper,
    // shoulder just clear of the reporter so the trio reads as a column.
    const camZ = z + C.CHASE_SPACING;
    this.camX2 = Phaser.Math.Linear(this.camX2 ?? 0, this.repWorldX + 46, Math.min(1, dt * 2));
    if (this.camS.anims.isPlaying) {
      this.camS.anims.timeScale = this.stunTimer > 0 ? 0.4 : 1.2;
    } else {
      this.camS.play('cam_run');
    }
    this.place(this.camS, camZ, this.camX2, this.stunTimer > 0 ? -4 : 0, 1);
    this.camS.setRotation(this.stunTimer > 0 ? -0.1 : 0);

    // bubble rides above him
    if (this.bubble.alpha > 0) {
      this.bubble.setPosition(this.repS.x, this.repS.y - this.repS.displayHeight - 26);
      this.bubble.setScale(Phaser.Math.Clamp(this.repS.scale * 1.25, 0.55, 1.1));
    }
  }

  resolveLunge() {
    const dodged =
      this.power.key === 'shield' ||
      this.power.key === 'boost' ||
      this.elapsed - this.lastDodgeT < C.DODGE_WINDOW ||
      this.player.yOff > 40;

    audio.sfx('sfx_lunge', 0.8);
    audio.flash();
    this.flash.setAlpha(0.75);
    this.tweens.add({ targets: this.flash, alpha: 0, duration: 260 });
    this.cameras.main.shake(160, 0.008);

    if (dodged) {
      this.heat = Math.max(0, this.heat + C.HEAT_ON_LUNGE_DODGE);
      this.popText(this.raviS.x, this.raviS.y - 250, 'NO COMMENT!', '#9fe8c0', 30);
    } else {
      this.heat = Math.min(C.HEAT_MAX, this.heat + C.HEAT_ON_LUNGE_HIT);
      this.popText(this.raviS.x, this.raviS.y - 250, 'SIR EK BYTE!', '#ff8a4c', 30);
    }
  }

  say(text, ms) {
    this.bubbleTxt.setText(text);
    const w = this.bubbleTxt.width + 34;
    const h = this.bubbleTxt.height + 22;
    this.bubbleBg.clear();
    this.bubbleBg.fillStyle(0xfff6e2, 0.97).fillRoundedRect(-w / 2, -h / 2, w, h, 12);
    this.bubbleBg.lineStyle(3, 0x1c130b, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 12);
    this.bubbleBg.fillTriangle(-10, h / 2 - 1, 10, h / 2 - 1, -2, h / 2 + 16);
    this.bubble.setAlpha(1);
    this.tweens.killTweensOf(this.bubble);
    this.tweens.add({ targets: this.bubble, alpha: 0, delay: ms, duration: 260 });
  }

  // ------------------------------------------------------------------- road

  drawRoad() {
    const g = this.road;
    g.clear();

    const zNear = C.DESPAWN_Z - 60;
    const zFar = 4200;
    const yNear = this.projY(zNear);
    const yFar = this.projY(zFar);
    const xNL = this.projX(zNear, -HALF_ROAD);
    const xNR = this.projX(zNear, HALF_ROAD);
    const xFL = this.projX(zFar, -HALF_ROAD);
    const xFR = this.projX(zFar, HALF_ROAD);

    // shoulders
    g.fillStyle(0xb08b56, 1);
    g.fillPoints(
      [
        new Phaser.Geom.Point(this.projX(zNear, -HALF_ROAD - 70), yNear),
        new Phaser.Geom.Point(this.projX(zFar, -HALF_ROAD - 70), yFar),
        new Phaser.Geom.Point(xFR + (xFR - xFL) * 0.06, yFar),
        new Phaser.Geom.Point(this.projX(zNear, HALF_ROAD + 70), yNear),
      ],
      true
    );

    // tarmac, warmed by the low sun
    g.fillStyle(0x59412c, 1);
    g.fillPoints(
      [
        new Phaser.Geom.Point(xNL, yNear),
        new Phaser.Geom.Point(xFL, yFar),
        new Phaser.Geom.Point(xFR, yFar),
        new Phaser.Geom.Point(xNR, yNear),
      ],
      true
    );

    // scrolling tarmac bands sell the speed
    const band = 400;
    for (let i = -1; i < 14; i++) {
      const z0 = i * band - this.scroll;
      const z1 = z0 + band / 2;
      if (z1 < zNear) continue;
      const a = Math.max(z0, zNear);
      const b = Math.max(z1, zNear);
      if (a > zFar) break;
      g.fillStyle(0x654a31, 1);
      g.fillPoints(
        [
          new Phaser.Geom.Point(this.projX(a, -HALF_ROAD), this.projY(a)),
          new Phaser.Geom.Point(this.projX(b, -HALF_ROAD), this.projY(b)),
          new Phaser.Geom.Point(this.projX(b, HALF_ROAD), this.projY(b)),
          new Phaser.Geom.Point(this.projX(a, HALF_ROAD), this.projY(a)),
        ],
        true
      );
    }

    // ---- glowing lane trails
    // Three continuous ribbons of light running to the horizon, laid down in
    // widening passes so the core reads hot and the spill reads like bloom.
    const trail = (lx, w, colour, alpha) => {
      const wN = w * this.scaleAt(zNear);
      const wF = w * this.scaleAt(zFar);
      g.fillStyle(colour, alpha);
      g.fillPoints(
        [
          new Phaser.Geom.Point(this.projX(zNear, lx) - wN, yNear),
          new Phaser.Geom.Point(this.projX(zFar, lx) - wF, yFar),
          new Phaser.Geom.Point(this.projX(zFar, lx) + wF, yFar),
          new Phaser.Geom.Point(this.projX(zNear, lx) + wN, yNear),
        ],
        true
      );
    };
    for (const lx of [-C.LANE_W / 2, C.LANE_W / 2]) {
      trail(lx, 34, 0xff9a2e, 0.16);
      trail(lx, 18, 0xffb347, 0.3);
      trail(lx, 9, 0xffd873, 0.65);
      trail(lx, 4, 0xfff4cf, 0.95);
    }

    // pulses of light chasing down the trails — this is what sells the speed
    const dash = 260;
    for (const lx of [-C.LANE_W / 2, C.LANE_W / 2]) {
      for (let i = -1; i < 20; i++) {
        const z0 = i * dash - (this.scroll % dash);
        const z1 = z0 + dash * 0.42;
        if (z1 < zNear || z0 > zFar) continue;
        const a = Math.max(z0, zNear);
        const b = Math.min(z1, zFar);
        const wA = 11 * this.scaleAt(a);
        const wB = 11 * this.scaleAt(b);
        g.fillStyle(0xfff8e2, 0.55);
        g.fillPoints(
          [
            new Phaser.Geom.Point(this.projX(a, lx) - wA, this.projY(a)),
            new Phaser.Geom.Point(this.projX(b, lx) - wB, this.projY(b)),
            new Phaser.Geom.Point(this.projX(b, lx) + wB, this.projY(b)),
            new Phaser.Geom.Point(this.projX(a, lx) + wA, this.projY(a)),
          ],
          true
        );
      }
    }

    // kerb lines
    for (const ex of [-HALF_ROAD, HALF_ROAD]) {
      const wN = 8 * this.scaleAt(zNear);
      const wF = 8 * this.scaleAt(zFar);
      g.fillStyle(0xe8d8b4, 0.85);
      g.fillPoints(
        [
          new Phaser.Geom.Point(this.projX(zNear, ex) - wN, yNear),
          new Phaser.Geom.Point(this.projX(zFar, ex) - wF, yFar),
          new Phaser.Geom.Point(this.projX(zFar, ex) + wF, yFar),
          new Phaser.Geom.Point(this.projX(zNear, ex) + wN, yNear),
        ],
        true
      );
    }
  }

  updateBackground() {
    this.sky.x = C.GAME_W / 2 - this.camX * 0.05;
    this.skyline.x = C.GAME_W / 2 - this.camX * 0.22;
    this.haze.x = C.GAME_W / 2 - this.camX * 0.1;
    this.sunGlow.x = C.GAME_W / 2 - 250 - this.camX * 0.05;
    // the pool of light on the tarmac breathes with the speed
    this.sunPool.setAlpha(0.13 + Math.min(0.12, (this.speed * this.speedMult) / 22000));
  }

  // -------------------------------------------------------------- game over

  gameOver() {
    if (this.over) return;
    this.over = true;
    this.heat = C.HEAT_MAX;

    audio.stopMusic();
    audio.sfx('voice_jaldi', 1);
    audio.flash();

    this.flash.setAlpha(0.9);
    this.tweens.add({ targets: this.flash, alpha: 0, duration: 500 });
    this.cameras.main.shake(320, 0.016);

    if (this.raviS.anims.isPlaying) this.raviS.anims.stop();
    this.raviS.setTexture('ravi_stumble');
    if (this.repS.anims.isPlaying) this.repS.anims.stop();
    this.repS.setTexture('rep_lunge');
    if (this.camS.anims.isPlaying) this.camS.anims.stop();
    this.dust.stop();
    this.say('Sir ek interview!!', 2600);

    const stats = { score: this.score, meters: this.meters, coins: this.coins };
    this.time.delayedCall(900, () => {
      this.scene.stop('UI');
      this.scene.start('GameOver', stats);
    });
  }
}
