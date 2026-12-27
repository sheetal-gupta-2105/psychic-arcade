import { DIAL } from '../constants.js';

function clampWholeAngle(angleDeg) {
  return Math.max(DIAL.MIN_ANGLE, Math.min(DIAL.MAX_ANGLE, Math.round(angleDeg)));
}

/**
 * Convert a PointerEvent position into a rounded dial angle (0 to 180 deg).
 * Subtracts the canvas border offset (clientLeft/clientTop) and divides by the
 * integer scale factor to map CSS pixels to 320x180 logical pixels.
 */
function pointerToAngle(event, canvas, scale) {
  const rect = canvas.getBoundingClientRect();
  const cssX = event.clientX - rect.left - canvas.clientLeft;
  const cssY = event.clientY - rect.top - canvas.clientTop;

  const logicalX = cssX / scale;
  const logicalY = cssY / scale;

  const dx = logicalX - DIAL.CENTER_X;
  // Clamp dy >= 0 so dragging slightly below the baseline stays at 0 or 180 deg
  // instead of wrapping into negative angles.
  const dy = Math.max(0, DIAL.CENTER_Y - logicalY);

  const angleDeg = (Math.atan2(dy, -dx) * 180) / Math.PI;
  return clampWholeAngle(angleDeg);
}

/**
 * Attach unified Pointer Events (mouse, touch, pen) and keyboard arrow support
 * to the dial canvas.
 */
export function attachDialInput({ canvas, getScale, getAngle, onAngleChange }) {
  let activePointerId = null;

  const handlePointerDown = (event) => {
    if (activePointerId !== null) return;
    activePointerId = event.pointerId;
    canvas.setPointerCapture(event.pointerId);
    canvas.focus({ preventScroll: true });
    onAngleChange(pointerToAngle(event, canvas, getScale()));
  };

  const handlePointerMove = (event) => {
    if (event.pointerId !== activePointerId) return;
    onAngleChange(pointerToAngle(event, canvas, getScale()));
  };

  const handlePointerEnd = (event) => {
    if (event.pointerId !== activePointerId) return;
    activePointerId = null;
  };

  const handleKeyDown = (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();

    const step = event.shiftKey ? DIAL.KEY_SHIFT_STEP_DEG : DIAL.KEY_STEP_DEG;
    const delta = event.key === 'ArrowLeft' ? -step : step;
    onAngleChange(clampWholeAngle(getAngle() + delta));
  };

  canvas.addEventListener('pointerdown', handlePointerDown);
  canvas.addEventListener('pointermove', handlePointerMove);
  canvas.addEventListener('pointerup', handlePointerEnd);
  canvas.addEventListener('pointercancel', handlePointerEnd);
  canvas.addEventListener('keydown', handleKeyDown);
}
