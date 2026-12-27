import { CANVAS, DIAL, PALETTE } from '../constants.js';

/**
 * Convert a dial angle (0 = far left, 90 = straight up, 180 = far right)
 * and radius into rounded logical canvas pixel coordinates.
 * Reusable for both dial markers and the needle.
 */
export function angleToPixel(angleDeg, radius, cx = DIAL.CENTER_X, cy = DIAL.CENTER_Y) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: Math.round(cx - Math.cos(rad) * radius),
    y: Math.round(cy - Math.sin(rad) * radius),
  };
}

/**
 * Map the angular distance from the target to its palette color.
 * Bands are naturally clamped to [0, 180] because only pixels inside
 * the upper semicircle are tested.
 */
function getBandColor(angleDeg, targetAngle) {
  const diff = Math.abs(angleDeg - targetAngle);
  if (diff <= DIAL.BAND_4_HALF_DEG) return PALETTE.YELLOW;
  if (diff <= DIAL.BAND_3_HALF_DEG) return PALETTE.PINK;
  if (diff <= DIAL.BAND_2_HALF_DEG) return PALETTE.MAGENTA;
  return PALETTE.DARK;
}

/**
 * Render the static pixel-stepped semicircle dial and scoring bands
 * onto the 320x180 canvas without anti-aliased strokes.
 */
export function renderDial(ctx, targetAngle) {
  ctx.fillStyle = PALETTE.INDIGO;
  ctx.fillRect(0, 0, CANVAS.WIDTH, CANVAS.HEIGHT);

  const cx = DIAL.CENTER_X;
  const cy = DIAL.CENTER_Y;
  const outerR = DIAL.RADIUS;
  const innerR = outerR - DIAL.BORDER_THICKNESS;
  const outerRSq = outerR * outerR;
  const innerRSq = innerR * innerR;

  for (let py = cy - outerR; py <= cy; py += 1) {
    // Canvas Y grows downward, so dy is positive upward from the dial base.
    const dy = cy - py;
    let runStart = null;
    let runColor = null;

    for (let px = cx - outerR; px <= cx + outerR; px += 1) {
      const dx = px - cx;
      const distSq = dx * dx + dy * dy;

      let color = null;
      if (distSq <= outerRSq) {
        if (distSq > innerRSq || dy < DIAL.BORDER_THICKNESS) {
          color = PALETTE.BLACK;
        } else {
          // -dx maps far left (dx < 0) to 0 deg and far right (dx > 0) to 180 deg.
          const angleDeg = (Math.atan2(dy, -dx) * 180) / Math.PI;
          color = getBandColor(angleDeg, targetAngle);
        }
      }

      if (color === runColor) continue;

      if (runColor !== null) {
        ctx.fillStyle = runColor;
        ctx.fillRect(runStart, py, px - runStart, 1);
      }
      runStart = px;
      runColor = color;
    }

    if (runColor !== null) {
      ctx.fillStyle = runColor;
      ctx.fillRect(runStart, py, cx + outerR + 1 - runStart, 1);
    }
  }
}

/**
 * Compute integer pixel coordinates along a line using Bresenham's algorithm
 * so the needle renders with crisp stepped pixels and no anti-aliasing.
 */
function traceLinePixels(x0, y0, x1, y1) {
  const points = [];
  let x = x0;
  let y = y0;
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const stepX = x0 < x1 ? 1 : -1;
  const stepY = y0 < y1 ? 1 : -1;
  let err = dx - dy;

  while (true) {
    points.push({ x, y });
    if (x === x1 && y === y1) break;
    const err2 = err * 2;
    if (err2 > -dy) {
      err -= dy;
      x += stepX;
    }
    if (err2 < dx) {
      err += dx;
      y += stepY;
    }
  }

  return points;
}

function drawPixelDisc(ctx, cx, cy, radius, color) {
  const rSq = radius * radius;
  ctx.fillStyle = color;
  for (let py = cy - radius; py <= cy + radius; py += 1) {
    const dy = py - cy;
    let runStart = null;
    for (let px = cx - radius; px <= cx + radius; px += 1) {
      const dx = px - cx;
      const inside = dx * dx + dy * dy <= rSq;
      if (inside && runStart === null) {
        runStart = px;
      } else if (!inside && runStart !== null) {
        ctx.fillRect(runStart, py, px - runStart, 1);
        runStart = null;
      }
    }
    if (runStart !== null) {
      ctx.fillRect(runStart, py, cx + radius + 1 - runStart, 1);
    }
  }
}

/**
 * Render the pixel-stepped needle in off-white with a near-black outline.
 * Uses a 2px core so it remains clearly legible at 1x mobile scale.
 */
export function renderNeedle(ctx, angleDeg) {
  const cx = DIAL.CENTER_X;
  const cy = DIAL.CENTER_Y;
  const tip = angleToPixel(angleDeg, DIAL.NEEDLE_LENGTH, cx, cy);
  const points = traceLinePixels(cx, cy, tip.x, tip.y);

  // Pass 1: near-black 1px outline around a 2x2 core (4x4 stamp).
  ctx.fillStyle = PALETTE.BLACK;
  for (let i = 0; i < points.length; i += 1) {
    ctx.fillRect(points[i].x - 1, points[i].y - 1, 4, 4);
  }
  drawPixelDisc(ctx, cx, cy, DIAL.NEEDLE_PIVOT_RADIUS, PALETTE.BLACK);

  // Pass 2: off-white 2x2 pixel-stepped core and inner pivot hub.
  ctx.fillStyle = PALETTE.WHITE;
  for (let i = 0; i < points.length; i += 1) {
    ctx.fillRect(points[i].x, points[i].y, 2, 2);
  }
  drawPixelDisc(ctx, cx, cy, DIAL.NEEDLE_PIVOT_RADIUS - 2, PALETTE.WHITE);
}
