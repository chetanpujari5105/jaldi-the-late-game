// Layered audio: meme clips (mp3, via Phaser) on one bus, tiny synthesised
// blips (WebAudio) on another, so a stinger never ducks the chase theme.

export const AUDIO_FILES = [
  ['menu_loop', 'assets/audio/menu_loop.mp3'],
  ['chase_loop', 'assets/audio/chase_loop.mp3'],
  ['sfx_money', 'assets/audio/sfx_money.mp3'],
  ['sfx_lunge', 'assets/audio/sfx_lunge.mp3'],
  ['sfx_stumble', 'assets/audio/sfx_stumble.mp3'],
  ['sfx_victory', 'assets/audio/sfx_victory.mp3'],
  ['voice_jaldi', 'assets/audio/voice_jaldi_the_late.mp3'],
];

class AudioBus {
  constructor() {
    this.scene = null;
    this.music = null;
    this.musicKey = null;
    this.muted = false;
    this.ctx = null;
  }

  attach(scene) {
    this.scene = scene;
    const sm = scene.sound;
    if (sm && sm.context) this.ctx = sm.context;
  }

  setMuted(m) {
    this.muted = m;
    if (this.scene) this.scene.sound.mute = m;
  }

  // Volume is set directly rather than tweened: the music object outlives the
  // scene that started it, and a scene shutdown would kill a tween mid-fade.
  playMusic(key, volume = 0.42) {
    if (!this.scene) return;
    if (this.musicKey === key && this.music && this.music.isPlaying) return;
    this.stopMusic();
    try {
      this.music = this.scene.sound.add(key, { loop: true, volume });
      this.music.play();
      this.musicKey = key;
      this.musicVol = volume;
    } catch (e) {
      /* audio not unlocked yet — harmless */
    }
  }

  stopMusic() {
    const m = this.music;
    if (!m) return;
    this.music = null;
    this.musicKey = null;
    m.destroy();
  }

  /** Dip the music under a voice stinger, then restore. */
  duckMusic(to = 0.13, hold = 900) {
    const m = this.music;
    if (!m || !this.scene) return;
    const back = this.musicVol ?? 0.42;
    m.setVolume(to);
    this.scene.time.delayedCall(hold, () => {
      if (this.music === m) m.setVolume(back);
    });
  }

  sfx(key, volume = 0.9) {
    if (!this.scene) return;
    try {
      this.scene.sound.play(key, { volume });
    } catch (e) {
      /* ignore */
    }
  }

  // ---- synthesised UI blips -------------------------------------------------
  blip({ freq = 660, to = null, dur = 0.12, type = 'square', gain = 0.09, delay = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise({ dur = 0.22, gain = 0.06, hp = 900 } = {}) {
    if (!this.ctx || this.muted) return;
    const n = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = hp;
    const g = this.ctx.createGain();
    g.gain.value = gain;
    src.connect(f).connect(g).connect(this.ctx.destination);
    src.start();
  }

  coin(pitchStep = 0) {
    this.blip({ freq: 880 + pitchStep * 40, to: 1320 + pitchStep * 40, dur: 0.09, gain: 0.07 });
  }
  jump() {
    this.blip({ freq: 320, to: 720, dur: 0.16, type: 'triangle', gain: 0.08 });
  }
  slide() {
    this.noise({ dur: 0.3, gain: 0.05, hp: 1400 });
  }
  swipe() {
    this.noise({ dur: 0.1, gain: 0.03, hp: 2200 });
  }
  powerup() {
    [523, 659, 784, 1046].forEach((f, i) =>
      this.blip({ freq: f, dur: 0.16, type: 'triangle', gain: 0.075, delay: i * 0.055 })
    );
  }
  flash() {
    this.noise({ dur: 0.18, gain: 0.09, hp: 3000 });
    this.blip({ freq: 1800, to: 300, dur: 0.14, type: 'sine', gain: 0.05 });
  }
  thud() {
    this.blip({ freq: 180, to: 60, dur: 0.24, type: 'sawtooth', gain: 0.1 });
    this.noise({ dur: 0.2, gain: 0.05, hp: 400 });
  }
  ui() {
    this.blip({ freq: 520, to: 780, dur: 0.09, type: 'square', gain: 0.06 });
  }
}

export const audio = new AudioBus();
