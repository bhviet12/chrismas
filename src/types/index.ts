import type * as THREE from 'three';

export interface Config {
  leafCount: number;
  lightCount: number;
  treeHeight: number;
  treeBaseRadius: number;
}

export interface ParticleGroupData {
  phases: number[];
  baseColors: Float32Array;
}

export type TextureType = 'leaf' | 'light';

export interface ParticleGroup extends THREE.Points {
  geometry: THREE.BufferGeometry & {
    userData: ParticleGroupData;
  };
}

/** Something in the scene that opens when clicked */
export type SceneItem = { kind: 'photo'; index: number } | { kind: 'gift'; index: number };

export type GiftContent = 'letter' | 'video' | 'empty';
