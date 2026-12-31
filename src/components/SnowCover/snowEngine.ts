const CELL = 8; // pixels per snow cell
const COVER_SECONDS = 2.2; // time to white out the screen
const REFILL_SECONDS = 18; // time for untouched snow to cover the page again
const PARK_AFTER = 0.6; // the ball rolls out of the way once no snow is being wiped
const CLEAR_AT = 0.88; // wiped share that counts as done
const REST_RADIUS = 28;
// Center of the resting ball, matches .ball in the CSS
const REST_RIGHT = 52;
const REST_BOTTOM = 116;

type Phase = 'covering' | 'wiping' | 'gathering' | 'resting' | 'returning';

export type SnowEvent = 'covered' | 'wiped' | 'cleared';

interface Flake {
  x: number;
  y: number;
  r: number;
  speed: number;
  sway: number;
}

export interface SnowEngine {
  wipe: (x: number, y: number) => void;
  lift: () => void;
  /** Whether snow hides this point, so it should not be clickable */
  isCovered: (x: number, y: number) => boolean;
  /** Someone is using the page: stop building up snow */
  stopRefill: () => void;
  restart: () => void;
  /** Snow gradually covers the page again */
  snowBack: () => void;
  destroy: () => void;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function createSnowEngine(
  canvas: HTMLCanvasElement,
  onEvent: (event: SnowEvent) => void
): SnowEngine {
  const ctx = canvas.getContext('2d')!;
  const layer = document.createElement('canvas');
  const layerCtx = layer.getContext('2d')!;

  let width = 0;
  let height = 0;
  let cols = 0;
  let rows = 0;
  let snow = new Float32Array(0); // 0 = clear, 1 = covered
  let grain = new Float32Array(0); // uneven build-up
  let image = layerCtx.createImageData(1, 1);
  let flakes: Flake[] = [];

  let phase: Phase = 'covering';
  let phaseTime = 0;
  let sinceWipe = 0;
  let refilling = false;
  let wiped = 0;
  let pointer: { x: number; y: number } | null = null;
  let frame = 0;
  let last = performance.now();

  const ball = { x: 0, y: 0, r: 0, targetX: 0, targetY: 0, shown: false };
  // Specks on the ball's surface, turned as it rolls
  const specks = Array.from({ length: 90 }, () => {
    const z = Math.random() * 2 - 1;
    const a = Math.random() * Math.PI * 2;
    const s = Math.sqrt(1 - z * z);
    return { x: s * Math.cos(a), y: s * Math.sin(a), z, size: 0.03 + Math.random() * 0.07 };
  });

  const resetFlake = (flake: Flake, anywhere: boolean) => {
    flake.x = Math.random() * width;
    flake.y = anywhere ? Math.random() * height : -10;
  };

  const resize = () => {
    const oldSnow = snow;
    const oldCols = cols;
    const oldRows = rows;
    width = window.innerWidth;
    height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.ceil(width / CELL);
    rows = Math.ceil(height / CELL);
    layer.width = cols;
    layer.height = rows;
    image = layerCtx.createImageData(cols, rows);

    snow = new Float32Array(cols * rows);
    grain = new Float32Array(cols * rows);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        // Soft drifts plus fine noise
        const drift = Math.sin(x * 0.13 + Math.sin(y * 0.09) * 2) * Math.cos(y * 0.11 + x * 0.04);
        grain[i] = clamp(0.5 + drift * 0.35 + (Math.random() - 0.5) * 0.3, 0, 1);
        if (oldCols) {
          const ox = Math.floor((x / cols) * oldCols);
          const oy = Math.floor((y / rows) * oldRows);
          snow[i] = oldSnow[oy * oldCols + ox];
        }
      }
    }
    flakes = Array.from({ length: Math.round(clamp(width / 7, 60, 220)) }, () => {
      const flake = {
        x: 0,
        y: 0,
        r: 1.5 + Math.random() * 3,
        speed: 90 + Math.random() * 160,
        sway: Math.random() * 6,
      };
      resetFlake(flake, true);
      return flake;
    });
    if (phase === 'resting') {
      ball.x = width - REST_RIGHT;
      ball.y = height - REST_BOTTOM;
      draw();
    }
  };

  /** Calls back with the falloff (1 at the center) for each cell in a circle. */
  const stamp = (px: number, py: number, radius: number, fn: (i: number, f: number) => void) => {
    const x0 = Math.max(0, Math.floor((px - radius) / CELL));
    const x1 = Math.min(cols - 1, Math.ceil((px + radius) / CELL));
    const y0 = Math.max(0, Math.floor((py - radius) / CELL));
    const y1 = Math.min(rows - 1, Math.ceil((py + radius) / CELL));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const d = Math.hypot((x + 0.5) * CELL - px, (y + 0.5) * CELL - py) / radius;
        if (d < 1) fn(y * cols + x, 1 - d);
      }
    }
  };

  const wipe = (x: number, y: number) => {
    if (phase === 'returning') {
      // Touched early: the light dusting melts. Otherwise it must be wiped again.
      phase = wiped > 0.5 ? 'gathering' : 'wiping';
      refilling = false;
      phaseTime = 0;
    }
    if (phase !== 'wiping') return;
    if (!ball.shown) {
      ball.shown = true;
      ball.x = x;
      ball.y = y;
      onEvent('wiped');
    }
    let removed = 0;
    const from = pointer ?? { x, y };
    const radius = Math.max(36, Math.min(width, height) * 0.07) + ball.r * 0.5;
    const steps = Math.max(1, Math.ceil(Math.hypot(x - from.x, y - from.y) / (radius * 0.4)));
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      stamp(from.x + (x - from.x) * t, from.y + (y - from.y) * t, radius, (i, f) => {
        const before = snow[i];
        snow[i] *= clamp(1 - f * 3, 0, 1);
        removed += before - snow[i];
      });
    }
    pointer = { x, y };
    if (removed > 1) {
      ball.targetX = x;
      ball.targetY = y;
      sinceWipe = 0;
    }
  };

  const roll = (dx: number, dy: number) => {
    const distance = Math.hypot(dx, dy);
    if (distance < 0.01 || ball.r < 1) return;
    const angle = distance / ball.r;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const ux = dx / distance;
    const uy = dy / distance;
    specks.forEach((p) => {
      const along = p.x * ux + p.y * uy;
      const turned = along * cos + p.z * sin;
      p.z = p.z * cos - along * sin;
      p.x += (turned - along) * ux;
      p.y += (turned - along) * uy;
    });
  };

  const update = (dt: number) => {
    phaseTime += dt;
    sinceWipe += dt;

    if (phase === 'covering') {
      const t = phaseTime / COVER_SECONDS;
      for (let i = 0; i < snow.length; i++) {
        snow[i] = Math.max(snow[i], clamp(t * 1.8 - (1 - grain[i]) * 0.8, 0, 1));
      }
      if (t >= 1) {
        phase = 'wiping';
        wiped = 0;
        pointer = null;
        ball.shown = false;
        ball.r = 0;
        onEvent('covered');
      }
    } else if (phase === 'wiping' || phase === 'returning') {
      const refill = refilling ? dt / REFILL_SECONDS : 0;
      let total = 0;
      for (let i = 0; i < snow.length; i++) {
        if (refill) snow[i] = Math.min(1, snow[i] + refill * (0.5 + grain[i]));
        total += snow[i];
      }
      wiped = 1 - total / snow.length;
      if (wiped < 0.15 && refilling && ball.shown) {
        // Nearly covered again: finish quickly and start over, with the hint
        phase = 'covering';
        phaseTime = 0;
        refilling = false;
      } else if (phase === 'wiping' && wiped >= CLEAR_AT) {
        phase = 'gathering';
        phaseTime = 0;
      }
    } else if (phase === 'gathering') {
      const keep = Math.exp(-dt * 3);
      for (let i = 0; i < snow.length; i++) snow[i] *= keep;
      const left = Math.hypot(ball.targetX - ball.x, ball.targetY - ball.y);
      if (phaseTime > 2 && left < 1 && Math.abs(ball.r - REST_RADIUS) < 0.5) {
        snow.fill(0);
        phase = 'resting';
        onEvent('cleared');
      }
    }

    // Falling flakes add little heaps where they land
    flakes.forEach((flake) => {
      flake.y += flake.speed * dt;
      flake.x += Math.sin(phaseTime * 2 + flake.sway) * 20 * dt;
      if (refilling && Math.random() < dt * 0.5) {
        stamp(flake.x, flake.y, 18 + flake.r * 5, (i, f) => {
          snow[i] = Math.min(1, snow[i] + f * 0.5);
        });
        resetFlake(flake, false);
      } else if (flake.y > height + 10) {
        resetFlake(flake, false);
      }
    });

    // The ball holds exactly the snow that was wiped away
    if (ball.shown && phase !== 'resting') {
      const full = Math.min(width, height) * 0.13;
      const parked =
        (phase === 'gathering' && phaseTime > 0.8) || (phase === 'wiping' && sinceWipe > PARK_AFTER);
      if (parked) {
        ball.targetX = width - REST_RIGHT;
        ball.targetY = height - REST_BOTTOM;
      }
      let targetR = 12 + full * Math.sqrt(clamp(wiped, 0, 1));
      if (phase === 'covering') targetR = 0;
      if (parked) targetR = REST_RADIUS;
      if (phase === 'returning') targetR = REST_RADIUS * Math.sqrt(clamp(wiped, 0, 1));
      ball.r += (targetR - ball.r) * (1 - Math.exp(-dt * 5));
      const ease = 1 - Math.exp(-dt * (parked ? 4 : 14));
      const dx = (ball.targetX - ball.x) * ease;
      const dy = (ball.targetY - ball.y) * ease;
      ball.x += dx;
      ball.y += dy;
      roll(dx, dy);
    }
  };

  const drawSnow = () => {
    const { data } = image;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        const c = snow[i];
        // Light from the top left gives the wiped edges some depth
        const slope = c - (x > 0 && y > 0 ? snow[i - cols - 1] : c);
        const shade = 238 + grain[i] * 14 + slope * 60;
        data[i * 4] = shade - 6;
        data[i * 4 + 1] = shade - 1;
        data[i * 4 + 2] = shade + 6;
        data[i * 4 + 3] = clamp(c * 1.5, 0, 1) * 255;
      }
    }
    layerCtx.putImageData(image, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(layer, 0, 0, cols * CELL, rows * CELL);
  };

  const drawBall = () => {
    const { x, y, r } = ball;
    ctx.save();
    ctx.shadowColor = 'rgba(30, 50, 95, 0.45)';
    ctx.shadowBlur = r * 0.5;
    ctx.shadowOffsetY = r * 0.2;
    const body = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    body.addColorStop(0, '#ffffff');
    body.addColorStop(0.6, '#e8effb');
    body.addColorStop(1, '#a9bbdc');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    specks.forEach((p) => {
      if (p.z <= 0.05) return;
      ctx.fillStyle = `rgba(135, 158, 200, ${0.4 * p.z})`;
      ctx.beginPath();
      ctx.arc(x + p.x * r * 0.95, y + p.y * r * 0.95, p.size * r * (0.4 + 0.6 * p.z), 0, Math.PI * 2);
      ctx.fill();
    });
  };

  const draw = () => {
    ctx.clearRect(0, 0, width, height);
    if (phase !== 'resting') {
      drawSnow();
      const fade = phase === 'gathering' ? clamp(1 - phaseTime, 0, 1) : 1;
      ctx.fillStyle = `rgba(255, 255, 255, ${0.95 * fade})`;
      ctx.beginPath();
      flakes.forEach(({ x, y, r }) => {
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, Math.PI * 2);
      });
      ctx.fill();
    }
    if (ball.shown) drawBall();
  };

  const tick = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    update(dt);
    draw();
    // Nothing moves once the ball is at rest
    if (phase !== 'resting') frame = requestAnimationFrame(tick);
  };

  const restart = () => {
    cancelAnimationFrame(frame);
    phase = 'covering';
    phaseTime = 0;
    refilling = false;
    wiped = 0;
    pointer = null;
    ball.shown = false;
    ball.r = 0;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  resize();
  window.addEventListener('resize', resize);
  restart();

  return {
    wipe,
    lift: () => {
      pointer = null;
    },
    isCovered: (x, y) => {
      if (phase === 'covering') return true;
      if (phase === 'resting') return false;
      const col = clamp(Math.floor(x / CELL), 0, cols - 1);
      const row = clamp(Math.floor(y / CELL), 0, rows - 1);
      return snow[row * cols + col] > 0.35;
    },
    stopRefill: () => {
      if (phase === 'wiping') refilling = false;
    },
    restart,
    snowBack: () => {
      if (phase === 'wiping') refilling = true;
      if (phase !== 'resting') return;
      phase = 'returning';
      phaseTime = 0;
      refilling = true;
      // Start from an empty sky
      flakes.forEach((flake) => {
        flake.y = -Math.random() * height;
      });
      last = performance.now();
      frame = requestAnimationFrame(tick);
    },
    destroy: () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
    },
  };
}
