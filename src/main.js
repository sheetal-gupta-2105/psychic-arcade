import './styles/tokens.css';
import './styles/cabinet.css';
import { CANVAS, DIAL, GAME_NAME } from './constants.js';
import { renderDial } from './ui/dial.js';

const FRAME_CHROME_PX = 24;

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
  canvas.setAttribute('aria-label', `${GAME_NAME} dial`);

  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const applyScale = () => {
    const scale = computeIntegerScale(window.innerWidth, window.innerHeight);
    canvas.style.width = `${CANVAS.WIDTH * scale}px`;
    canvas.style.height = `${CANVAS.HEIGHT * scale}px`;
  };

  applyScale();
  window.addEventListener('resize', applyScale);

  app.appendChild(canvas);
  renderDial(ctx, DIAL.EXAMPLE_TARGET_ANGLE);
}

init();
