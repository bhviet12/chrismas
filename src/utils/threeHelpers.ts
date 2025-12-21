import * as THREE from 'three';
import type { Config, ParticleGroup, TextureType, SceneState } from '../types';

export function createParticleSystem(
  scene: THREE.Scene,
  type: TextureType,
  count: number,
  size: number,
  texture: THREE.CanvasTexture,
  config: Config
): ParticleGroup {
  const pPositions: number[] = [];
  const pExplodeTargets: number[] = [];
  const pTreeTargets: number[] = [];
  const pHeartTargets: number[] = [];
  const sizes: number[] = [];
  const phases: number[] = [];

  for (let i = 0; i < count; i++) {
    // Tree position
    const h = Math.random() * config.treeHeight;
    const y = h - config.treeHeight / 2;

    const radiusRatio = type === 'gold' ? Math.sqrt(Math.random()) : 0.9 + Math.random() * 0.1;
    const maxR = (1 - h / config.treeHeight) * config.treeBaseRadius;
    const r = maxR * radiusRatio;
    const theta = Math.random() * Math.PI * 2;

    const tx = r * Math.cos(theta);
    const tz = r * Math.sin(theta);
    pTreeTargets.push(tx, y, tz);

    // Explode position (spherical)
    const u = Math.random();
    const v = Math.random();
    const phi = Math.acos(2 * v - 1);
    const lam = 2 * Math.PI * u;

    const radMult = type === 'gift' ? 1.2 : 1.0;
    const rad = config.explodeRadius * Math.cbrt(Math.random()) * radMult;

    const ex = rad * Math.sin(phi) * Math.cos(lam);
    const ey = rad * Math.sin(phi) * Math.sin(lam);
    const ez = rad * Math.cos(phi);
    pExplodeTargets.push(ex, ey, ez);

    // Heart position
    const tHeart = Math.random() * Math.PI * 2;
    let hx = 16 * Math.pow(Math.sin(tHeart), 3);
    let hy = 13 * Math.cos(tHeart) - 5 * Math.cos(2 * tHeart) - 2 * Math.cos(3 * tHeart) - Math.cos(4 * tHeart);

    const rFill = Math.pow(Math.random(), 0.3);
    hx *= rFill;
    hy *= rFill;
    let hz = (Math.random() - 0.5) * 8 * rFill;

    const noise = 1.0;
    hx += (Math.random() - 0.5) * noise;
    hy += (Math.random() - 0.5) * noise;
    hz += (Math.random() - 0.5) * noise;

    const scaleH = 2.2;
    pHeartTargets.push(hx * scaleH, hy * scaleH + 5, hz);

    pPositions.push(tx, y, tz);
    sizes.push(size);
    phases.push(Math.random() * Math.PI * 2);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pPositions, 3));
  geo.setAttribute('size', new THREE.Float32BufferAttribute(sizes, 1));

  // Initialize colors
  const colors = new Float32Array(count * 3);
  const baseColor = new THREE.Color();
  if (type === 'gold') baseColor.setHex(0xffd700);
  else if (type === 'red') baseColor.setHex(0xff0000);
  else baseColor.setHex(0xffffff);

  for (let i = 0; i < count; i++) {
    colors[i * 3] = baseColor.r;
    colors[i * 3 + 1] = baseColor.g;
    colors[i * 3 + 2] = baseColor.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  geo.userData = {
    treeTargets: pTreeTargets,
    explodeTargets: pExplodeTargets,
    heartTargets: pHeartTargets,
    phases: phases,
    baseColor: baseColor,
    baseSize: size,
  };

  const mat = new THREE.PointsMaterial({
    size: size,
    map: texture,
    transparent: true,
    opacity: 1.0,
    vertexColors: true,
    blending: type === 'gift' ? THREE.NormalBlending : THREE.AdditiveBlending,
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
  targetState: SceneState,
  speed: number,
  handRotY: number,
  time: number
): void {
  const positions = group.geometry.attributes.position.array as Float32Array;
  const sizes = group.geometry.attributes.size.array as Float32Array;
  const colors = group.geometry.attributes.color.array as Float32Array;
  const { phases, baseColor, baseSize } = group.geometry.userData;

  // Determine target positions
  let targets: number[];
  if (targetState === 'TREE') {
    targets = group.geometry.userData.treeTargets;
  } else if (targetState === 'HEART') {
    targets = group.geometry.userData.heartTargets;
  } else {
    targets = group.geometry.userData.explodeTargets;
  }

  // Update positions
  for (let i = 0; i < positions.length; i++) {
    positions[i] += (targets[i] - positions[i]) * speed;
  }
  group.geometry.attributes.position.needsUpdate = true;

  const count = positions.length / 3;

  if (targetState === 'TREE') {
    group.rotation.y += 0.003;
    group.scale.set(1, 1, 1);

    // Color breathing effects
    for (let i = 0; i < count; i++) {
      sizes[i] = baseSize;
      let brightness = 1.0;
      if (type === 'red') {
        brightness = 0.5 + 0.5 * Math.sin(time * 3 + phases[i]);
      } else if (type === 'gold') {
        brightness = 0.8 + 0.4 * Math.sin(time * 10 + phases[i]);
      }
      colors[i * 3] = baseColor.r * brightness;
      colors[i * 3 + 1] = baseColor.g * brightness;
      colors[i * 3 + 2] = baseColor.b * brightness;
    }
    group.geometry.attributes.color.needsUpdate = true;
    group.geometry.attributes.size.needsUpdate = true;
  } else if (targetState === 'HEART') {
    group.rotation.y = 0;
    const beatScale = 1 + Math.abs(Math.sin(time * 3)) * 0.15;
    group.scale.set(beatScale, beatScale, beatScale);

    // Special size effect for heart - hide some particles
    for (let i = 0; i < count; i++) {
      colors[i * 3] = baseColor.r;
      colors[i * 3 + 1] = baseColor.g;
      colors[i * 3 + 2] = baseColor.b;
      if (i % 3 === 0) {
        sizes[i] = baseSize;
      } else {
        sizes[i] = 0;
      }
    }
    group.geometry.attributes.color.needsUpdate = true;
    group.geometry.attributes.size.needsUpdate = true;
  } else {
    // EXPLODE or PHOTO
    group.scale.set(1, 1, 1);
    group.rotation.y += (handRotY - group.rotation.y) * 0.1;

    // Sparkle effect
    for (let i = 0; i < count; i++) {
      sizes[i] = baseSize;
      let brightness = 1.0;
      if (type === 'gold' || type === 'red') {
        brightness = 0.8 + 0.5 * Math.sin(time * 12 + phases[i]);
      }
      colors[i * 3] = baseColor.r * brightness;
      colors[i * 3 + 1] = baseColor.g * brightness;
      colors[i * 3 + 2] = baseColor.b * brightness;
    }
    group.geometry.attributes.size.needsUpdate = true;
    group.geometry.attributes.color.needsUpdate = true;
  }
}

export function createPhotoMeshes(
  scene: THREE.Scene,
  photoTextures: (THREE.Texture | null)[]
): THREE.Mesh[] {
  const photoMeshes: THREE.Mesh[] = [];
  const geo = new THREE.PlaneGeometry(8, 8);
  const borderGeo = new THREE.PlaneGeometry(9, 9);
  const borderMat = new THREE.MeshBasicMaterial({ color: 0xffd700 });

  for (let i = 0; i < 5; i++) {
    const mat = new THREE.MeshBasicMaterial({
      map: photoTextures[i],
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    const border = new THREE.Mesh(borderGeo, borderMat);
    border.position.z = -0.1;
    mesh.add(border);

    mesh.visible = false;
    mesh.scale.set(0, 0, 0);
    scene.add(mesh);
    photoMeshes.push(mesh);
  }

  return photoMeshes;
}

export function createDecorations(
  scene: THREE.Scene,
  titleTexture: THREE.CanvasTexture,
  starTexture: THREE.CanvasTexture,
  loveTexture: THREE.CanvasTexture,
  config: Config
): { titleMesh: THREE.Mesh; starMesh: THREE.Mesh; loveMesh: THREE.Mesh } {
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
    blending: THREE.AdditiveBlending,
  });
  const starMesh = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), starMat);
  starMesh.position.set(0, config.treeHeight / 2 + 2, 0);
  scene.add(starMesh);

  const loveMat = new THREE.MeshBasicMaterial({
    map: loveTexture,
    transparent: true,
    blending: THREE.AdditiveBlending,
  });
  const loveMesh = new THREE.Mesh(new THREE.PlaneGeometry(70, 18), loveMat);
  loveMesh.position.set(0, 0, 20);
  loveMesh.visible = false;
  scene.add(loveMesh);

  return { titleMesh, starMesh, loveMesh };
}
