import type { ElementFaceId } from '../data/elements';
import {
  FACE_BASIS,
  MOVE_SPECS,
  Vec3,
  crossVec,
  dotVec,
  faceFromNormal,
  parseMove,
  scaleVec,
} from './cubeEngine';
import { BaseMove, CubeState, FACE_KEYS, FaceKey, MoveModifier, MoveToken } from './types';

export interface OrientationFrame {
  /** Which canonical world face currently acts as each logical user face */
  U: FaceKey;
  D: FaceKey;
  F: FaceKey;
  B: FaceKey;
  L: FaceKey;
  R: FaceKey;
}

export const WORLD_FRAME: OrientationFrame = {
  U: 'U',
  D: 'D',
  F: 'F',
  B: 'B',
  L: 'L',
  R: 'R',
};

export function framesEqual(a: OrientationFrame, b: OrientationFrame): boolean {
  return (
    a.U === b.U &&
    a.D === b.D &&
    a.F === b.F &&
    a.B === b.B &&
    a.L === b.L &&
    a.R === b.R
  );
}

/** Find the canonical world face whose center belongs to `elementFaceId` (fallback to solvedState lookup) */
export function findFaceKeyForElementFace(
  state: CubeState,
  elementFaceId: ElementFaceId
): FaceKey {
  for (const f of FACE_KEYS) {
    const id = state.stickers[f][4].elementId;
    if (
      (elementFaceId === 'H-F' && id === 'B') ||
      (elementFaceId === 'Ne-Ar' && id === 'Si') ||
      (elementFaceId === 'K-Co' && id === 'V') ||
      (elementFaceId === 'Ni-Kr' && id === 'Ge') ||
      (elementFaceId === 'Ag-Pb' && id === 'W') ||
      (elementFaceId === 'Po-U' && id === 'RAD')
    ) {
      return f;
    }
  }
  return 'F';
}

/**
 * Build a right-handed OrientationFrame where:
 * - `baseFaceKey` is ALWAYS mapped to `D` (bottom) and its opposite to `U` (top)
 * - `F` is whichever of the 4 side faces faces the camera best
 * - `R = U × F`, `L = -R`, `B = -F`
 */
export function computeOrientationFrame(
  baseFaceKey: FaceKey | null,
  camPos: Vec3,
  camUp: Vec3
): OrientationFrame {
  if (!baseFaceKey) {
    return WORLD_FRAME;
  }

  const dNormal = FACE_BASIS[baseFaceKey].normal;
  const uNormal = scaleVec(dNormal, -1);
  const uKey = faceFromNormal(uNormal);

  // Project camera position vector (cube -> camera) onto the plane orthogonal to uNormal
  const dProj = dotVec(camPos, uNormal);
  let fCand: Vec3 = [
    camPos[0] - dProj * uNormal[0],
    camPos[1] - dProj * uNormal[1],
    camPos[2] - dProj * uNormal[2],
  ];
  let len = Math.hypot(fCand[0], fCand[1], fCand[2]);

  // If looking almost straight down/up at U/D, use -camUp projected onto the plane
  if (len < 0.08) {
    const upProj = dotVec(camUp, uNormal);
    fCand = [
      -camUp[0] + upProj * uNormal[0],
      -camUp[1] + upProj * uNormal[1],
      -camUp[2] + upProj * uNormal[2],
    ];
    len = Math.hypot(fCand[0], fCand[1], fCand[2]);
  }
  const fDir: Vec3 = len > 1e-6 ? [fCand[0] / len, fCand[1] / len, fCand[2] / len] : [0, 0, 1];

  // Pick orthogonal cardinal face normal with highest dot product against fDir
  let bestF: FaceKey = 'F';
  let bestDot = -Infinity;
  for (const k of FACE_KEYS) {
    const n = FACE_BASIS[k].normal;
    if (dotVec(n, uNormal) !== 0) continue;
    const dot = dotVec(n, fDir);
    if (dot > bestDot) {
      bestDot = dot;
      bestF = k;
    }
  }

  const fNormal = FACE_BASIS[bestF].normal;
  const rNormal = crossVec(uNormal, fNormal);
  const lNormal = scaleVec(rNormal, -1);
  const bNormal = scaleVec(fNormal, -1);

  return {
    U: uKey,
    D: baseFaceKey,
    F: bestF,
    B: faceFromNormal(bNormal),
    L: faceFromNormal(lNormal),
    R: faceFromNormal(rNormal),
  };
}

