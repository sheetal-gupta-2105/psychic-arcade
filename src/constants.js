export const GAME_NAME = 'Psychic Arcade';

// Mirrors the 8-color palette in src/styles/tokens.css.
// Never write raw hex values anywhere else in JS.
export const PALETTE = Object.freeze({
  INDIGO: '#5003c0',
  MAGENTA: '#ab03a9',
  PINK: '#ff467a',
  YELLOW: '#ffd51e',
  GREEN: '#2ee66b',
  BLACK: '#0d0221',
  WHITE: '#fff4e0',
  DARK: '#2a0a5e',
});

export const CANVAS = Object.freeze({
  WIDTH: 320,
  HEIGHT: 180,
});

// Dial geometry and angle convention:
// 0 deg = far left, 90 deg = straight up, 180 deg = far right.
export const DIAL = Object.freeze({
  MIN_ANGLE: 0,
  MAX_ANGLE: 180,
  CENTER_X: 160,
  CENTER_Y: 152,
  RADIUS: 120,
  BORDER_THICKNESS: 2,
  // Half-widths (in degrees) from the target center for each scoring band.
  BAND_4_HALF_DEG: 5,
  BAND_3_HALF_DEG: 14,
  BAND_2_HALF_DEG: 24,
  EXAMPLE_TARGET_ANGLE: 90,
  INITIAL_NEEDLE_ANGLE: 90,
  NEEDLE_LENGTH: 110,
  NEEDLE_PIVOT_RADIUS: 5,
  KEY_STEP_DEG: 1,
  KEY_SHIFT_STEP_DEG: 5,
});
