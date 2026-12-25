export type FaceKey = 'U' | 'R' | 'F' | 'D' | 'L' | 'B';

export const FACE_KEYS: FaceKey[] = ['U', 'R', 'F', 'D', 'L', 'B'];

/** 0 = upright (0°), 1 = 90° CW, 2 = 180°, 3 = 270° CW (90° CCW) */
export type QuarterTurn = 0 | 1 | 2 | 3;

export interface StickerState {
  /** ElementTile.id ('H', 'He', ..., 'RAD') */
  elementId: string;
  /** Direction the printed text UP arrow points relative to the face's net UP direction (CW quarter turns) */
  rot: QuarterTurn;
}

/**
 * 54 stickers indexed as U0..U8, R0..R8, F0..F8, D0..D8, L0..L8, B0..B8
 * matching standard unfolded cross net row-major order:
 *         [ U ]
 *   [ L ] [ F ] [ R ] [ B ]
 *         [ D ]
 */
export interface CubeState {
  stickers: Record<FaceKey, StickerState[]>;
}

export type BaseMove = 'U' | 'R' | 'F' | 'D' | 'L' | 'B' | 'M' | 'E' | 'S';
export type MoveModifier = '' | "'" | '2';

export interface MoveToken {
  notation: string;
  base: BaseMove;
  mod: MoveModifier;
  /** Quarter turns CW around that move's positive rotation axis (1, 2, or 3) */
  turns: 1 | 2 | 3;
  stage: 1 | 2;
  /** Optional short label describing the step (e.g., "Adjacent Twist") */
  groupLabel?: string;
}

export interface ValidationIssue {
  code:
    | 'DUPLICATE_ELEMENT'
    | 'MISSING_ELEMENT'
    | 'INVALID_CENTER'
    | 'INVALID_PIECE_COMBO'
    | 'PERM_PARITY'
    | 'CORNER_TWIST'
    | 'EDGE_FLIP'
    | 'CENTER_PARITY'
    | 'STICKER_ORIENTATION_MISMATCH';
  severity: 'error' | 'warning';
  message: string;
  hint?: string;
  affectedSlots?: { face: FaceKey; index: number }[];
}

export interface ValidationReport {
  valid: boolean;
  tilesFilled: number;
  uniqueCount: number;
  noDuplicates: boolean;
  cubiesValid: boolean;
  permParityOk: boolean;
  cornerTwistSum: number;
  edgeFlipSum: number;
  centerTwistSum: number;
  centerParityOk: boolean;
  /** Residual center quarter-turns when corners+edges solved, or raw offsets from solved target */
  centerOffsets: Record<FaceKey, QuarterTurn>;
  issues: ValidationIssue[];
}

export interface SolveResult {
  moves: MoveToken[];
  stage1Moves: MoveToken[];
  stage2Moves: MoveToken[];
  /** Intermediate cube state right after Stage 1 (all corners/edges solved, centers may be twisted!) */
  afterStage1State: CubeState;
  /** Center offsets right after Stage 1 */
  stage1CenterOffsets: Record<FaceKey, QuarterTurn>;
  /** Total Stage 1 candidates evaluated in Optimal mode */
  candidatesEvaluated: number;
  /** Wall time in ms */
  solveTimeMs: number;
  mode: 'beginner' | 'optimal';
  /** Raw move count before combining */
  baselineMoveCount?: number;
}
