import * as THREE from 'three';
import type { Config, ParticleGroup, TextureType } from '../types';

// Tree palette: emerald needles with pastel lights
const PALETTES: Record<TextureType, number[]> = {
  leaf: [0x1f7a50, 0x2a9465, 0x3fae7c, 0x17603f, 0x8fd9b0],
  light: [0xffe08a, 0xff8f9c, 0x8fd3ff, 0xf3b6ff, 0xffffff],
};

const TIERS = 6;

export function createParticleSystem(
  scene: THREE.Scene,
  type: TextureType,
  count: number,
  size: number,
  texture: THREE.CanvasTexture,
  config: Config
): ParticleGroup {
  const pPositions: number[] = [];
  const sizes: number[] = [];
  const phases: number[] = [];

  for (let i = 0; i < count; i++) {
    // Tree position
    // Spread by area so the narrow top doesn't blow out to white
    const heightRatio = 1 - Math.sqrt(Math.random());
    const theta = Math.random() * Math.PI * 2;

    // Each tier flares out at its bottom edge, with uneven branch tips
    const tier = Math.floor(heightRatio * TIERS);
    const tierProgress = heightRatio * TIERS - tier;
    const flare = 0.72 + 0.55 * Math.pow(1 - tierProgress, 1.5);
    const branches = 1 + 0.1 * Math.sin(theta * 9 + tier * 2);
    const maxR = (1 - heightRatio) * config.treeBaseRadius * flare * branches;
    const radiusRatio =
      type === 'leaf' ? Math.pow(Math.random(), 0.35) : 0.92 + Math.random() * 0.1;
    const r = maxR * radiusRatio;

    const tx = r * Math.cos(theta);
    const tz = r * Math.sin(theta);
    // Branches droop towards their tips
    const droop = 3 * radiusRatio * radiusRatio * (1 - heightRatio);
    const y = heightRatio * config.treeHeight - config.treeHeight / 2 + 2 - droop;

    pPositions.push(tx, y, tz);
    sizes.push(size);
    phases.push(Math.random() * Math.PI * 2);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pPositions, 3));
  geo.setAttribute('size', new THREE.Float32BufferAttribute(sizes, 1));

  // Initialize colors
  const colors = new Float32Array(count * 3);
  const palette = PALETTES[type].map((hex) => new THREE.Color(hex));
  for (let i = 0; i < count; i++) {
    palette[Math.floor(Math.random() * palette.length)].toArray(colors, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  geo.userData = {
    phases: phases,
    baseColors: colors.slice(),
  };

  const mat = new THREE.PointsMaterial({
    size: size,
    map: texture,
    transparent: true,
    opacity: 1.0,
    vertexColors: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  });

  const points = new THREE.Points(geo, mat) as unknown as ParticleGroup;
  scene.add(points);
  return points;
}

export function updateParticleGroup(
  group: ParticleGroup,
  type: TextureType,
  time: number
): void {
  const colors = group.geometry.attributes.color.array as Float32Array;
  const { phases, baseColors } = group.geometry.userData;

  group.rotation.y += 0.003;

  // Color breathing effects
  for (let i = 0; i < phases.length; i++) {
    let brightness = 1.0;
    if (type === 'light') {
      brightness = 0.5 + 0.5 * Math.sin(time * 3 + phases[i]);
    } else if (type === 'leaf') {
      brightness = 0.85 + 0.35 * Math.sin(time * 4 + phases[i]);
    }
    colors[i * 3] = baseColors[i * 3] * brightness;
    colors[i * 3 + 1] = baseColors[i * 3 + 1] * brightness;
    colors[i * 3 + 2] = baseColors[i * 3 + 2] * brightness;
  }
  group.geometry.attributes.color.needsUpdate = true;
}

export function createDecorations(
  scene: THREE.Scene,
  titleTexture: THREE.CanvasTexture,
  starTexture: THREE.CanvasTexture,
  config: Config
): { starMesh: THREE.Mesh } {
  const titleMat = new THREE.MeshBasicMaterial({
    map: titleTexture,
    transparent: true,
    blending: THREE.AdditiveBlending,
  });
  const titleMesh = new THREE.Mesh(new THREE.PlaneGeometry(60, 15), titleMat);
  titleMesh.position.set(0, 50, 0);
  scene.add(titleMesh);

  const starMat = new THREE.MeshBasicMaterial({
    map: starTexture,
    transparent: true,
    depthWrite: false,
  });
  const starMesh = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), starMat);
  starMesh.position.set(0, config.treeHeight / 2 + 2, 0);
  scene.add(starMesh);

  return { starMesh };
}
