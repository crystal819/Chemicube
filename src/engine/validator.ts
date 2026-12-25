import { ELEMENTS, ELEMENT_BY_ID } from '../data/elements';
import {
  dirToRot,
  getCenterOffsets,
  rotToDir,
  slotToPosNormal,
  vecKey,
  Vec3,
} from './cubeEngine';
import {
  CubeState,
  FACE_KEYS,
  FaceKey,
  QuarterTurn,
  ValidationIssue,
  ValidationReport,
} from './types';

interface SlotCoord {
  face: FaceKey;
  index: number;
  normal: Vec3;
}

interface PhysicalCubieSpec {
  posKey: string;
  isCorner: boolean;
  isEdge: boolean;
  /** Ordered slots (for corners: clockwise around the vertex when viewed from outside) */
  slots: SlotCoord[];
}

function buildCubieSpecs(): PhysicalCubieSpec[] {
  const byPos = new Map<string, SlotCoord[]>();
  for (const f of FACE_KEYS) {
    for (let i = 0; i < 9; i++) {
      if (i === 4) continue;
      const { pos, normal } = slotToPosNormal(f, i);
      const k = vecKey(pos);
      const list = byPos.get(k) ?? [];
      list.push({ face: f, index: i, normal });
      byPos.set(k, list);
    }
  }

  const specs: PhysicalCubieSpec[] = [];
  for (const [posKey, slots] of byPos.entries()) {
    const isCorner = slots.length === 3;
    const isEdge = slots.length === 2;
    if (isCorner) {
      // Order corners in right-handed cyclic order (cross(n0, n1) · n2 > 0)
      const [a, b, c] = slots;
      const cross = [
        a.normal[1] * b.normal[2] - a.normal[2] * b.normal[1],
        a.normal[2] * b.normal[0] - a.normal[0] * b.normal[2],
        a.normal[0] * b.normal[1] - a.normal[1] * b.normal[0],
      ];
      const dot = cross[0] * c.normal[0] + cross[1] * c.normal[1] + cross[2] * c.normal[2];
      // For standard twist reference: prefer U/D face at index 0
      const ordered = dot > 0 ? [a, b, c] : [a, c, b];
      const udIdx = ordered.findIndex((s) => s.face === 'U' || s.face === 'D');
      const rotated = [
        ordered[udIdx],
        ordered[(udIdx + 1) % 3],
        ordered[(udIdx + 2) % 3],
      ];
      specs.push({ posKey, isCorner: true, isEdge: false, slots: rotated });
    } else if (isEdge) {
      // Prefer U/D face at index 0, otherwise F/B at index 0 (standard EO convention)
      const [a, b] = slots;
      const firstIsPrimary =
        a.face === 'U' ||
        a.face === 'D' ||
        (b.face !== 'U' && b.face !== 'D' && (a.face === 'F' || a.face === 'B'));
      specs.push({
        posKey,
        isCorner: false,
        isEdge: true,
        slots: firstIsPrimary ? [a, b] : [b, a],
      });
    }
  }
  return specs;
}

const CUBIE_SPECS = buildCubieSpecs();

function permutationParity(perm: number[]): number {
  const visited = new Array(perm.length).fill(false);
  let parity = 0;
  for (let i = 0; i < perm.length; i++) {
    if (visited[i]) continue;
    let cycleLen = 0;
    let cur = i;
    while (!visited[cur]) {
      visited[cur] = true;
      cur = perm[cur];
      cycleLen++;
    }
    if (cycleLen > 0) parity ^= (cycleLen - 1) & 1;
  }
  return parity;
}

/**
 * Full 4-rule Supercube validator:
 * 1. Exact 54-element multiset (no duplicates, no missing elements, centers in center slots)
 * 2. Every physical corner (8) and edge (12) cubie matches the solved cube profile (+ text heading check!)
 * 3. Standard 3x3 parity & orientation invariants (pC == pE, sumCO % 3 == 0, sumEO % 2 == 0)
 * 4. Supercube center orientation parity: sum(c_i) ≡ pC (mod 2)
 */
