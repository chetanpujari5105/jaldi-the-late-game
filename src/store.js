// localStorage persistence: high score, lifetime Paisa, local leaderboard.

import { STORAGE_KEY } from './config.js';

const DEFAULTS = {
  best: 0,
  bestMeters: 0,
  totalCoins: 0,
  runs: 0,
  muted: false,
  board: [], // [{score, meters, coins, at}]
};

function read() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULTS };
    return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch (e) {
    return { ...DEFAULTS };
  }
}

function write(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    /* private mode — scores just won't persist */
  }
}

export const store = {
  get() {
    return read();
  },

  setMuted(muted) {
    const d = read();
    d.muted = muted;
    write(d);
  },

  /** Record a finished run. Returns { isBest, best, rank }. */
  submit({ score, meters, coins }) {
    const d = read();
    const isBest = score > d.best;
    d.best = Math.max(d.best, score);
    d.bestMeters = Math.max(d.bestMeters, meters);
    d.totalCoins += coins;
    d.runs += 1;
    d.board.push({ score, meters, coins, at: Date.now() });
    d.board.sort((a, b) => b.score - a.score);
    d.board = d.board.slice(0, 5);
    write(d);
    const rank = d.board.findIndex((e) => e.score === score) + 1;
    return { isBest, best: d.best, rank: rank || 0, board: d.board };
  },
};
