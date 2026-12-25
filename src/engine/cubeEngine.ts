import { ELEMENTS_BY_FACE, ELEMENT_BY_ID } from '../data/elements';
import type { FaceNetProfile } from '../data/profiles';
import {
  BaseMove,
  CubeState,
  FACE_KEYS,
  FaceKey,
  MoveModifier,
  MoveToken,
  QuarterTurn,
  StickerState,
} from './types';

export type Vec3 = [number, number, number];

export interface FaceBasis {
  normal: Vec3;
  right: Vec3;
  up: Vec3;
}

/**
 * Standard right-handed cube basis matching the unfolded cross net:
 *         [ U ]
 *   [ L ] [ F ] [ R ] [ B ]
 *         [ D ]
 * Satisfies cross(right, up) === normal for every face.
 */
export const FACE_BASIS: Record<FaceKey, FaceBasis> = {
  U: { normal: [0, 1, 0],  right: [1, 0, 0],  up: [0, 0, -1] },
  F: { normal: [0, 0, 1],  right: [1, 0, 0],  up: [0, 1, 0] },
  R: { normal: [1, 0, 0],  right: [0, 0, -1], up: [0, 1, 0] },
  B: { normal: [0, 0, -1], right: [-1, 0, 0], up: [0, 1, 0] },
  L: { normal: [-1, 0, 0], right: [0, 0, 1],  up: [0, 1, 0] },
  D: { normal: [0, -1, 0], right: [1, 0, 0],  up: [0, 0, 1] },
};

export function addVec(a: Vec3, b: Vec3): Vec3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

export function scaleVec(v: Vec3, s: number): Vec3 {
  return [v[0] * s, v[1] * s, v[2] * s];
}

