export type TileType = 0 | 1 | 2 | 3;
// 0 = wall, 1 = floor, 2 = locked_door, 3 = open_door

export interface GameItem {
  id: string;
  type: 'note' | 'artifact' | 'glyph' | 'echo_figure' | 'echo_inscription' | 'final_door';
  tx: number;
  ty: number;
  echoOnly?: boolean;
}

export type GamePhase =
  | 'title'
  | 'playing'
  | 'dialogue'
  | 'puzzle_intro'
  | 'echo_unlocked'
  | 'final'
  | 'ending';

export interface ActiveDialogue {
  key: string;
  pageIndex: number;
}

export interface GameState {
  phase: GamePhase;
  collectedIds: Set<string>;
  activatedGlyphs: string[];
  hasArtifact: boolean;
  echoVision: boolean;
  puzzleSolved: boolean;
  doorOpen: boolean;
  activeDialogue: ActiveDialogue | null;
  pendingDialogue: { key: string; onClose?: () => void } | null;
}
