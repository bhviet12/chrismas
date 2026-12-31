import * as THREE from 'three';

export function createGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const cx = 64;
  const cy = 64;

  // White glow, tinted by each particle's own color
  const grd = ctx.createRadialGradient(cx, cy, 0, cx, cy, 60);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.3, 'rgba(255,255,255,0.8)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, 128, 128);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createTitleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.font = 'bold italic 90px "Times New Roman"';
  ctx.fillStyle = '#FFD700';
  ctx.textAlign = 'center';
  ctx.shadowColor = '#FF0000';
  ctx.shadowBlur = 40;
  ctx.fillText('MERRY CHRISTMAS', 512, 130);

  return new THREE.CanvasTexture(canvas);
}

export function createStarTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#FFE680';
  ctx.shadowColor = '#FFE9A0';
  ctx.shadowBlur = 20;
  ctx.beginPath();

  const cx = 64;
  const cy = 64;
  const outer = 50;
  const inner = 20;

  for (let i = 0; i < 5; i++) {
    ctx.lineTo(
      cx + Math.cos(((18 + i * 72) / 180) * Math.PI) * outer,
      cy - Math.sin(((18 + i * 72) / 180) * Math.PI) * outer
    );
    ctx.lineTo(
      cx + Math.cos(((54 + i * 72) / 180) * Math.PI) * inner,
      cy - Math.sin(((54 + i * 72) / 180) * Math.PI) * inner
    );
  }

  ctx.closePath();
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
