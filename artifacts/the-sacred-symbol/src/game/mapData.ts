import type { GameItem, Layer } from './types';

export const TILE_SIZE = 40;
export const MAP_W = 28;
export const MAP_H = 22;

// 0=wall, 1=floor, 2=locked_door
export const MAP_BASE: number[][] = [
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0], // 0
  [0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0], // 1 Form Chamber
  [0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0], // 2
  [0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0], // 3
  [0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0], // 4 N corridor
  [0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0], // 5
  [0,1,1,1,1,1,1,0,0,0,0,0,1,0,0,0,0,0,1,1,1,1,1,1,1,1,0,0], // 6 W+E chambers
  [0,1,1,1,1,1,1,0,0,0,0,0,1,0,0,0,0,0,1,1,1,1,1,1,1,1,0,0], // 7
  [0,1,1,1,1,1,1,0,0,0,0,0,1,0,0,0,0,0,1,1,1,1,1,1,1,1,0,0], // 8
  [0,1,1,1,1,1,1,0,0,0,0,0,1,0,0,0,0,0,1,1,1,1,1,1,1,1,0,0], // 9
  [0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0], // 10 Central Hall
  [0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0], // 11
  [0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0], // 12
  [0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0], // 13
  [0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0], // 14 S corridor
  [0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0], // 15
  [0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0], // 16
  [0,0,0,0,0,0,0,0,0,0,0,0,2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0], // 17 Locked door
  [0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0], // 18 Synthesis Chamber
  [0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0], // 19
  [0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0], // 20
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0], // 21
];

export const PLAYER_START = { tx: 12, ty: 11 };

// Layer visibility shorthand
const L = (n: Layer | 'all' | 'synthesis'): Layer | 'all' | 'synthesis' => n;

export const ITEMS: GameItem[] = [
  // ── Central Hall (always visible) ───────────────────────────────────────────
  { id: 'archive_intro', type: 'archive_note', tx: 10, ty: 12, visibleInLayer: 'all' },
  { id: 'layer_hint',    type: 'layer_hint',   tx: 14, ty: 11, visibleInLayer: 'all' },

  // ── Form Chamber · north (Layer 0 only) ─────────────────────────────────────
  { id: 'form_note1',    type: 'archive_note',  tx: 7,  ty: 2,  visibleInLayer: L(0) },
  { id: 'form_note2',    type: 'archive_note',  tx: 12, ty: 2,  visibleInLayer: L(0) },
  { id: 'form_note3',    type: 'archive_note',  tx: 17, ty: 2,  visibleInLayer: L(0) },
  { id: 'insight_form',  type: 'insight',       tx: 12, ty: 1,  visibleInLayer: L(0), insightLayer: 0 },

  // ── Voices Chamber · west (Layer 1 only) ────────────────────────────────────
  { id: 'voice1',        type: 'voice',         tx: 5,  ty: 7,  visibleInLayer: L(1) },
  { id: 'voice2',        type: 'voice',         tx: 2,  ty: 8,  visibleInLayer: L(1) },
  { id: 'voice3',        type: 'voice',         tx: 4,  ty: 6,  visibleInLayer: L(1) },
  { id: 'insight_meaning', type: 'insight',     tx: 1,  ty: 7,  visibleInLayer: L(1), insightLayer: 1 },

  // ── Consequences Chamber · east (Layer 2 only) ──────────────────────────────
  { id: 'cons1',         type: 'consequence',   tx: 20, ty: 7,  visibleInLayer: L(2) },
  { id: 'cons2',         type: 'consequence',   tx: 24, ty: 8,  visibleInLayer: L(2) },
  { id: 'insight_heritage', type: 'insight',    tx: 24, ty: 6,  visibleInLayer: L(2), insightLayer: 2 },

  // ── Synthesis Chamber · south (visible only when all insights collected) ─────
  { id: 'synth_voice',   type: 'synthesis_note', tx: 12, ty: 19, visibleInLayer: 'synthesis' },
  { id: 'final_door',    type: 'final_door',     tx: 12, ty: 20, visibleInLayer: 'synthesis' },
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

// Room labels for decoration
export const ROOM_LABELS: { tx: number; ty: number; text: string }[] = [
  { tx: 12, ty: 2,  text: 'КАМЕРА ФОРМ' },
  { tx: 3,  ty: 7,  text: 'КАМЕРА ЗНАЧЕНИЙ' },
  { tx: 22, ty: 7,  text: 'КАМЕРА НАСЛЕДИЯ' },
  { tx: 14, ty: 11, text: 'ЦЕНТРАЛЬНЫЙ АРХИВ' },
  { tx: 12, ty: 19, text: 'КАМЕРА СИНТЕЗА' },
];

// Decorative wall glyphs per chamber (drawn near walls in each room)
export const CHAMBER_DECOR: { tx: number; ty: number; sym: string; layer: Layer | 'all' }[] = [
  // Form Chamber — geometric patterns (pure structure, no meaning)
  { tx: 6,  ty: 1,  sym: '○', layer: 0 },
  { tx: 10, ty: 3,  sym: '△', layer: 0 },
  { tx: 14, ty: 1,  sym: '◇', layer: 0 },
  { tx: 18, ty: 3,  sym: '⬡', layer: 0 },
  { tx: 8,  ty: 3,  sym: '□', layer: 0 },
  { tx: 16, ty: 3,  sym: '⊿', layer: 0 },

  // Voices Chamber — human marks and presence
  { tx: 1,  ty: 6,  sym: '◉', layer: 1 },
  { tx: 6,  ty: 9,  sym: '☽', layer: 1 },
  { tx: 1,  ty: 9,  sym: '✧', layer: 1 },
  { tx: 5,  ty: 6,  sym: '⌘', layer: 1 },
  { tx: 2,  ty: 8,  sym: '☀', layer: 1 },

  // Consequences Chamber — time and weight
  { tx: 18, ty: 6,  sym: '∿', layer: 2 },
  { tx: 25, ty: 9,  sym: '≋', layer: 2 },
  { tx: 18, ty: 9,  sym: '⊗', layer: 2 },
  { tx: 25, ty: 6,  sym: '↯', layer: 2 },
  { tx: 23, ty: 9,  sym: '⊘', layer: 2 },

  // Central Hall — archival, all layers
  { tx: 6,  ty: 10, sym: '—', layer: 'all' },
  { tx: 22, ty: 13, sym: '—', layer: 'all' },
  { tx: 6,  ty: 13, sym: '·', layer: 'all' },
  { tx: 22, ty: 10, sym: '·', layer: 'all' },

  // Synthesis Chamber — archival marks (visible when chamber opens)
  { tx: 7,  ty: 18, sym: '⊕', layer: 'all' },
  { tx: 17, ty: 18, sym: '⊕', layer: 'all' },
  { tx: 7,  ty: 20, sym: '⊕', layer: 'all' },
  { tx: 17, ty: 20, sym: '⊕', layer: 'all' },
  { tx: 9,  ty: 18, sym: '·', layer: 'all' },
  { tx: 15, ty: 20, sym: '·', layer: 'all' },
];
