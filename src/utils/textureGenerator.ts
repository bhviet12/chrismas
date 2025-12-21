import * as THREE from 'three';
import type { TextureType } from '../types';

export function createCustomTexture(type: TextureType): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const cx = 64;
  const cy = 64;

  if (type === 'gold') {
    // Gold glow gradient
    const grd = ctx.createRadialGradient(cx, cy, 0, cx, cy, 40);
    grd.addColorStop(0, '#FFFFFF');
    grd.addColorStop(0.2, '#FFFFE0');
    grd.addColorStop(0.5, '#FFD700');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, 128, 128);
  } else if (type === 'red') {
    // Red light gradient
    const grd = ctx.createRadialGradient(cx, cy, 0, cx, cy, 50);
    grd.addColorStop(0, '#FFAAAA');
    grd.addColorStop(0.3, '#FF0000');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, 128, 128);
  } else if (type === 'gift') {
    // Gift box pattern
    ctx.fillStyle = '#D32F2F';
    ctx.fillRect(20, 20, 88, 88);
    ctx.fillStyle = '#FFD700';
    ctx.fillRect(54, 20, 20, 88); // Vertical ribbon
    ctx.fillRect(20, 54, 88, 20); // Horizontal ribbon
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, 88, 88);
  }

  return new THREE.CanvasTexture(canvas);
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

  ctx.fillStyle = '#FFFF00';
  ctx.shadowColor = '#FFF';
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

  return new THREE.CanvasTexture(canvas);
}

export function createLoveTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.font = 'bold 120px "Segoe UI", sans-serif';
  ctx.fillStyle = '#FF69B4';
  ctx.textAlign = 'center';
  ctx.shadowColor = '#FF1493';
  ctx.shadowBlur = 40;
  ctx.fillText('I LOVE YOU ❤️', 512, 130);

  return new THREE.CanvasTexture(canvas);
}