export function dotVec(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function crossVec(a: Vec3, b: Vec3): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

export function vecKey(v: Vec3): string {
  return `${v[0]},${v[1]},${v[2]}`;
}

export function faceFromNormal(n: Vec3): FaceKey {
  if (n[1] === 1) return 'U';
  if (n[1] === -1) return 'D';
  if (n[2] === 1) return 'F';
  if (n[2] === -1) return 'B';
  if (n[0] === 1) return 'R';
  if (n[0] === -1) return 'L';
  throw new Error(`Invalid normal vector: ${n.join(',')}`);
}

export function slotToPosNormal(face: FaceKey, index: number): { pos: Vec3; normal: Vec3 } {
  const row = Math.floor(index / 3);
  const col = index % 3;
  const { normal, right, up } = FACE_BASIS[face];
  const pos = addVec(addVec(normal, scaleVec(right, col - 1)), scaleVec(up, 1 - row));
  return { pos, normal };
}

export function posNormalToSlot(pos: Vec3, normal: Vec3): { face: FaceKey; index: number } {
  const face = faceFromNormal(normal);
  const { right, up } = FACE_BASIS[face];
  const col = dotVec(pos, right) + 1;
  const row = 1 - dotVec(pos, up);
  return { face, index: row * 3 + col };
}

/** Heading vector (which way printed text TOP points) in 3D space */
export function rotToDir(face: FaceKey, rot: QuarterTurn): Vec3 {
  const { right, up } = FACE_BASIS[face];
  if (rot === 0) return up;
  if (rot === 1) return right;
  if (rot === 2) return scaleVec(up, -1);
  return scaleVec(right, -1);
}

/** Recover CW quarter turns (0..3) from a 3D heading vector on `face` */
export function dirToRot(face: FaceKey, dir: Vec3): QuarterTurn {
  const { right, up } = FACE_BASIS[face];
  const dUp = dotVec(dir, up);
  const dRight = dotVec(dir, right);
  if (dUp === 1) return 0;
  if (dRight === 1) return 1;
  if (dUp === -1) return 2;
  if (dRight === -1) return 3;
  throw new Error(`Heading vector ${dir.join(',')} not tangent to face ${face}`);
}

/** Rotate vector 90° clockwise around unit axis `a` (looking from +a toward origin) */
export function rotate90CW(v: Vec3, axis: Vec3): Vec3 {
  const d = dotVec(v, axis);
  return addVec(scaleVec(axis, d), crossVec(v, axis));
}

export function rotateVec(v: Vec3, axis: Vec3, turns: number): Vec3 {
  let out: Vec3 = [v[0], v[1], v[2]];
  const t = ((turns % 4) + 4) % 4;
  for (let i = 0; i < t; i++) {
    out = rotate90CW(out, axis);
  }
  return out;
}

export interface MoveSpec {
  axis: Vec3;
  /** Axis index (0=X,1=Y,2=Z) and layer coordinate (-1, 0, or 1) */
  coordIndex: 0 | 1 | 2;
  layerValue: -1 | 0 | 1;
}

/**
 * Standard WCA face & slice move definitions.
 * Turning a move CW (`turns = 1`) rotates its layer 90° CW when viewed from +axis:
 * - M follows L (-X)
 * - E follows D (-Y)
 * - S follows F (+Z)
 */
export const MOVE_SPECS: Record<BaseMove, MoveSpec> = {
  U: { axis: [0, 1, 0],  coordIndex: 1, layerValue: 1 },
  D: { axis: [0, -1, 0], coordIndex: 1, layerValue: -1 },
  R: { axis: [1, 0, 0],  coordIndex: 0, layerValue: 1 },
  L: { axis: [-1, 0, 0], coordIndex: 0, layerValue: -1 },
  F: { axis: [0, 0, 1],  coordIndex: 2, layerValue: 1 },
  B: { axis: [0, 0, -1], coordIndex: 2, layerValue: -1 },
  M: { axis: [-1, 0, 0], coordIndex: 0, layerValue: 0 },
  E: { axis: [0, -1, 0], coordIndex: 1, layerValue: 0 },
  S: { axis: [0, 0, 1],  coordIndex: 2, layerValue: 0 },
};

export function parseMove(notation: string, stage: 1 | 2 = 1, groupLabel?: string): MoveToken {
  const clean = notation.trim();
  const base = clean[0] as BaseMove;
  if (!(base in MOVE_SPECS)) {
    throw new Error(`Unsupported move notation: "${notation}"`);
  }
  const suffix = clean.slice(1);
  let mod: MoveModifier = '';
  let turns: 1 | 2 | 3 = 1;
  if (suffix === "'") {
    mod = "'";
    turns = 3;
  } else if (suffix === '2') {
    mod = '2';
    turns = 2;
  } else if (suffix !== '') {
    throw new Error(`Unsupported move modifier in "${notation}"`);
  }
  return { notation: `${base}${mod}`, base, mod, turns, stage, groupLabel };
}

export function parseAlg(alg: string, stage: 1 | 2 = 1, groupLabel?: string): MoveToken[] {
  const trimmed = alg.trim();
  if (!trimmed) return [];
  return trimmed
    .split(/\s+/)
    .filter(Boolean)
    .map((tok) => parseMove(tok, stage, groupLabel));
}

export function invertMove(token: MoveToken): MoveToken {
  const invMod: MoveModifier = token.turns === 1 ? "'" : token.turns === 3 ? '' : '2';
  const invTurns: 1 | 2 | 3 = token.turns === 1 ? 3 : token.turns === 3 ? 1 : 2;
  return {
    notation: `${token.base}${invMod}`,
    base: token.base,
    mod: invMod,
    turns: invTurns,
    stage: token.stage,
    groupLabel: token.groupLabel,
  };
}

export function invertAlg(tokens: MoveToken[]): MoveToken[] {
  return [...tokens].reverse().map(invertMove);
}

/** Combine consecutive moves on the same base face (e.g., U + U -> U2, U + U' -> cancel) */
export function simplifyMoves(tokens: MoveToken[]): MoveToken[] {
  const out: MoveToken[] = [];
  for (const tok of tokens) {
    const prev = out[out.length - 1];
    if (prev && prev.base === tok.base) {
      const sum = (prev.turns + tok.turns) % 4;
      if (sum === 0) {
        out.pop();
      } else {
        const mod: MoveModifier = sum === 1 ? '' : sum === 2 ? '2' : "'";
        out[out.length - 1] = {
          notation: `${prev.base}${mod}`,
          base: prev.base,
          mod,
          turns: sum as 1 | 2 | 3,
          stage: prev.stage === tok.stage ? prev.stage : tok.stage,
          groupLabel: prev.groupLabel ?? tok.groupLabel,
        };
      }
    } else {
      out.push({ ...tok });
    }
  }
  return out;
}

export function cloneCubeState(state: CubeState): CubeState {
  const stickers = {} as Record<FaceKey, StickerState[]>;
  for (const f of FACE_KEYS) {
    stickers[f] = state.stickers[f].map((s) => ({ ...s }));
  }
  return { stickers };
}

/** Build the canonical solved CubeState for a given FaceNetProfile */
export function createSolvedState(profile: FaceNetProfile): CubeState {
  const stickers = {} as Record<FaceKey, StickerState[]>;

  for (const faceKey of FACE_KEYS) {
    const { elementFaceId, solvedRotation } = profile.faces[faceKey];
    const baseTiles = ELEMENTS_BY_FACE[elementFaceId]; // 9 tiles row-major upright
    const grid: StickerState[] = new Array(9);

    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const tile = baseTiles[r * 3 + c];
        let nr = r;
        let nc = c;
        for (let t = 0; t < solvedRotation; t++) {
          const prevR = nr;
          nr = nc;
          nc = 2 - prevR;
        }
        grid[nr * 3 + nc] = {
          elementId: tile.id,
          rot: solvedRotation,
        };
      }
    }
    stickers[faceKey] = grid;
  }

  return { stickers };
}

