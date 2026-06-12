import type { GameItem } from './types';

export const TILE_SIZE = 40;
export const MAP_W = 24;
export const MAP_H = 20;

// 0=wall, 1=floor, 2=locked_door
export const MAP_BASE: number[][] = [
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0], // 0
  [0,0,0,0,0,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0], // 1 North room
  [0,0,0,0,0,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0], // 2
  [0,0,0,0,0,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0], // 3
  [0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0], // 4 N corridor
  [0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0], // 5
  [0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0], // 6
  [0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0], // 7 Main hall
  [0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0], // 8
  [0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0], // 9
  [0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0], // 10
  [0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0], // 11 S corridor
  [0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0], // 12
  [0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0], // 13
  [0,0,0,0,0,0,0,0,0,0,2,0,0,0,0,0,0,0,0,0,0,0,0,0], // 14 Locked door
  [0,0,0,0,0,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0], // 15 Hidden chamber
  [0,0,0,0,0,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0], // 16
  [0,0,0,0,0,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0], // 17
  [0,0,0,0,0,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0], // 18
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0], // 19
];

export const PLAYER_START = { tx: 10, ty: 9 };

export const ITEMS: GameItem[] = [
  { id: 'note1',   type: 'note',              tx: 6,  ty: 2  },
  { id: 'note2',   type: 'note',              tx: 11, ty: 2  },
  { id: 'note3',   type: 'note',              tx: 2,  ty: 8  },
  { id: 'note4',   type: 'note',              tx: 21, ty: 8  },
  { id: 'glyph1',  type: 'glyph',             tx: 5,  ty: 9  },
  { id: 'glyph2',  type: 'glyph',             tx: 11, ty: 9  },
  { id: 'glyph3',  type: 'glyph',             tx: 17, ty: 9  },
  { id: 'artifact',type: 'artifact',           tx: 9,  ty: 17 },
  { id: 'echo1',   type: 'echo_figure',       tx: 6,  ty: 16, echoOnly: true },
  { id: 'echo2',   type: 'echo_inscription',  tx: 12, ty: 16, echoOnly: true },
  { id: 'final_door', type: 'final_door',     tx: 9,  ty: 18 },
];

export function isWall(tx: number, ty: number, doorOpen: boolean): boolean {
  if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return true;
  const t = MAP_BASE[ty][tx];
  if (t === 0) return true;
  if (t === 2 && !doorOpen) return true;
  return false;
}

export function getTile(tx: number, ty: number, doorOpen: boolean): number {
  if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return 0;
  const t = MAP_BASE[ty][tx];
  if (t === 2 && doorOpen) return 1;
  return t;
}
