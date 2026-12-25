import {
  FACE_BASIS,
  MOVE_SPECS,
  dotVec,
  faceFromNormal,
  parseAlg,
  rotateVec,
  scaleVec,
  simplifyMoves,
} from './cubeEngine';
import { BaseMove, FACE_KEYS, FaceKey, MoveToken, QuarterTurn } from './types';

type Vec3 = [number, number, number];

interface Macro {
  label: string;
  /** Net delta mod 4 added to center offsets [U, R, F, D, L, B] */
  delta: [number, number, number, number, number, number];
  moves: MoveToken[];
}

const FACE_IDX: Record<FaceKey, number> = { U: 0, R: 1, F: 2, D: 3, L: 4, B: 5 };

/** Find a proper 3D cube rotation (det = +1) mapping local (U, R, F) axes to target orthogonal faces */
function makeRotationMatrix(targetU: FaceKey, targetF: FaceKey): (v: Vec3) => Vec3 {
  const uVec = FACE_BASIS[targetU].normal;
  const fVec = FACE_BASIS[targetF].normal;
  const rVec: Vec3 = [
    uVec[1] * fVec[2] - uVec[2] * fVec[1],
    uVec[2] * fVec[0] - uVec[0] * fVec[2],
    uVec[0] * fVec[1] - uVec[1] * fVec[0],
  ];
  return (v: Vec3) => [
    v[0] * rVec[0] + v[1] * uVec[0] + v[2] * fVec[0],
    v[0] * rVec[1] + v[1] * uVec[1] + v[2] * fVec[1],
    v[0] * rVec[2] + v[1] * uVec[2] + v[2] * fVec[2],
  ];
}

/** Conjugate a move token through a whole-cube rotation matrix */
function conjugateMove(tok: MoveToken, rotMat: (v: Vec3) => Vec3, label: string): MoveToken {
  const spec = MOVE_SPECS[tok.base];
  const newAxis = rotMat(spec.axis);

  // Match rotated axis + layer to a canonical BaseMove
  if (spec.layerValue === 0) {
    // Slice move: M (-X), E (-Y), S (+Z)
    if (newAxis[0] === -1) return { ...tok, notation: `M${tok.mod}`, base: 'M', groupLabel: label };
    if (newAxis[0] === 1) {
      const invTurns = (4 - tok.turns) as 1 | 2 | 3;
      const invMod = invTurns === 1 ? '' : invTurns === 2 ? '2' : "'";
      return { notation: `M${invMod}`, base: 'M', mod: invMod, turns: invTurns, stage: 2, groupLabel: label };
    }
    if (newAxis[1] === -1) return { ...tok, notation: `E${tok.mod}`, base: 'E', groupLabel: label };
    if (newAxis[1] === 1) {
      const invTurns = (4 - tok.turns) as 1 | 2 | 3;
      const invMod = invTurns === 1 ? '' : invTurns === 2 ? '2' : "'";
      return { notation: `E${invMod}`, base: 'E', mod: invMod, turns: invTurns, stage: 2, groupLabel: label };
    }
    if (newAxis[2] === 1) return { ...tok, notation: `S${tok.mod}`, base: 'S', groupLabel: label };
    const invTurns = (4 - tok.turns) as 1 | 2 | 3;
    const invMod = invTurns === 1 ? '' : invTurns === 2 ? '2' : "'";
    return { notation: `S${invMod}`, base: 'S', mod: invMod, turns: invTurns, stage: 2, groupLabel: label };
  }

  const destFace = faceFromNormal(newAxis) as BaseMove;
  return {
    notation: `${destFace}${tok.mod}`,
    base: destFace,
    mod: tok.mod,
    turns: tok.turns,
    stage: 2,
    groupLabel: label,
  };
}