/** Apply a single move token to a CubeState, returning a new CubeState */
export function applyMove(state: CubeState, move: MoveToken | string): CubeState {
  const token = typeof move === 'string' ? parseMove(move) : move;
  const spec = MOVE_SPECS[token.base];
  const next = cloneCubeState(state);

  for (const face of FACE_KEYS) {
    for (let i = 0; i < 9; i++) {
      const { pos, normal } = slotToPosNormal(face, i);
      if (pos[spec.coordIndex] !== spec.layerValue) continue;

      const s = state.stickers[face][i];
      const dir = rotToDir(face, s.rot);

      const newPos = rotateVec(pos, spec.axis, token.turns);
      const newNormal = rotateVec(normal, spec.axis, token.turns);
      const newDir = rotateVec(dir, spec.axis, token.turns);

      const dest = posNormalToSlot(newPos, newNormal);
      const newRot = dirToRot(dest.face, newDir);
      next.stickers[dest.face][dest.index] = {
        elementId: s.elementId,
        rot: newRot,
      };
    }
  }

  return next;
}

export function applyMoves(state: CubeState, moves: (MoveToken | string)[]): CubeState {
  let cur = state;
  for (const m of moves) {
    cur = applyMove(cur, m);
  }
  return cur;
}

/** Compute center quarter-turn offsets (0..3 CW) relative to the solved target state */
export function getCenterOffsets(
  state: CubeState,
  solved: CubeState
): Record<FaceKey, QuarterTurn> {
  const offsets = {} as Record<FaceKey, QuarterTurn>;
  for (const f of FACE_KEYS) {
    const curCenter = state.stickers[f][4];
    const targetCenter = solved.stickers[f][4];
    if (curCenter.elementId === targetCenter.elementId) {
      offsets[f] = (((curCenter.rot - targetCenter.rot) % 4) + 4) % 4 as QuarterTurn;
    } else {
      // Center was moved by slice turns; compare against its own element's solved face rotation
      const homeFace = FACE_KEYS.find((k) => solved.stickers[k][4].elementId === curCenter.elementId);
      const homeRot = homeFace ? solved.stickers[homeFace][4].rot : 0;
      offsets[f] = (((curCenter.rot - homeRot) % 4) + 4) % 4 as QuarterTurn;
    }
  }
  return offsets;
}

export function areOuterPiecesSolved(state: CubeState, solved: CubeState): boolean {
  for (const f of FACE_KEYS) {
    for (let i = 0; i < 9; i++) {
      if (i === 4) continue;
      if (
        state.stickers[f][i].elementId !== solved.stickers[f][i].elementId ||
        state.stickers[f][i].rot !== solved.stickers[f][i].rot
      ) {
        return false;
      }
    }
  }
  return true;
}

export function isSupercubeSolved(state: CubeState, solved: CubeState): boolean {
  for (const f of FACE_KEYS) {
    for (let i = 0; i < 9; i++) {
      if (
        state.stickers[f][i].elementId !== solved.stickers[f][i].elementId ||
        state.stickers[f][i].rot !== solved.stickers[f][i].rot
      ) {
        return false;
      }
    }
  }
  return true;
}

