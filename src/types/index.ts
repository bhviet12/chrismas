import * as THREE from 'three';

export type SceneState = 'TREE' | 'EXPLODE' | 'PHOTO' | 'HEART';

export interface Config {
  goldCount: number;
  redCount: number;
  giftCount: number;
  explodeRadius: number;
  photoOrbitRadius: number;
  treeHeight: number;
  treeBaseRadius: number;
}

export interface ParticleGroupData {
  treeTargets: number[];
  explodeTargets: number[];
  heartTargets: number[];
  phases: number[];
  baseColor: THREE.Color;
  baseSize: number;
}

export interface HandLandmark {
  x: number;
  y: number;
  z: number;
}

export interface HandTrackingResult {
  multiHandLandmarks: HandLandmark[][];
  image: HTMLVideoElement | HTMLCanvasElement;
}

export interface GestureData {
  state: SceneState;
  handX: number;
  statusText: string;
  statusColor: string;
}

export type TextureType = 'gold' | 'red' | 'gift';

export interface ParticleGroup extends THREE.Points {
  geometry: THREE.BufferGeometry & {
    userData: ParticleGroupData;
  };
}