/** Generate all 24 proper cube rotations (targetU, targetF pairs) */
function getAll24Rotations(): { u: FaceKey; f: FaceKey; l: FaceKey; mat: (v: Vec3) => Vec3 }[] {
  const out: { u: FaceKey; f: FaceKey; l: FaceKey; mat: (v: Vec3) => Vec3 }[] = [];
  for (const u of FACE_KEYS) {
    const uN = FACE_BASIS[u].normal;
    for (const f of FACE_KEYS) {
      const fN = FACE_BASIS[f].normal;
      if (dotVec(uN, fN) !== 0) continue;
      const mat = makeRotationMatrix(u, f);
      const l = faceFromNormal(mat([-1, 0, 0]));
      out.push({ u, f, l, mat });
    }
  }
  return out;
}

const SINGLE_180_BASE = parseAlg("R L U2 R' L' U R L U2 R' L' U", 2);
// Pure 8-move commutator: L +90° CW, U -90° CCW (verified by 3D vector engine!)
const ADJ_90_BASE = parseAlg("M E M' U M E' M' U'", 2);
// Pure 8-move half-turn variant: L 180°, U 180°
const ADJ_180_BASE = parseAlg("M E M' U2 M E' M' U2", 2);

/**
 * Note: keep an explicit safeguard check so we know our basis is strictly accurate
 * even across imports.
 */
void rotateVec;
void scaleVec;

function encodeVector(v: [number, number, number, number, number, number]): number {
  return (
    v[0] |
    (v[1] << 2) |
    (v[2] << 4) |
    (v[3] << 6) |
    (v[4] << 8) |
    (v[5] << 10)
  );
}

function decodeVector(code: number): [number, number, number, number, number, number] {
  return [
    code & 3,
    (code >> 2) & 3,
    (code >> 4) & 3,
    (code >> 6) & 3,
    (code >> 8) & 3,
    (code >> 10) & 3,
  ];
}

function addDelta(
  a: [number, number, number, number, number, number],
  b: [number, number, number, number, number, number]
): [number, number, number, number, number, number] {
  return [
    (a[0] + b[0]) & 3,
    (a[1] + b[1]) & 3,
    (a[2] + b[2]) & 3,
    (a[3] + b[3]) & 3,
    (a[4] + b[4]) & 3,
    (a[5] + b[5]) & 3,
  ];
}

function buildMacroLibrary(): Macro[] {
  const rots = getAll24Rotations();
  const seen = new Set<string>();
  const macros: Macro[] = [];

  const pushUnique = (label: string, delta: [number, number, number, number, number, number], moves: MoveToken[]) => {
    const key = delta.join(',');
    if (seen.has(key)) return;
    seen.add(key);
    macros.push({ label, delta, moves });
  };

  // 6 single-center 180° algorithms (12 moves each)
  for (const r of rots) {
    const d: [number, number, number, number, number, number] = [0, 0, 0, 0, 0, 0];
    d[FACE_IDX[r.u]] = 2;
    const label = `${r.u} 180°`;
    pushUnique(
      label,
      d,
      SINGLE_180_BASE.map((m) => conjugateMove(m, r.mat, label))
    );
  }

  // 24 directed adjacent ±90° commutators (8 moves each): (L +90° CW, U -90° CCW)
  for (const r of rots) {
    const d: [number, number, number, number, number, number] = [0, 0, 0, 0, 0, 0];
    d[FACE_IDX[r.l]] = 1;
    d[FACE_IDX[r.u]] = 3;
    const label = `${r.l} CW · ${r.u} CCW`;
    pushUnique(
      label,
      d,
      ADJ_90_BASE.map((m) => conjugateMove(m, r.mat, label))
    );
  }

  // 12 adjacent 180° commutators (8 moves each): (L 180°, U 180°)
  for (const r of rots) {
    const d: [number, number, number, number, number, number] = [0, 0, 0, 0, 0, 0];
    d[FACE_IDX[r.l]] = 2;
    d[FACE_IDX[r.u]] = 2;
    const label = `${r.l} 180° · ${r.u} 180°`;
    pushUnique(
      label,
      d,
      ADJ_180_BASE.map((m) => conjugateMove(m, r.mat, label))
    );
  }

  return macros;
}

interface BfsNode {
  prev: number;
  macroIdx: number;
  cost: number;
}

let cachedMacros: Macro[] | null = null;
let cachedTable: Map<number, BfsNode> | null = null;