/** Generate a random valid face-turn scramble (guaranteed solvable with proper center parity) */
export function generateScramble(length = 22, seed?: number): MoveToken[] {
  let rngState = seed ?? Date.now();
  const rand = () => {
    rngState = (rngState * 1664525 + 1013904223) >>> 0;
    return rngState / 0x100000000;
  };
  const bases: BaseMove[] = ['U', 'R', 'F', 'D', 'L', 'B'];
  const mods: MoveModifier[] = ['', "'", '2'];
  const out: MoveToken[] = [];

  for (let i = 0; i < length; i++) {
    let base = bases[Math.floor(rand() * bases.length)];
    const prev = out[out.length - 1];
    const prev2 = out[out.length - 2];
    const opp: Record<string, string> = { U: 'D', D: 'U', R: 'L', L: 'R', F: 'B', B: 'F' };
    while (
      (prev && base === prev.base) ||
      (prev && prev2 && base === prev2.base && opp[base] === prev.base)
    ) {
      base = bases[Math.floor(rand() * bases.length)];
    }
    const mod = mods[Math.floor(rand() * mods.length)];
    out.push(parseMove(`${base}${mod}`, 1));
  }
  return out;
}

/** Map current sticker states to a 54-char cubejs facelet string (U, R, F, D, L, B) */
export function toCubejsFacelets(state: CubeState): string {
  const faceIdToKey = new Map<string, FaceKey>();
  for (const f of FACE_KEYS) {
    const centerEl = ELEMENT_BY_ID[state.stickers[f][4].elementId];
    if (!centerEl) throw new Error(`Unknown center element: ${state.stickers[f][4].elementId}`);
    faceIdToKey.set(centerEl.faceId, f);
  }
  let s = '';
  for (const f of FACE_KEYS) {
    for (let i = 0; i < 9; i++) {
      const el = ELEMENT_BY_ID[state.stickers[f][i].elementId];
      if (!el) throw new Error(`Unknown element: ${state.stickers[f][i].elementId}`);
      const key = faceIdToKey.get(el.faceId);
      if (!key) throw new Error(`No center matches element face ${el.faceId}`);
      s += key;
    }
  }
  return s;
}

/** Return the canonical element ID at each (pos, normal) slot for a given solved state */
export function getCubieSiblings(
  solved: CubeState,
  face: FaceKey,
  index: number
): { face: FaceKey; index: number; elementId: string; rot: QuarterTurn }[] {
  const { pos } = slotToPosNormal(face, index);
  const siblings: { face: FaceKey; index: number; elementId: string; rot: QuarterTurn }[] = [];
  for (const f of FACE_KEYS) {
    for (let i = 0; i < 9; i++) {
      const slot = slotToPosNormal(f, i);
      if (slot.pos[0] === pos[0] && slot.pos[1] === pos[1] && slot.pos[2] === pos[2]) {
        siblings.push({
          face: f,
          index: i,
          elementId: solved.stickers[f][i].elementId,
          rot: solved.stickers[f][i].rot,
        });
      }
    }
  }
  return siblings;
}

/** Human-readable description of a move anchored to the element at that face's center */
export function describeMove(token: MoveToken, stateBefore: CubeState): string {
  const direction =
    token.turns === 1 ? '90° CW' : token.turns === 2 ? '180°' : '90° CCW';
  const faceNames: Partial<Record<BaseMove, string>> = {
    U: 'Top',
    D: 'Bottom',
    R: 'Right',
    L: 'Left',
    F: 'Front',
    B: 'Back',
    M: 'Middle Slice (M · follows L)',
    E: 'Equatorial Slice (E · follows D)',
    S: 'Standing Slice (S · follows F)',
  };
  if (token.base === 'M' || token.base === 'E' || token.base === 'S') {
    return `Rotate ${faceNames[token.base]} ${direction}`;
  }
  const centerEl = ELEMENT_BY_ID[stateBefore.stickers[token.base][4].elementId];
  const centerLabel = centerEl ? `${centerEl.faceId} · ${centerEl.symbol}` : token.base;
  return `Rotate ${faceNames[token.base]} (${centerLabel}) ${direction}`;
}
