import './styles/tokens.css';
import './styles/cabinet.css';
import { CANVAS, DIAL, GAME_NAME } from './constants.js';
import { renderDial, renderNeedle } from './ui/dial.js';
import { attachDialInput } from './ui/input.js';

const FRAME_CHROME_PX = 36;

function computeIntegerScale(viewportWidth, viewportHeight) {
  const availableWidth = viewportWidth - FRAME_CHROME_PX;
  const availableHeight = viewportHeight - FRAME_CHROME_PX;
  const maxScaleX = Math.floor(availableWidth / CANVAS.WIDTH);
  const maxScaleY = Math.floor(availableHeight / CANVAS.HEIGHT);
  return Math.max(1, Math.min(maxScaleX, maxScaleY));
}

function init() {
  document.title = GAME_NAME;

  const app = document.getElementById('app');
  const canvas = document.createElement('canvas');
  canvas.className = 'dial-canvas';
  canvas.width = CANVAS.WIDTH;
  canvas.height = CANVAS.HEIGHT;
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'slider');
  canvas.setAttribute('aria-label', `${GAME_NAME} dial needle`);
  canvas.setAttribute('aria-valuemin', String(DIAL.MIN_ANGLE));
  canvas.setAttribute('aria-valuemax', String(DIAL.MAX_ANGLE));

  // TEMP: remove before release
  const debugReadout = document.createElement('p');
  debugReadout.className = 'debug-angle';

  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  let currentScale = 1;
  let needleAngle = DIAL.INITIAL_NEEDLE_ANGLE;

  const applyScale = () => {
    currentScale = computeIntegerScale(window.innerWidth, window.innerHeight);
    canvas.style.width = `${CANVAS.WIDTH * currentScale}px`;
    canvas.style.height = `${CANVAS.HEIGHT * currentScale}px`;
  };

  const render = () => {
    renderDial(ctx, DIAL.EXAMPLE_TARGET_ANGLE);
    renderNeedle(ctx, needleAngle);
    canvas.setAttribute('aria-valuenow', String(needleAngle));
    // TEMP: remove before release
    debugReadout.textContent = `Needle angle: ${needleAngle}°`;
  };

  const setNeedleAngle = (nextAngle) => {
    if (nextAngle === needleAngle) return;
    needleAngle = nextAngle;
    render();
  };

  applyScale();
  window.addEventListener('resize', applyScale);

  app.appendChild(canvas);
  app.appendChild(debugReadout);

  attachDialInput({
    canvas,
    getScale: () => currentScale,
    getAngle: () => needleAngle,
    onAngleChange: setNeedleAngle,
  });

  render();
}

init();
