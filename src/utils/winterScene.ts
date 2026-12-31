import * as THREE from 'three';

const GROUND_Y = -36;

function createPoints(
  positions: number[],
  colors: number[],
  size: number,
  texture: THREE.Texture,
  blending: THREE.Blending = THREE.AdditiveBlending
): THREE.Points {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const mat = new THREE.PointsMaterial({
    size,
    map: texture,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending,
  });
  return new THREE.Points(geo, mat);
}

/** Snowy hill the tree stands on, plus a faint green glow behind the tree. */
export function createBackdrop(scene: THREE.Scene, glowTexture: THREE.Texture): void {
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(170, 150),
    new THREE.MeshBasicMaterial({
      map: glowTexture,
      color: 0x1f7a5c,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      fog: false,
    })
  );
  glow.position.set(0, 0, -45);
  glow.renderOrder = -3;
  scene.add(glow);

  const width = 1600;
  const depth = 260;
  const segments = 400;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const stops: [number, THREE.Color][] = [
    [0, new THREE.Color(0xf7faff)],
    [14, new THREE.Color(0xdfe8f7)],
    [50, new THREE.Color(0xa9bbdc)],
    [depth, new THREE.Color(0x8ea3cb)],
  ];
  for (let i = 0; i <= segments; i++) {
    const x = (i / segments - 0.5) * width;
    const top = GROUND_Y + 1.6 * Math.sin(x * 0.045 + 2) + 0.9 * Math.sin(x * 0.11);
    stops.forEach(([down, color]) => {
      positions.push(x, top - down, 0);
      colors.push(color.r, color.g, color.b);
    });
    if (i === segments) continue;
    for (let j = 0; j < stops.length - 1; j++) {
      const a = i * stops.length + j;
      const b = a + stops.length;
      indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  const ground = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({ vertexColors: true, depthWrite: false, fog: false })
  );
  ground.position.z = -36;
  ground.renderOrder = -2;
  scene.add(ground);
}

interface GiftSpec {
  x: number;
  z: number;
  w: number;
  h: number;
  turn: number;
  box: number;
  ribbon: number;
}

export interface Gift {
  group: THREE.Group;
  /** Solid part, used to detect clicks */
  box: THREE.Mesh;
  opened: boolean;
}

const GIFTS: GiftSpec[] = [
  { x: -12, z: 20, w: 8, h: 7, turn: 0.4, box: 0x7f6bff, ribbon: 0xc9f0ff },
  { x: 0, z: 18, w: 7, h: 11, turn: -0.3, box: 0xff5c6c, ribbon: 0xffffff },
  { x: 11, z: 20, w: 9, h: 10, turn: 0.3, box: 0xe8873a, ribbon: 0xff5c5c },
  { x: -21, z: 24, w: 9, h: 9, turn: 0.5, box: 0xffb52e, ribbon: 0xff4f6d },
  { x: 22, z: 24, w: 8, h: 6, turn: -0.5, box: 0x4fb8ff, ribbon: 0xffffff },
  { x: -6, z: 30, w: 7, h: 5, turn: -0.4, box: 0xff79c2, ribbon: 0xfff0a0 },
  { x: 6, z: 30, w: 8, h: 6, turn: 0.35, box: 0xffd24a, ribbon: 0xff6a4a },
];

