import * as THREE from 'three';

export const PHOTOS = [
  '/photos/photo1.jpg',
  '/photos/photo2.jpg',
  '/photos/photo3.jpg',
  '/photos/photo4.jpg',
  '/photos/photo5.jpg',
  '/photos/photo6.jpg',
  '/photos/photo7.jpg',
  '/photos/photo8.jpg',
  '/photos/photo9.jpg',
  '/photos/photo10.jpg',
];

const PHOTO_SIZE = 11;
const ORBIT_SPEED = 0.25; // radians per second

export interface PhotoRing {
  meshes: THREE.Mesh[];
  angle: number;
}

/** Framed photos that circle the tree. Each appears once its image has loaded. */
export function createPhotoRing(scene: THREE.Scene): PhotoRing {
  const loader = new THREE.TextureLoader();
  const frameMaterial = new THREE.MeshBasicMaterial({ color: 0xfff1c4 });

  const meshes = PHOTOS.map((url, i) => {
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial());
    mesh.visible = false;
    mesh.userData.item = { kind: 'photo', index: i };
    scene.add(mesh);

    loader.load(
      url,
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        const { width, height } = texture.image as HTMLImageElement;
        const scale = PHOTO_SIZE / Math.max(width, height);
        const w = width * scale;
        const h = height * scale;
        mesh.geometry = new THREE.PlaneGeometry(w, h);
        mesh.material = new THREE.MeshBasicMaterial({ map: texture, fog: false });
        const frame = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.7, h + 0.7), frameMaterial);
        frame.position.z = -0.1;
        mesh.add(frame);
        mesh.visible = true;
      },
      undefined,
      () => console.error('Failed to load photo:', url)
    );
    return mesh;
  });

  return { meshes, angle: 0 };
}

export function updatePhotoRing(
  ring: PhotoRing,
  camera: THREE.PerspectiveCamera,
  time: number,
  delta: number,
  hovered: number | null,
  paused: boolean
): void {
  // Hold still while a photo is hovered or open, so it is easy to click
  if (hovered === null && !paused) ring.angle += delta * ORBIT_SPEED;

  // Tighter ring on narrow phone screens
  const radius = THREE.MathUtils.clamp(60 * camera.aspect, 30, 46);

  ring.meshes.forEach((mesh, i) => {
    const angle = ring.angle + (i / ring.meshes.length) * Math.PI * 2;
    mesh.position.set(
      Math.sin(angle) * radius,
      (i % 2 ? 5 : -4) + Math.sin(time * 0.8 + i) * 1.2,
      Math.cos(angle) * radius
    );
    mesh.quaternion.copy(camera.quaternion);
    const scale = THREE.MathUtils.lerp(mesh.scale.x, i === hovered ? 1.15 : 1, 0.15);
    mesh.scale.setScalar(scale);
  });
}