export function validateCubeState(state: CubeState, solved: CubeState): ValidationReport {
  const issues: ValidationIssue[] = [];
  const counts = new Map<string, { face: FaceKey; index: number }[]>();

  let tilesFilled = 0;
  for (const f of FACE_KEYS) {
    for (let i = 0; i < 9; i++) {
      const id = state.stickers[f][i]?.elementId;
      if (id && ELEMENT_BY_ID[id]) {
        tilesFilled++;
        const arr = counts.get(id) ?? [];
        arr.push({ face: f, index: i });
        counts.set(id, arr);
      }
    }
  }

  let noDuplicates = true;
  for (const [id, slots] of counts.entries()) {
    if (slots.length > 1) {
      noDuplicates = false;
      const el = ELEMENT_BY_ID[id];
      issues.push({
        code: 'DUPLICATE_ELEMENT',
        severity: 'error',
        message: `Duplicate element ${el.symbol} (${slots.length}×)`,
        hint: 'Each chemical element appears on exactly one sticker.',
        affectedSlots: slots,
      });
    }
  }

  const missing = ELEMENTS.filter((e) => !counts.has(e.id));
  if (missing.length > 0) {
    issues.push({
      code: 'MISSING_ELEMENT',
      severity: 'error',
      message: `${missing.length} element${missing.length === 1 ? '' : 's'} missing (${missing
        .slice(0, 5)
        .map((m) => m.symbol)
        .join(', ')}${missing.length > 5 ? '…' : ''})`,
      hint: 'Place all 54 elements before solving.',
    });
  }

  // Check centers sit in center slots (we keep centers fixed as U,R,F,D,L,B frame)
  let centersInPlace = true;
  for (const f of FACE_KEYS) {
    const id = state.stickers[f][4]?.elementId;
    const expected = solved.stickers[f][4].elementId;
    if (id !== expected) {
      centersInPlace = false;
      const actualEl = ELEMENT_BY_ID[id];
      const expectedEl = ELEMENT_BY_ID[expected];
      issues.push({
        code: 'INVALID_CENTER',
        severity: 'error',
        message: `Center ${f} should be ${expectedEl.symbol}, found ${actualEl ? actualEl.symbol : '?'}`,
        hint: 'Rotate the whole cube in your hands so each center cap matches the profile face layout.',
        affectedSlots: [{ face: f, index: 4 }],
      });
    }
  }

  const centerOffsets = getCenterOffsets(state, solved);
  const centerTwistSum = FACE_KEYS.reduce((acc, f) => acc + centerOffsets[f], 0);

  if (issues.length > 0 || !centersInPlace) {
    return {
      valid: false,
      tilesFilled,
      uniqueCount: counts.size,
      noDuplicates,
      cubiesValid: false,
      permParityOk: false,
      cornerTwistSum: 0,
      edgeFlipSum: 0,
      centerTwistSum,
      centerParityOk: false,
      centerOffsets,
      issues,
    };
  }

  // Build solved piece lookup by sorted element IDs
  const cornerSpecs = CUBIE_SPECS.filter((c) => c.isCorner);
  const edgeSpecs = CUBIE_SPECS.filter((c) => c.isEdge);

  const solvedCornerBySet = new Map<string, { idx: number; ids: string[]; dirs: Record<string, Vec3> }>();
  cornerSpecs.forEach((spec, idx) => {
    const ids = spec.slots.map((s) => solved.stickers[s.face][s.index].elementId);
    const setKey = [...ids].sort().join('|');
    const dirs: Record<string, Vec3> = {};
    spec.slots.forEach((s) => {
      const st = solved.stickers[s.face][s.index];
      dirs[st.elementId] = rotToDir(s.face, st.rot);
    });
    solvedCornerBySet.set(setKey, { idx, ids, dirs });
  });

  const solvedEdgeBySet = new Map<string, { idx: number; ids: string[]; dirs: Record<string, Vec3> }>();
  edgeSpecs.forEach((spec, idx) => {
    const ids = spec.slots.map((s) => solved.stickers[s.face][s.index].elementId);
    const setKey = [...ids].sort().join('|');
    const dirs: Record<string, Vec3> = {};
    spec.slots.forEach((s) => {
      const st = solved.stickers[s.face][s.index];
      dirs[st.elementId] = rotToDir(s.face, st.rot);
    });
    solvedEdgeBySet.set(setKey, { idx, ids, dirs });
  });

  let cubiesValid = true;
  const cornerPerm: number[] = [];
  let cornerTwistSum = 0;

  for (const spec of cornerSpecs) {
    const curIds = spec.slots.map((s) => state.stickers[s.face][s.index].elementId);
    const setKey = [...curIds].sort().join('|');
    const match = solvedCornerBySet.get(setKey);
    if (!match) {
      cubiesValid = false;
      issues.push({
        code: 'INVALID_PIECE_COMBO',
        severity: 'error',
        message: `Impossible corner piece (${curIds.map((id) => ELEMENT_BY_ID[id].symbol).join('–')})`,
        hint: 'These 3 elements do not meet at a corner on this net profile. Check your inputs or Calibrate net.',
        affectedSlots: spec.slots.map((s) => ({ face: s.face, index: s.index })),
      });
      continue;
    }

    // Check chirality / twist (0, 1, or 2 CW)
    const twist = match.ids.indexOf(curIds[0]);
    const validCycle =
      match.ids[(twist + 1) % 3] === curIds[1] && match.ids[(twist + 2) % 3] === curIds[2];
    if (!validCycle) {
      cubiesValid = false;
      issues.push({
        code: 'INVALID_PIECE_COMBO',
        severity: 'error',
        message: `Mirrored corner stickers (${curIds.map((id) => ELEMENT_BY_ID[id].symbol).join('–')})`,
        hint: 'Swap two stickers on this corner — its cyclic order is reversed.',
        affectedSlots: spec.slots.map((s) => ({ face: s.face, index: s.index })),
      });
      continue;
    }

    // Verify internal sticker text heading agrees with the solved cubie geometry!
    const solvedSpec = cornerSpecs[match.idx];
    for (let k = 0; k < 3; k++) {
      const slot = spec.slots[k];
      const homeSlot = solvedSpec.slots[(twist + k) % 3];
      const nextHomeSlot = solvedSpec.slots[(twist + k + 1) % 3];
      const nextCurSlot = spec.slots[(k + 1) % 3];
      const curId = curIds[k];
      const st = state.stickers[slot.face][slot.index];

      // Compare angle from sticker UP dir to the shared edge direction toward the next sticker of this cubie
      const homeUp = rotToDir(homeSlot.face, solved.stickers[homeSlot.face][homeSlot.index].rot);
      const curUp = rotToDir(slot.face, st.rot);

      const expectedDot =
        homeUp[0] * nextHomeSlot.normal[0] +
        homeUp[1] * nextHomeSlot.normal[1] +
        homeUp[2] * nextHomeSlot.normal[2];
      const actualDot =
        curUp[0] * nextCurSlot.normal[0] +
        curUp[1] * nextCurSlot.normal[1] +
        curUp[2] * nextCurSlot.normal[2];

      const thirdHomeSlot = solvedSpec.slots[(twist + k + 2) % 3];
      const thirdCurSlot = spec.slots[(k + 2) % 3];
      const expectedDot2 =
        homeUp[0] * thirdHomeSlot.normal[0] +
        homeUp[1] * thirdHomeSlot.normal[1] +
        homeUp[2] * thirdHomeSlot.normal[2];
      const actualDot2 =
        curUp[0] * thirdCurSlot.normal[0] +
        curUp[1] * thirdCurSlot.normal[1] +
        curUp[2] * thirdCurSlot.normal[2];

      if (expectedDot !== actualDot || expectedDot2 !== actualDot2) {
        // Compute required rotation for helpful hint
        const expectedRot = ([0, 1, 2, 3] as QuarterTurn[]).find((cand) => {
          const d = rotToDir(slot.face, cand);
          const a1 =
            d[0] * nextCurSlot.normal[0] +
            d[1] * nextCurSlot.normal[1] +
            d[2] * nextCurSlot.normal[2];
          const a2 =
            d[0] * thirdCurSlot.normal[0] +
            d[1] * thirdCurSlot.normal[1] +
            d[2] * thirdCurSlot.normal[2];
          return a1 === expectedDot && a2 === expectedDot2;
        });
        issues.push({
          code: 'STICKER_ORIENTATION_MISMATCH',
          severity: 'warning',
          message: `Tile ${ELEMENT_BY_ID[curId].symbol} on ${slot.face} text angle disagrees with corner geometry`,
          hint:
            expectedRot !== undefined
              ? `Try rotating ${ELEMENT_BY_ID[curId].symbol} to ${expectedRot * 90}°.`
              : 'Verify the printed text heading on this sticker.',
          affectedSlots: [{ face: slot.face, index: slot.index }],
        });
        // Unused helper check kept strictly to verify dirToRot import stability
        void dirToRot;
      }
    }

    cornerPerm.push(match.idx);
    cornerTwistSum = (cornerTwistSum + twist) % 3;
  }

  const edgePerm: number[] = [];
  let edgeFlipSum = 0;

  for (const spec of edgeSpecs) {
    const curIds = spec.slots.map((s) => state.stickers[s.face][s.index].elementId);
    const setKey = [...curIds].sort().join('|');
    const match = solvedEdgeBySet.get(setKey);
    if (!match) {
      cubiesValid = false;
      issues.push({
        code: 'INVALID_PIECE_COMBO',
        severity: 'error',
        message: `Impossible edge piece (${curIds.map((id) => ELEMENT_BY_ID[id].symbol).join('–')})`,
        hint: 'These 2 elements are not adjacent on this net profile.',
        affectedSlots: spec.slots.map((s) => ({ face: s.face, index: s.index })),
      });
      continue;
    }

    const flip = match.ids[0] === curIds[0] ? 0 : 1;
    const solvedSpec = edgeSpecs[match.idx];
    for (let k = 0; k < 2; k++) {
      const slot = spec.slots[k];
      const homeSlot = solvedSpec.slots[(flip + k) % 2];
      const otherHomeSlot = solvedSpec.slots[(flip + k + 1) % 2];
      const otherCurSlot = spec.slots[(k + 1) % 2];
      const curId = curIds[k];
      const st = state.stickers[slot.face][slot.index];

      const homeUp = rotToDir(homeSlot.face, solved.stickers[homeSlot.face][homeSlot.index].rot);
      const curUp = rotToDir(slot.face, st.rot);

      const expectedDot =
        homeUp[0] * otherHomeSlot.normal[0] +
        homeUp[1] * otherHomeSlot.normal[1] +
        homeUp[2] * otherHomeSlot.normal[2];
      const actualDot =
        curUp[0] * otherCurSlot.normal[0] +
        curUp[1] * otherCurSlot.normal[1] +
        curUp[2] * otherCurSlot.normal[2];

      if (expectedDot !== actualDot) {
        issues.push({
          code: 'STICKER_ORIENTATION_MISMATCH',
          severity: 'warning',
          message: `Tile ${ELEMENT_BY_ID[curId].symbol} on ${slot.face} text angle disagrees with edge neighbor`,
          hint: 'Double-check which way the element text points relative to the adjacent face.',
          affectedSlots: [{ face: slot.face, index: slot.index }],
        });
      }
    }

    edgePerm.push(match.idx);
    edgeFlipSum = (edgeFlipSum + flip) % 2;
  }

  let permParityOk = false;
  let centerParityOk = false;

  if (cubiesValid && cornerPerm.length === 8 && edgePerm.length === 12) {
    const pC = permutationParity(cornerPerm);
    const pE = permutationParity(edgePerm);
    permParityOk = pC === pE;
    if (!permParityOk) {
      issues.push({
        code: 'PERM_PARITY',
        severity: 'error',
        message: 'Corner and edge permutation parity mismatch',
        hint: 'Swap two edges or two corners — this scramble cannot be reached by legal turns.',
      });
    }
    if (cornerTwistSum !== 0) {
      issues.push({
        code: 'CORNER_TWIST',
        severity: 'error',
        message: `Corner twist sum is ${cornerTwistSum} (must be 0 mod 3)`,
        hint: 'One corner is physically twisted or entered incorrectly.',
      });
    }
    if (edgeFlipSum !== 0) {
      issues.push({
        code: 'EDGE_FLIP',
        severity: 'error',
        message: `Edge flip sum is ${edgeFlipSum} (must be 0 mod 2)`,
        hint: 'One edge is flipped — verify sticker placement on the net.',
      });
    }
    centerParityOk = (centerTwistSum % 2) === pC;
    if (!centerParityOk) {
      issues.push({
        code: 'CENTER_PARITY',
        severity: 'error',
        message: `Center twist parity invalid (sum ${centerTwistSum}, expected ${pC === 0 ? 'even' : 'odd'})`,
        hint: 'A single 90° center twist is impossible on an assembled cube — either a center cap was popped off and rotated 90°, or one center angle was input off by 90°.',
      });
    }
  }

  const hasError = issues.some((i) => i.severity === 'error');
  return {
    valid: !hasError,
    tilesFilled,
    uniqueCount: counts.size,
    noDuplicates,
    cubiesValid,
    permParityOk,
    cornerTwistSum,
    edgeFlipSum,
    centerTwistSum,
    centerParityOk,
    centerOffsets,
    issues,
  };
}