/** Map a logical move (U/D/F/B/L/R/M/E/S) in `frame` to its canonical physical cube MoveToken */
export function mapLogicalMove(
  move: MoveToken | string,
  frame: OrientationFrame
): MoveToken {
  const tok = typeof move === 'string' ? parseMove(move, 1) : move;

  // Standard face moves map directly to the face key in `frame`
  if (tok.base === 'U' || tok.base === 'D' || tok.base === 'F' || tok.base === 'B' || tok.base === 'L' || tok.base === 'R') {
    const worldFace = frame[tok.base];
    return {
      notation: `${worldFace}${tok.mod}`,
      base: worldFace,
      mod: tok.mod,
      turns: tok.turns,
      stage: tok.stage,
      groupLabel: tok.groupLabel,
    };
  }

  // Slice moves: M follows L, E follows D, S follows F
  const logicalAxis: Vec3 =
    tok.base === 'M'
      ? FACE_BASIS[frame.L].normal
      : tok.base === 'E'
      ? FACE_BASIS[frame.D].normal
      : FACE_BASIS[frame.F].normal;

  const slices: BaseMove[] = ['M', 'E', 'S'];
  for (const s of slices) {
    const specAxis = MOVE_SPECS[s].axis;
    const d = dotVec(logicalAxis, specAxis);
    if (d === 1) {
      return {
        notation: `${s}${tok.mod}`,
        base: s,
        mod: tok.mod,
        turns: tok.turns,
        stage: tok.stage,
        groupLabel: tok.groupLabel,
      };
    }
    if (d === -1) {
      const invTurns = ((4 - tok.turns) % 4) as 1 | 2 | 3;
      const invMod: MoveModifier = invTurns === 1 ? '' : invTurns === 2 ? '2' : "'";
      return {
        notation: `${s}${invMod}`,
        base: s,
        mod: invMod,
        turns: invTurns,
        stage: tok.stage,
        groupLabel: tok.groupLabel,
      };
    }
  }

  return tok;
}

/** Inverse of `mapLogicalMove`: express a canonical world move in the user's current logical frame */
export function worldMoveToLogicalMove(
  move: MoveToken,
  frame: OrientationFrame
): MoveToken {
  if (
    move.base === 'U' ||
    move.base === 'D' ||
    move.base === 'F' ||
    move.base === 'B' ||
    move.base === 'L' ||
    move.base === 'R'
  ) {
    const logical = (['U', 'D', 'F', 'B', 'L', 'R'] as FaceKey[]).find(
      (k) => frame[k] === move.base
    );
    if (logical) {
      return {
        ...move,
        base: logical,
        notation: `${logical}${move.mod}`,
      };
    }
    return move;
  }

  // Slice move: find which logical slice (M->L, E->D, S->F) aligns with ±spec axis
  const specAxis = MOVE_SPECS[move.base].axis;
  const candidates: { logical: BaseMove; face: FaceKey }[] = [
    { logical: 'M', face: frame.L },
    { logical: 'E', face: frame.D },
    { logical: 'S', face: frame.F },
  ];
  for (const c of candidates) {
    const d = dotVec(FACE_BASIS[c.face].normal, specAxis);
    if (d === 1) {
      return { ...move, base: c.logical, notation: `${c.logical}${move.mod}` };
    }
    if (d === -1) {
      const invTurns = ((4 - move.turns) % 4) as 1 | 2 | 3;
      const invMod: MoveModifier = invTurns === 1 ? '' : invTurns === 2 ? '2' : "'";
      return { ...move, base: c.logical, mod: invMod, turns: invTurns, notation: `${c.logical}${invMod}` };
    }
  }
  return move;
}

/** Suggest a comfortable 3/4 camera position looking over the selected base's opposite U face */
export function getCameraPosForBase(baseFaceKey: FaceKey | null): [number, number, number] {
  if (!baseFaceKey) return [5.6, 4.4, 6.2];
  const dNormal = FACE_BASIS[baseFaceKey].normal;
  const uNormal = scaleVec(dNormal, -1);

  // Pick a clean front side perpendicular to uNormal
  const fNormal: Vec3 =
    dotVec(uNormal, [0, 0, 1]) === 0 ? [0, 0, 1] : [1, 0, 0];
  const rNormal = crossVec(uNormal, fNormal);

  const distU = 4.4;
  const distF = 6.2;
  const distR = 5.4;

  return [
    uNormal[0] * distU + fNormal[0] * distF + rNormal[0] * distR,
    uNormal[1] * distU + fNormal[1] * distF + rNormal[1] * distR,
    uNormal[2] * distU + fNormal[2] * distF + rNormal[2] * distR,
  ];
}
