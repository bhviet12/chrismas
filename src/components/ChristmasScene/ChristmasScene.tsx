import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { Config, ParticleGroup, SceneItem } from '../../types';
import {
  createParticleSystem,
  updateParticleGroup,
  createDecorations,
} from '../../utils/threeHelpers';
import { createGlowTexture, createTitleTexture, createStarTexture } from '../../utils/textureGenerator';
import {
  createBackdrop,
  createGifts,
  updateGifts,
  createButterflies,
  updateButterflies,
  createSnowfall,
  updateSnowfall,
} from '../../utils/winterScene';
import { createPhotoRing, updatePhotoRing } from '../../utils/photoRing';
import type { PhotoRing } from '../../utils/photoRing';
import type { Butterfly, Gift, Snowfall } from '../../utils/winterScene';
import styles from './ChristmasScene.module.css';

interface ChristmasSceneProps {
  isStarted: boolean;
  /** Holds the photos still, e.g. while something is open */
  paused: boolean;
  onItemClick: (item: SceneItem) => void;
}

const CONFIG: Config = {
  leafCount: 14000,
  lightCount: 170,
  treeHeight: 70,
  treeBaseRadius: 30,
};

const BACKGROUND_COLOR = 0x0a1630;

// Camera distance limits for mouse wheel zoom
const DEFAULT_ZOOM = 130;
const MIN_ZOOM = 82;
const MAX_ZOOM = 220;

