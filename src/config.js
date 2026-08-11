// "JALDI THE LATE" — global tuning constants.
// Everything gameplay-facing that you might want to tweak lives here.

export const GAME_W = 720;
export const GAME_H = 1280;

// ---- Pseudo-3D projection -------------------------------------------------
// The camera sits behind the runner. World depth `z` grows toward the horizon.
export const HORIZON_Y = 430;
export const GROUND_Y = 1150; // screen y of a z=0 ground contact point
export const CAM_D = 620; // focal length; larger = flatter perspective
export const PLAYER_Z = 60;

export const LANE_W = 190;
export const LANE_X = [-LANE_W, 0, LANE_W];

export const SPAWN_Z = 3400;
export const DESPAWN_Z = -160;

// ---- Runner ---------------------------------------------------------------
export const SPEED_START = 760; // world units / second
export const SPEED_MAX = 2350;
export const SPEED_RAMP_EVERY = 20; // seconds
export const SPEED_RAMP_MULT = 1.065; // +6.5% per ramp
export const METERS_PER_UNIT = 1 / 62;

export const JUMP_V = 1080;
export const GRAVITY = 2900;
export const JUMP_CLEAR_H = 62; // yOff needed to clear a jumpable obstacle
export const SLIDE_TIME = 0.62;
export const STUMBLE_TIME = 0.75;
export const LANE_SWITCH_TIME = 0.16;

// ---- Reporter / heat ------------------------------------------------------
export const HEAT_MAX = 100;
export const HEAT_DECAY = 3.4; // per second while running clean
export const HEAT_BOOST_DRAIN = 14; // extra per second while boosting
export const HEAT_ON_STUMBLE = 26;
export const HEAT_ON_LUNGE_HIT = 15;
export const HEAT_ON_LUNGE_DODGE = -7;
export const HEAT_ON_BOMB = -32;

export const GAP_FAR = 640; // reporter z-gap at heat 0
export const GAP_CAUGHT = 55; // reporter z-gap at heat 100 (mic in the face)
export const CHASE_SPACING = 190; // reporter → cameraman z-gap (three-deep column)

export const LUNGE_MIN = 15;
export const LUNGE_MAX = 20;
export const LUNGE_WARN = 1.25; // seconds of telegraph before the mic thrust
export const DODGE_WINDOW = 0.65; // recent lane-change/jump counts as a dodge

// ---- Levels ---------------------------------------------------------------
// The HUD counts levels within a "session"; clearing all five rolls over into
// the next session and the run keeps going (it is still an endless runner).
export const LEVELS_PER_SESSION = 5;
export const LEVEL_METERS = 350; // metres per level

// ---- Score multiplier -----------------------------------------------------
// Medallions collected in quick succession stack the multiplier shown next to
// the star in the HUD. Miss a beat and it drops back to x1.
export const MULT_MAX = 12;
export const MULT_STEP = 4; // medallions needed per multiplier step
export const MULT_WINDOW = 2.6; // seconds of grace before the chain breaks

// ---- Pickups --------------------------------------------------------------
export const COIN_VALUE = 5; // score points per Paisa token
export const SHIELD_TIME = 6.0;
export const BOOST_TIME = 4.0;
export const BOOST_MULT = 1.7;
export const BOMB_STUN = 3.0;

export const POWERUPS = {
  shield: { key: 'shield', label: 'MAUN VRAT', color: 0x53d6a0 },
  boost: { key: 'boost', label: 'HOME FROM WORK', color: 0xffc23d },
  bomb: { key: 'bomb', label: 'NEET AKHBAR', color: 0x6db3ff },
};

// ---- Flavour --------------------------------------------------------------
export const CREATOR_HANDLE = '@latedious'; // shown on share cards — change me

export const GAME_OVER_QUOTES = [
  'Jaldi… the late.',
  'Home from work, very important.',
  'Aaj hamara maun vrat hai.',
  'Paisaan — money follows maah brothaa.',
  'Inha imaandari chala ta babu…',
];

export const REPORTER_LINES = [
  'Sir ek interview?',
  'Sir, sir, ek minute!',
  'Ajit Pawar ke baare mein kya kahenge?',
  'Sir, budget session pe comment?',
  'Ek byte de dijiye sir!',
];

export const STUMBLE_LINES = ['Arre!', 'Hatt!', 'Maun vrat!', 'Bhaago!'];

// Obstacle signage — every blocker on the road carries a line of Lutyens'
// Delhi satire rather than generic street furniture.
export const SIGN_BARRICADE = ['DELHI POLICE', 'VIP MOVEMENT', 'ROAD CLOSED'];
export const SIGN_BARRIER = ['BUDGET SESSION', 'HOUSE ADJOURNED', 'MAUN VRAT ZONE'];
export const SIGN_CART = ['CHAI PE CHARCHA', 'FREE SAMOSA SCHEME', 'CANTEEN SUBSIDY'];

export const STORAGE_KEY = 'jaldi-the-late/v1';
