export type Layer = 0 | 1 | 2;
// 0 = Form (Форма) — geometric patterns, pure structure
// 1 = Meaning (Значение) — human voices, interpretations
// 2 = Heritage (Наследие) — consequences, time, choice

export interface GameItem {
  id: string;
  type: 'archive_note' | 'insight' | 'voice' | 'consequence' | 'synthesis_note' | 'final_door' | 'layer_hint';
  tx: number;
  ty: number;
  visibleInLayer: Layer | 'all' | 'synthesis'; // 'synthesis' = only when all 3 insights collected
  insightLayer?: Layer; // which layer this insight belongs to
}

export type GamePhase = 'title' | 'playing' | 'dialogue' | 'final';

export interface ActiveDialogue {
  key: string;
  pageIndex: number;
  onClose?: () => void;
}

export interface GameState {
  phase: GamePhase;
  activeLayer: Layer;
  collectedIds: Set<string>;
  collectedInsights: Set<Layer>;
  doorOpen: boolean;
  activeDialogue: ActiveDialogue | null;
  flashMessage: string | null;
}
