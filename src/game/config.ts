export type WorldId = 'hub' | 'meratus' | 'pasar';

export interface WorldConfig {
  id: WorldId;
  name: string;
  fullTitle: string;
  transitionSub: string;
  playableRadius: number;
  spawnPoint: { x: number; y: number; z: number };
  spawnFacing: number;
  returnFromMeratus?: { x: number; z: number; facing: number };
  returnFromPasar?: { x: number; z: number; facing: number };
  skyColor: number;
  fogColor: number;
  fogDensity: number;
}

export const GAME_CONFIG = {
  gameTitle: 'MURAKATA QUEST',
  gameSubtitle: 'PETUALANGAN BUMI MURAKATA',
  islandRadius: 68,
  playableRadius: 59.5,
  waterLevel: 0.22,
  oceanLevel: -1.55,
  spawnPoint: { x: 0, y: 2.2, z: 0 },
  worlds: {
    hub: {
      id: 'hub',
      name: 'HUB WORLD',
      fullTitle: 'HUB WORLD — ALUN-ALUN MURAKATA',
      transitionSub: 'Kembali ke Pusat Petualangan Bumi Murakata...',
      playableRadius: 59.5,
      spawnPoint: { x: 0, y: 2.2, z: 0 },
      spawnFacing: Math.PI,
      returnFromMeratus: { x: 0, z: -33.2, facing: 0 },
      returnFromPasar: { x: 32.8, z: 0, facing: -Math.PI / 2 },
      skyColor: 0x7dd3fc,
      fogColor: 0x9ee0f8,
      fogDensity: 0.0052
    },
    meratus: {
      id: 'meratus',
      name: 'MERATUS ADVENTURE',
      fullTitle: 'MERATUS ADVENTURE',
      transitionSub: 'Menjelajahi Hutan, Sungai & Pegunungan Meratus...',
      playableRadius: 57.5,
      spawnPoint: { x: 0, y: 2.2, z: 23.5 },
      spawnFacing: Math.PI,
      skyColor: 0x67c8eb,
      fogColor: 0x8bdcc8,
      fogDensity: 0.0058
    },
    pasar: {
      id: 'pasar',
      name: 'PASAR MURAKATA',
      fullTitle: 'PASAR MURAKATA — PASAR & EKONOMI BANUA',
      transitionSub: 'Memasuki Suasana Pasar Tradisional Bumi Murakata...',
      playableRadius: 51.4,
      spawnPoint: { x: 0, y: 2.2, z: 22.0 },
      spawnFacing: Math.PI,
      skyColor: 0x93c5fd,
      fogColor: 0xfde68a,
      fogDensity: 0.0044
    }
  } as Record<WorldId, WorldConfig>,
  player: {
    radius: 0.44,
    height: 1.92,
    walkSpeed: 6.4,
    runSpeed: 11.6,
    waterSpeedFactor: 0.72,
    gravity: -31.0,
    jumpVelocity: 12.6,
    stepHeight: 0.58,
    coyoteTime: 0.13,
    jumpBufferTime: 0.13,
    turnSpeed: 12.0
  },
  camera: {
    distance: 9.8,
    minDistance: 6.5,
    maxDistance: 15.0,
    heightOffset: 2.15,
    defaultPitch: 0.34,
    minPitch: 0.12,
    maxPitch: 1.05,
    smoothFactor: 9.0,
    orbitSensitivity: 0.0055
  }
} as const;