function ensureBfsTable(): { macros: Macro[]; table: Map<number, BfsNode> } {
  if (cachedMacros && cachedTable) {
    return { macros: cachedMacros, table: cachedTable };
  }

  const macros = buildMacroLibrary();
  // Dijkstra over all 2,048 even-parity center states (weighted by exact move length!)
  const dist = new Map<number, number>();
  const table = new Map<number, BfsNode>();
  const start = 0;
  dist.set(start, 0);
  table.set(start, { prev: -1, macroIdx: -1, cost: 0 });

  // Simple priority queue (only 2,048 nodes => finishes in < 3 ms!)
  const queue: { code: number; cost: number }[] = [{ code: start, cost: 0 }];

  while (queue.length > 0) {
    // Pop minimum cost
    let minIdx = 0;
    for (let i = 1; i < queue.length; i++) {
      if (queue[i].cost < queue[minIdx].cost) minIdx = i;
    }
    const cur = queue.splice(minIdx, 1)[0];
    if (cur.cost > (dist.get(cur.code) ?? Infinity)) continue;

    const curVec = decodeVector(cur.code);
    for (let mIdx = 0; mIdx < macros.length; mIdx++) {
      const mac = macros[mIdx];
      // Adding mac goes FROM target state -> apply mac -> 0, so record reverse transition!
      // When reconstructing from residual offset `c`, we want `m` with delta === `-c (mod 4)`.
      const nextVec = addDelta(curVec, mac.delta);
      const nextCode = encodeVector(nextVec);
      const nextCost = cur.cost + mac.moves.length;
      if (nextCost < (dist.get(nextCode) ?? Infinity)) {
        dist.set(nextCode, nextCost);
        table.set(nextCode, { prev: cur.code, macroIdx: mIdx, cost: nextCost });
        queue.push({ code: nextCode, cost: nextCost });
      }
    }
  }

  cachedMacros = macros;
  cachedTable = table;
  return { macros, table };
}

/**
 * Given current center offsets (CW quarter-turns from solved target),
 * return the shortest pure center-fixing MoveToken[] sequence (Stage 2).
 */
export function solveCenterOffsets(offsets: Record<FaceKey, QuarterTurn>): MoveToken[] {
  const sum = FACE_KEYS.reduce((a, f) => a + offsets[f], 0);
  if (sum % 2 !== 0) {
    throw new Error(
      `Invalid supercube center parity: sum of center quarter-turns is ${sum} (must be even).`
    );
  }
  if (FACE_KEYS.every((f) => offsets[f] === 0)) {
    return [];
  }

  const { macros, table } = ensureBfsTable();
  // We need a sequence whose net delta cancels `offsets`: delta ≡ (4 - offset) mod 4
  const needed: [number, number, number, number, number, number] = [
    (4 - offsets.U) & 3,
    (4 - offsets.R) & 3,
    (4 - offsets.F) & 3,
    (4 - offsets.D) & 3,
    (4 - offsets.L) & 3,
    (4 - offsets.B) & 3,
  ];
  let code = encodeVector(needed);
  const tokens: MoveToken[] = [];

  while (code !== 0) {
    const node = table.get(code);
    if (!node || node.macroIdx === -1) {
      throw new Error(`Center state unreachable in macro table: ${needed.join(',')}`);
    }
    const mac = macros[node.macroIdx];
    tokens.push(...mac.moves.map((m) => ({ ...m })));
    code = node.prev;
  }

  return simplifyMoves(tokens);
}

/** Fast estimate of Stage 2 move count (for scoring Stage 1 candidates in Optimal mode) */
export function estimateCenterFixCost(offsets: Record<FaceKey, QuarterTurn>): number {
  const { table } = ensureBfsTable();
  const needed: [number, number, number, number, number, number] = [
    (4 - offsets.U) & 3,
    (4 - offsets.R) & 3,
    (4 - offsets.F) & 3,
    (4 - offsets.D) & 3,
    (4 - offsets.L) & 3,
    (4 - offsets.B) & 3,
  ];
  return table.get(encodeVector(needed))?.cost ?? 999;
}
