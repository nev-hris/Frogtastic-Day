import { Graphics } from 'pixi.js';
import { COLORS } from '../config.js';
import { art, fit } from './art.js';

// Small placeholder drawings used by the to-do list hints (and the feather item).
// Each one is drawn around (0, 0) and is roughly 60px big.

const LINE = { width: 5, color: COLORS.outline, cap: 'round', join: 'round' };

export function drawMusicNote() {
  if (art['shared/music-note']) return fit('shared/music-note', { width: 46, ay: 0.5 });
  return new Graphics()
    .ellipse(-10, 18, 14, 10).fill(COLORS.outline)
    .moveTo(3, 16).lineTo(3, -26).stroke(LINE)
    .moveTo(3, -26).quadraticCurveTo(22, -18, 18, -2).stroke(LINE);
}

export function drawFeather() {
  if (art['level1/feather']) return fit('level1/feather', { width: 64, ay: 0.5 });
  return new Graphics()
    .moveTo(-22, 26).quadraticCurveTo(-26, -12, 18, -30).quadraticCurveTo(22, 6, -22, 26)
    .fill(0xf4efe4).stroke(LINE)
    .moveTo(-28, 34).quadraticCurveTo(-6, 2, 16, -24).stroke({ ...LINE, width: 3 });
}

export function drawWind() {
  if (art['shared/wind-line']) {
    const s = fit('shared/wind-line', { width: 64, ay: 0.5 });
    s.tint = 0x7fa7c9; // white wind wouldn't show on the paper note
    return s;
  }
  return new Graphics()
    .moveTo(-30, -14).lineTo(12, -14).quadraticCurveTo(28, -14, 25, -26).quadraticCurveTo(20, -36, 11, -28).stroke(LINE)
    .moveTo(-30, 2).lineTo(22, 2).stroke(LINE)
    .moveTo(-30, 18).lineTo(4, 18).quadraticCurveTo(20, 18, 17, 30).quadraticCurveTo(12, 38, 4, 31).stroke(LINE);
}

export function drawCheck() {
  if (art['ui/check']) return fit('ui/check', { width: 66, ay: 0.5 });
  return new Graphics()
    .moveTo(-24, 0).lineTo(-6, 18).lineTo(28, -26)
    .stroke({ width: 9, color: COLORS.crayonRed, cap: 'round', join: 'round' });
}