/** Glowing gift boxes built from particles. */
export function createGifts(scene: THREE.Scene, texture: THREE.Texture): Gift[] {
  return GIFTS.map(({ x, z, w, h, turn, box, ribbon }, index) => {
    const gift = new THREE.Group();
    const boxColor = new THREE.Color(box);
    const ribbonColor = new THREE.Color(ribbon);
    const positions: number[] = [];
    const colors: number[] = [];
    const half = w / 2;

    const add = (px: number, py: number, pz: number, color: THREE.Color) => {
      const shade = 0.75 + Math.random() * 0.5;
      positions.push(px, py, pz);
      colors.push(color.r * shade, color.g * shade, color.b * shade);
    };

    // Four sides and the lid, with a ribbon down the middle of each
    for (let i = 0; i < 1100; i++) {
      const u = (Math.random() - 0.5) * w;
      const v = Math.random();
      const color = Math.abs(u) < w * 0.1 ? ribbonColor : boxColor;
      const face = i % 5;
      if (face === 0) add(u, v * h, half, color);
      else if (face === 1) add(u, v * h, -half, color);
      else if (face === 2) add(half, v * h, u, color);
      else if (face === 3) add(-half, v * h, u, color);
      else {
        const pz = (v - 0.5) * w;
        add(u, h, pz, Math.abs(pz) < w * 0.1 ? ribbonColor : color);
      }
    }
    // Bow: two loops
    for (let i = 0; i < 160; i++) {
      const a = Math.random() * Math.PI * 2;
      const side = i % 2 ? 1 : -1;
      const r = w * 0.2;
      add(side * (r + r * Math.cos(a)), h + r * 0.7 + r * 0.7 * Math.sin(a), 0, ribbonColor);
    }

    // Translucent core so the box reads as solid against the snow
    const core = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, w),
      new THREE.MeshBasicMaterial({
        color: boxColor.clone().multiplyScalar(0.55),
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
      })
    );
    core.position.y = h / 2;
    core.renderOrder = 2;

    const points = createPoints(positions, colors, 0.85, texture, THREE.NormalBlending);
    points.renderOrder = 2;

    gift.add(core, points);
    gift.position.set(x, GROUND_Y, z);
    gift.rotation.y = turn;
    scene.add(gift);

    core.userData.item = { kind: 'gift', index };
    return { group: gift, box: core, opened: false };
  });
}

/** Unopened gifts hop now and then to invite a click, all alike so nothing gives the prizes away. */
export function updateGifts(gifts: Gift[], time: number, hovered: number | null): void {
  gifts.forEach(({ group, opened }, i) => {
    const beat = (time * 0.4 + i * 0.37) % 1;
    const hop = !opened && beat < 0.4 ? Math.sin((beat / 0.4) * Math.PI) : 0;
    group.position.y = GROUND_Y + hop * 1.8;
    const target = hovered === i ? 1.2 : 1;
    group.scale.setScalar(THREE.MathUtils.lerp(group.scale.x, target, 0.15));
  });
}

export const GIFT_COUNT = GIFTS.length;

export interface Butterfly {
  group: THREE.Group;
  wings: THREE.Group[];
  /** Horizontal position as a fraction of half the screen width */
  homeX: number;
  homeY: number;
  scale: number;
  phase: number;
}

const BUTTERFLIES = [
  { homeX: -0.62, homeY: 12, scale: 0.9, tilt: 0.1, color: 0xb9a2ff },
  { homeX: -0.88, homeY: -14, scale: 1.0, tilt: -0.3, color: 0x7cc4ff },
  { homeX: 0.62, homeY: 26, scale: 1.4, tilt: -0.1, color: 0x8fe6ee },
  { homeX: 0.86, homeY: 10, scale: 1.2, tilt: 0.25, color: 0xffe08a },
  { homeX: 0.55, homeY: 0, scale: 0.85, tilt: -0.3, color: 0xffb088 },
  { homeX: 0.76, homeY: -12, scale: 1.0, tilt: 0.2, color: 0xe79aff },
];

