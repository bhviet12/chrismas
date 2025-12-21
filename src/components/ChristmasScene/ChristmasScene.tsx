import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { Config, SceneState, ParticleGroup } from '../../types';
import {
  createParticleSystem,
  updateParticleGroup,
  createPhotoMeshes,
  createDecorations,
} from '../../utils/threeHelpers';
import {
  createCustomTexture,
  createTitleTexture,
  createStarTexture,
  createLoveTexture,
} from '../../utils/textureGenerator';
import styles from './ChristmasScene.module.css';

interface ChristmasSceneProps {
  state: SceneState;
  handX: number;
  isStarted: boolean;
}

const CONFIG: Config = {
  goldCount: 2000,
  redCount: 300,
  giftCount: 150,
  explodeRadius: 65,
  photoOrbitRadius: 25,
  treeHeight: 70,
  treeBaseRadius: 35,
};

export default function ChristmasScene({ state, handX, isStarted }: ChristmasSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const animationIdRef = useRef<number>(0);

  const groupGoldRef = useRef<ParticleGroup | null>(null);
  const groupRedRef = useRef<ParticleGroup | null>(null);
  const groupGiftRef = useRef<ParticleGroup | null>(null);
  const photoMeshesRef = useRef<THREE.Mesh[]>([]);
  const titleMeshRef = useRef<THREE.Mesh | null>(null);
  const starMeshRef = useRef<THREE.Mesh | null>(null);
  const loveMeshRef = useRef<THREE.Mesh | null>(null);

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [photoTextures, setPhotoTextures] = useState<(THREE.Texture | null)[]>(
    Array(5).fill(null)
  );

  // Load photo textures
  useEffect(() => {
    const loader = new THREE.TextureLoader();
    const photoFiles = [
      '/image1.jpeg',
      '/image2.jpeg',
      '/image3.jpeg',
      '/image4.jpeg',
      '/image5.jpeg',
    ];

    photoFiles.forEach((file, i) => {
      loader.load(file, (texture) => {
        setPhotoTextures((prev) => {
          const newTextures = [...prev];
          newTextures[i] = texture;
          return newTextures;
        });
      });
    });
  }, []);

  // Initialize Three.js scene
  useEffect(() => {
    if (!containerRef.current || !isStarted) return;

    // Setup scene
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x000000, 0.002);
    sceneRef.current = scene;

    // Setup camera
    const camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    camera.position.z = 100;
    cameraRef.current = camera;

    // Setup renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Create textures
    const textures = {
      gold: createCustomTexture('gold'),
      red: createCustomTexture('red'),
      gift: createCustomTexture('gift'),
    };

    // Create particle systems
    groupGoldRef.current = createParticleSystem(
      scene,
      'gold',
      CONFIG.goldCount,
      2.0,
      textures.gold,
      CONFIG
    );
    groupRedRef.current = createParticleSystem(
      scene,
      'red',
      CONFIG.redCount,
      3.5,
      textures.red,
      CONFIG
    );
    groupGiftRef.current = createParticleSystem(
      scene,
      'gift',
      CONFIG.giftCount,
      3.0,
      textures.gift,
      CONFIG
    );

    // Create photos
    photoMeshesRef.current = createPhotoMeshes(scene, photoTextures);

    // Create decorations
    const titleTexture = createTitleTexture();
    const starTexture = createStarTexture();
    const loveTexture = createLoveTexture();
    const { titleMesh, starMesh, loveMesh } = createDecorations(scene, titleTexture, starTexture, loveTexture, CONFIG);
    titleMeshRef.current = titleMesh;
    starMeshRef.current = starMesh;
    loveMeshRef.current = loveMesh;

    // Handle window resize
    const handleResize = () => {
      if (camera && renderer) {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
      }
    };
    window.addEventListener('resize', handleResize);

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current);
      }
      if (containerRef.current && renderer.domElement) {
        containerRef.current.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, [isStarted]);

  // Update photo textures when loaded
  useEffect(() => {
    photoMeshesRef.current.forEach((mesh, i) => {
      if (photoTextures[i] && mesh.material) {
        const material = mesh.material as THREE.MeshBasicMaterial;
        material.map = photoTextures[i];
        material.needsUpdate = true;
      }
    });
  }, [photoTextures]);

  // Animation loop
  useEffect(() => {
    if (!isStarted) return;

    const animate = () => {
      const time = Date.now() * 0.001;
      const speed = 0.08;
      const handRotY = (handX - 0.5) * 4.0;

      // Update particle groups
      if (groupGoldRef.current) {
        updateParticleGroup(groupGoldRef.current, 'gold', state, speed, handRotY, time);
      }
      if (groupRedRef.current) {
        updateParticleGroup(groupRedRef.current, 'red', state, speed, handRotY, time);
      }
      if (groupGiftRef.current) {
        updateParticleGroup(groupGiftRef.current, 'gift', state, speed, handRotY, time);
      }

      // Update based on state
      if (state === 'TREE') {
        if (titleMeshRef.current) {
          titleMeshRef.current.visible = true;
          titleMeshRef.current.scale.lerp(new THREE.Vector3(1, 1, 1), 0.1);
        }
        if (starMeshRef.current) {
          starMeshRef.current.visible = true;
          starMeshRef.current.rotation.z -= 0.02;
          const starMat = starMeshRef.current.material as THREE.MeshBasicMaterial;
          starMat.opacity = 0.7 + 0.3 * Math.sin(time * 5);
        }
        if (loveMeshRef.current) {
          loveMeshRef.current.visible = false;
        }
        photoMeshesRef.current.forEach((mesh) => {
          mesh.scale.lerp(new THREE.Vector3(0, 0, 0), 0.1);
          if (mesh.scale.x < 0.01) mesh.visible = false;
        });
      } else if (state === 'HEART') {
        if (titleMeshRef.current) titleMeshRef.current.visible = false;
        if (starMeshRef.current) starMeshRef.current.visible = false;
        if (loveMeshRef.current) {
          loveMeshRef.current.visible = true;
          const beatScale = 1 + Math.abs(Math.sin(time * 3)) * 0.1;
          loveMeshRef.current.scale.set(beatScale, beatScale, 1);
        }
        photoMeshesRef.current.forEach((mesh) => {
          mesh.visible = false;
        });
      } else if (state === 'EXPLODE') {
        if (titleMeshRef.current) titleMeshRef.current.visible = false;
        if (starMeshRef.current) starMeshRef.current.visible = false;
        if (loveMeshRef.current) loveMeshRef.current.visible = false;

        const baseAngle = groupGoldRef.current?.rotation.y || 0;
        const angleStep = (Math.PI * 2) / 5;
        let bestIdx = 0;
        let maxZ = -999;

        photoMeshesRef.current.forEach((mesh, i) => {
          mesh.visible = true;
          const angle = baseAngle + i * angleStep;
          const x = Math.sin(angle) * CONFIG.photoOrbitRadius;
          const z = Math.cos(angle) * CONFIG.photoOrbitRadius;
          const y = Math.sin(time + i) * 3;

          mesh.position.lerp(new THREE.Vector3(x, y, z), 0.1);
          mesh.lookAt(cameraRef.current!.position);

          if (z > maxZ) {
            maxZ = z;
            bestIdx = i;
          }

          if (z > 5) {
            const distScale = 1.0 + (z / CONFIG.photoOrbitRadius) * 0.8;
            mesh.scale.lerp(new THREE.Vector3(distScale, distScale, distScale), 0.1);
          } else {
            mesh.scale.lerp(new THREE.Vector3(0.6, 0.6, 0.6), 0.1);
          }
        });
        setSelectedIndex(bestIdx);
      } else if (state === 'PHOTO') {
        if (loveMeshRef.current) loveMeshRef.current.visible = false;
        photoMeshesRef.current.forEach((mesh, i) => {
          if (i === selectedIndex) {
            mesh.position.lerp(new THREE.Vector3(0, 0, 60), 0.1);
            mesh.scale.lerp(new THREE.Vector3(5, 5, 5), 0.1);
            mesh.lookAt(cameraRef.current!.position);
            mesh.rotation.z = 0;
          } else {
            mesh.scale.lerp(new THREE.Vector3(0, 0, 0), 0.1);
          }
        });
      }

      if (rendererRef.current && sceneRef.current && cameraRef.current) {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }

      animationIdRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current);
      }
    };
  }, [isStarted, state, handX, selectedIndex]);

  return <div ref={containerRef} className={styles.container} />;
}