export default function ChristmasScene({ isStarted, paused, onItemClick }: ChristmasSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const animationIdRef = useRef<number>(0);
  const targetZoomRef = useRef(DEFAULT_ZOOM);

  const groupLeafRef = useRef<ParticleGroup | null>(null);
  const groupLightRef = useRef<ParticleGroup | null>(null);
  const butterfliesRef = useRef<Butterfly[]>([]);
  const snowfallRef = useRef<Snowfall | null>(null);
  const starMeshRef = useRef<THREE.Mesh | null>(null);

  const photoRingRef = useRef<PhotoRing | null>(null);
  const giftsRef = useRef<Gift[]>([]);
  const hoveredRef = useRef<SceneItem | null>(null);
  const pausedRef = useRef(paused);
  const onItemClickRef = useRef(onItemClick);

  // Let the running scene see the latest props without being rebuilt
  useEffect(() => {
    pausedRef.current = paused;
    onItemClickRef.current = onItemClick;
  }, [paused, onItemClick]);

  // Initialize Three.js scene
  useEffect(() => {
    if (!containerRef.current || !isStarted) return;

    // Setup scene
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(BACKGROUND_COLOR, 0.002);
    scene.background = new THREE.Color(BACKGROUND_COLOR);
    sceneRef.current = scene;

    // Setup camera
    const camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    // Low viewpoint so the ground looks nearly flat
    camera.position.set(0, -15, targetZoomRef.current);
    cameraRef.current = camera;

    // Setup renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const glowTexture = createGlowTexture();

    createBackdrop(scene, glowTexture);

    // Create particle systems
    groupLeafRef.current = createParticleSystem(
      scene,
      'leaf',
      CONFIG.leafCount,
      1.0,
      glowTexture,
      CONFIG
    );
    groupLightRef.current = createParticleSystem(
      scene,
      'light',
      CONFIG.lightCount,
      3.5,
      glowTexture,
      CONFIG
    );
    giftsRef.current = createGifts(scene, glowTexture);
    butterfliesRef.current = createButterflies(scene, glowTexture);
    snowfallRef.current = createSnowfall(scene, glowTexture);

    photoRingRef.current = createPhotoRing(scene);

    // Create decorations
    const titleTexture = createTitleTexture();
    const starTexture = createStarTexture();
    const { starMesh } = createDecorations(scene, titleTexture, starTexture, CONFIG);
    starMeshRef.current = starMesh;

    // Handle window resize
    const handleResize = () => {
      if (camera && renderer) {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
      }
    };
    window.addEventListener('resize', handleResize);

    // Zoom with the mouse wheel: up = closer, down = farther
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      // Firefox may report lines instead of pixels
      const delta = e.deltaMode === WheelEvent.DOM_DELTA_LINE ? e.deltaY * 33 : e.deltaY;
      targetZoomRef.current = THREE.MathUtils.clamp(
        targetZoomRef.current + delta * 0.08,
        MIN_ZOOM,
        MAX_ZOOM
      );
    };
    window.addEventListener('wheel', handleWheel, { passive: false });

    // Hover and click on photos and gifts
    const raycaster = new THREE.Raycaster();
    const pickItem = (e: MouseEvent): SceneItem | null => {
      const pointer = new THREE.Vector2(
        (e.clientX / window.innerWidth) * 2 - 1,
        1 - (e.clientY / window.innerHeight) * 2
      );
      raycaster.setFromCamera(pointer, camera);
      const meshes = photoRingRef.current?.meshes.filter((mesh) => mesh.visible) ?? [];
      const boxes = giftsRef.current.map((gift) => gift.box);
      const hit = raycaster.intersectObjects([...meshes, ...boxes], false)[0];
      return hit ? (hit.object.userData.item as SceneItem) : null;
    };
    const canvas = renderer.domElement;
    const setHovered = (item: SceneItem | null) => {
      hoveredRef.current = item;
      canvas.style.cursor = item === null ? '' : 'pointer';
    };
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') setHovered(pickItem(e));
    });
    canvas.addEventListener('pointerleave', () => setHovered(null));
    canvas.addEventListener('click', (e) => {
      const item = pickItem(e);
      if (item?.kind === 'gift') giftsRef.current[item.index].opened = true;
      if (item) onItemClickRef.current(item);
    });

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('wheel', handleWheel);
      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current);
      }
      if (containerRef.current && renderer.domElement) {
        containerRef.current.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, [isStarted]);

  // Animation loop
  useEffect(() => {
    if (!isStarted) return;

    let lastTime = Date.now() * 0.001;

    const animate = () => {
      const time = Date.now() * 0.001;
      const hovered = hoveredRef.current;
      // Capped so photos don't jump after the tab was in the background
      const delta = Math.min(time - lastTime, 0.1);
      lastTime = time;

      // Update particle groups
      if (groupLeafRef.current) {
        updateParticleGroup(groupLeafRef.current, 'leaf', time);
      }
      if (groupLightRef.current) {
        updateParticleGroup(groupLightRef.current, 'light', time);
      }
      if (snowfallRef.current) {
        updateSnowfall(snowfallRef.current, time);
      }
      if (cameraRef.current) {
        updateButterflies(butterfliesRef.current, time, cameraRef.current.aspect);
      }

      updateGifts(giftsRef.current, time, hovered?.kind === 'gift' ? hovered.index : null);

      // Spin and twinkle the star
      if (starMeshRef.current) {
        starMeshRef.current.rotation.z -= 0.02;
        const starMat = starMeshRef.current.material as THREE.MeshBasicMaterial;
        starMat.opacity = 0.9 + 0.1 * Math.sin(time * 5);
      }

      // Ease the camera toward the wheel zoom target
      if (cameraRef.current) {
        cameraRef.current.position.z +=
          (targetZoomRef.current - cameraRef.current.position.z) * 0.1;
        // Rise slightly towards the photos when moving in close
        cameraRef.current.position.y = THREE.MathUtils.mapLinear(
          Math.min(cameraRef.current.position.z, DEFAULT_ZOOM),
          MIN_ZOOM,
          DEFAULT_ZOOM,
          -11,
          -15
        );

        if (photoRingRef.current) {
          updatePhotoRing(
            photoRingRef.current,
            cameraRef.current,
            time,
            delta,
            hovered?.kind === 'photo' ? hovered.index : null,
            pausedRef.current
          );
        }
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
  }, [isStarted]);

  return <div ref={containerRef} className={styles.container} />;
}