export function createButterflies(scene: THREE.Scene, texture: THREE.Texture): Butterfly[] {
  // Each lobe: center, radii and tilt of an ellipse
  const lobes = [
    { cx: 4.2, cy: 3.4, rx: 4.6, ry: 2.9, tilt: 0.65 },
    { cx: 2.9, cy: -2.6, rx: 3.3, ry: 2.1, tilt: -0.85 },
  ];

  return BUTTERFLIES.map(({ homeX, homeY, scale, tilt, color }, index) => {
    const tint = new THREE.Color(color);
    const positions: number[] = [];
    const colors: number[] = [];
    lobes.forEach(({ cx, cy, rx, ry, tilt: lobeTilt }) => {
      for (let i = 0; i < 170; i++) {
        const a = Math.random() * Math.PI * 2;
        // Mostly outline, with a few sparkles inside
        const r = i < 130 ? 0.95 + Math.random() * 0.08 : Math.sqrt(Math.random());
        const ex = Math.cos(a) * rx * r;
        const ey = Math.sin(a) * ry * r;
        positions.push(
          cx + ex * Math.cos(lobeTilt) - ey * Math.sin(lobeTilt),
          cy + ex * Math.sin(lobeTilt) + ey * Math.cos(lobeTilt),
          0
        );
        colors.push(tint.r, tint.g, tint.b);
      }
    });

    const group = new THREE.Group();
    const wings = [1, -1].map((side) => {
      const wing = new THREE.Group();
      const points = createPoints(positions, colors, 0.8, texture);
      points.scale.x = side;
      wing.add(points);
      group.add(wing);
      return wing;
    });

    const bodyPositions: number[] = [];
    const bodyColors: number[] = [];
    for (let i = 0; i < 24; i++) {
      bodyPositions.push(0, -2.5 + (i / 23) * 5, 0);
      bodyColors.push(tint.r, tint.g, tint.b);
    }
    group.add(createPoints(bodyPositions, bodyColors, 0.9, texture));

    group.rotation.z = tilt;
    scene.add(group);
    return { group, wings, homeX, homeY, scale, phase: index * 1.7 };
  });
}

export function updateButterflies(butterflies: Butterfly[], time: number, aspect: number): void {
  // Keep them on screen on narrow phones without scattering on ultrawide monitors
  const halfWidth = 75 * Math.min(aspect, 1.5);
  // Smaller on phones: about half size in portrait, full size from square screens up
  const fit = THREE.MathUtils.clamp(aspect, 0.5, 1);
  butterflies.forEach(({ group, wings, homeX, homeY, scale, phase }) => {
    group.scale.setScalar(scale * fit);
    group.position.set(
      homeX * halfWidth + Math.sin(time * 0.5 + phase) * 4,
      homeY + Math.sin(time * 0.8 + phase * 2) * 3,
      Math.sin(time * 0.4 + phase) * 5
    );
    const flap = 0.55 + 0.55 * Math.sin(time * 5 + phase);
    wings[0].rotation.y = -flap;
    wings[1].rotation.y = flap;
  });
}

export interface Snowfall {
  points: THREE.Points;
  start: Float32Array;
  speeds: number[];
}

const SNOW_TOP = 100;
const SNOW_HEIGHT = 170;

export function createSnowfall(scene: THREE.Scene, texture: THREE.Texture): Snowfall {
  const positions: number[] = [];
  const colors: number[] = [];
  const speeds: number[] = [];
  for (let i = 0; i < 700; i++) {
    positions.push(
      (Math.random() - 0.5) * 340,
      Math.random() * SNOW_HEIGHT,
      -80 + Math.random() * 150
    );
    const b = 0.4 + Math.random() * 0.6;
    colors.push(b, b, b);
    speeds.push(3 + Math.random() * 5);
  }
  const points = createPoints(positions, colors, 1.2, texture);
  points.frustumCulled = false;
  scene.add(points);
  return { points, start: new Float32Array(positions), speeds };
}

export function updateSnowfall({ points, start, speeds }: Snowfall, time: number): void {
  const attribute = points.geometry.attributes.position;
  const positions = attribute.array as Float32Array;
  speeds.forEach((speed, i) => {
    positions[i * 3] = start[i * 3] + Math.sin(time * 0.5 + i) * 2;
    positions[i * 3 + 1] = SNOW_TOP - ((start[i * 3 + 1] + time * speed) % SNOW_HEIGHT);
  });
  attribute.needsUpdate = true;
}
