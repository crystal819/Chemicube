import { describe, expect, it } from 'vitest';
import {
  ALGORITHM_BY_ID,
  ALGORITHM_LIBRARY,
  ALG_SLOTS,
  DEFAULT_ALG_KEYBINDS,
  DEFAULT_ROUX_ALG_KEYBINDS,
} from '../../data/algorithms';
import { FACE_NET_PROFILES } from '../../data/profiles';
import {
  applyMove,
  applyMoves,
  areOuterPiecesSolved,
  createSolvedState,
  generateScramble,
  getCenterOffsets,
  isSupercubeSolved,
  parseAlg,
} from '../cubeEngine';
import { solveCenterOffsets } from '../centerSolver';
import { solveChemicube } from '../kociembaSolver';
import { computeOrientationFrame, mapLogicalMove } from '../orientation';
import { validateCubeState } from '../validator';
import { FACE_KEYS, FaceKey, QuarterTurn } from '../types';

describe('Chemicube supercube engine & solver', () => {
  it('verifies elementary center-twist algorithms leave outer cubies solved', () => {
    const solved = createSolvedState(FACE_NET_PROFILES['tiktok-physical']);

    // 1. (R L U2 R' L' U)2 rotates ONLY U by 180°
    const s180 = applyMoves(solved, parseAlg("R L U2 R' L' U R L U2 R' L' U"));
    expect(areOuterPiecesSolved(s180, solved)).toBe(true);
    expect(getCenterOffsets(s180, solved)).toEqual({
      U: 2, R: 0, F: 0, D: 0, L: 0, B: 0,
    });

    // 2. M E M' U M E' M' U' rotates ONLY L CW (+1) and U CCW (+3)
    const sAdj = applyMoves(solved, parseAlg("M E M' U M E' M' U'"));
    expect(areOuterPiecesSolved(sAdj, solved)).toBe(true);
    expect(getCenterOffsets(sAdj, solved)).toEqual({
      U: 3, R: 0, F: 0, D: 0, L: 1, B: 0,
    });

    // 3. M E M' U2 M E' M' U2 rotates ONLY L 180° and U 180°
    const sAdj180 = applyMoves(solved, parseAlg("M E M' U2 M E' M' U2"));
    expect(areOuterPiecesSolved(sAdj180, solved)).toBe(true);
    expect(getCenterOffsets(sAdj180, solved)).toEqual({
      U: 2, R: 0, F: 0, D: 0, L: 2, B: 0,
    });
  });

  it('solves ALL 2,048 reachable supercube center-twist vectors accurately', () => {
    const solved = createSolvedState(FACE_NET_PROFILES['aliexpress-render']);
    let checked = 0;

    for (let code = 0; code < 4096; code++) {
      const vec: Record<FaceKey, QuarterTurn> = {
        U: (code & 3) as QuarterTurn,
        R: ((code >> 2) & 3) as QuarterTurn,
        F: ((code >> 4) & 3) as QuarterTurn,
        D: ((code >> 6) & 3) as QuarterTurn,
        L: ((code >> 8) & 3) as QuarterTurn,
        B: ((code >> 10) & 3) as QuarterTurn,
      };
      const sum = FACE_KEYS.reduce((a, f) => a + vec[f], 0);
      if (sum % 2 !== 0) continue;

      const twisted = createSolvedState(FACE_NET_PROFILES['aliexpress-render']);
      for (const f of FACE_KEYS) {
        twisted.stickers[f][4].rot = ((twisted.stickers[f][4].rot + vec[f]) % 4) as QuarterTurn;
      }

      const fix = solveCenterOffsets(vec);
      const after = applyMoves(twisted, fix);
      expect(isSupercubeSolved(after, solved)).toBe(true);
      checked++;
    }

    expect(checked).toBe(2048);
  });

  it('catches impossible single 90° center twist parity error', () => {
    const solved = createSolvedState(FACE_NET_PROFILES['tiktok-physical']);
    const bad = createSolvedState(FACE_NET_PROFILES['tiktok-physical']);
    bad.stickers.F[4].rot = ((bad.stickers.F[4].rot + 1) % 4) as QuarterTurn;

    const report = validateCubeState(bad, solved);
    expect(report.valid).toBe(false);
    expect(report.centerParityOk).toBe(false);
    expect(report.issues.some((i) => i.code === 'CENTER_PARITY')).toBe(true);
  });

  it('passes validation and solves 30 random scrambles on both TikTok and AliExpress nets', () => {
    for (const netId of ['tiktok-physical', 'aliexpress-render'] as const) {
      const solved = createSolvedState(FACE_NET_PROFILES[netId]);
      for (let i = 0; i < 15; i++) {
        const scramble = generateScramble(20, 1000 + i * 37 + (netId === 'tiktok-physical' ? 0 : 9999));
        const scrambled = applyMoves(solved, scramble);

        const report = validateCubeState(scrambled, solved);
        expect(report.valid).toBe(true);
        expect(report.issues.filter((x) => x.severity === 'warning').length).toBe(0);

        const mode = i % 2 === 0 ? 'optimal' : 'beginner';
        const res = solveChemicube(scrambled, solved, mode);
        const afterStage1 = applyMoves(scrambled, res.stage1Moves);
        expect(areOuterPiecesSolved(afterStage1, solved)).toBe(true);

        const finalState = applyMoves(scrambled, res.moves);
        expect(isSupercubeSolved(finalState, solved)).toBe(true);
      }
    }
  });

  it('move inverses cancel back to solved state including center rotations', () => {
    const solved = createSolvedState(FACE_NET_PROFILES['tiktok-physical']);
    for (const base of ['U', 'R', 'F', 'D', 'L', 'B', 'M', 'E', 'S'] as const) {
      const s1 = applyMove(solved, base);
      const s2 = applyMove(s1, `${base}'`);
      expect(isSupercubeSolved(s2, solved)).toBe(true);

      const s4 = applyMoves(solved, [base, base, base, base]);
      expect(isSupercubeSolved(s4, solved)).toBe(true);
    }
  });

  it('maps camera-relative base orientation moves faithfully (CFOP commutators preserve outer pieces)', () => {
    const solved = createSolvedState(FACE_NET_PROFILES['tiktok-physical']);
    // Choose D = 'F' (front face as base), camera looking from +Y and -Z
    const frame = computeOrientationFrame('F', [0, 3, -5], [0, 0, -1]);
    expect(frame.D).toBe('F');
    expect(frame.U).toBe('B');

    // Verify 8-move adjacent commutator mapped into this oriented frame twists ONLY logical L & U centers!
    const logicalAlg = parseAlg("M E M' U M E' M' U'");
    const mapped = logicalAlg.map((m) => mapLogicalMove(m, frame));
    const after = applyMoves(solved, mapped);
    expect(areOuterPiecesSolved(after, solved)).toBe(true);
    const offsets = getCenterOffsets(after, solved);
    expect(offsets[frame.L]).toBe(1);
    expect(offsets[frame.U]).toBe(3);
  });

  it('validates Roux algorithms and default CFOP/Roux loadout keybind IDs', () => {
    const solved = createSolvedState(FACE_NET_PROFILES['tiktok-physical']);

    // Every default CFOP and Roux slot must point to a real algorithm in the library
    for (const slot of ALG_SLOTS) {
      expect(ALGORITHM_BY_ID[DEFAULT_ALG_KEYBINDS[slot]]).toBeDefined();
      expect(ALGORITHM_BY_ID[DEFAULT_ROUX_ALG_KEYBINDS[slot]]).toBeDefined();
    }

    // All library algorithms must parse cleanly
    const rouxAlgs = ALGORITHM_LIBRARY.filter((a) => a.category === 'Roux');
    expect(rouxAlgs.length).toBeGreaterThanOrEqual(10);
    for (const alg of ALGORITHM_LIBRARY) {
      const parsed = parseAlg(alg.moves.join(' '));
      expect(parsed.length).toBe(alg.moves.length);
    }

    // Helper: check that both Roux 1x2x3 side blocks (element IDs) remain intact
    const preservesRouxBlocks = (state: ReturnType<typeof createSolvedState>) => {
      const blockStickers: [FaceKey, number][] = [
        // Left 1x2x3 block
        ['L', 3], ['L', 4], ['L', 5], ['L', 6], ['L', 7], ['L', 8],
        ['F', 3], ['F', 6],
        ['B', 5], ['B', 8],
        ['D', 0], ['D', 3], ['D', 6],
        // Right 1x2x3 block
        ['R', 3], ['R', 4], ['R', 5], ['R', 6], ['R', 7], ['R', 8],
        ['F', 5], ['F', 8],
        ['B', 3], ['B', 6],
        ['D', 2], ['D', 5], ['D', 8],
      ];
      return blockStickers.every(
        ([f, idx]) => state.stickers[f][idx].elementId === solved.stickers[f][idx].elementId
      );
    };

    const blockPreservingIds = [
      'roux-cmll-h',
      'roux-cmll-pi',
      'roux-cmll-j',
      'roux-cmll-anti-niklas',
      'roux-4c-dots',
      'roux-4c-cycle',
    ];
    for (const id of blockPreservingIds) {
      const alg = ALGORITHM_BY_ID[id];
      expect(alg, `Missing alg ${id}`).toBeDefined();
      const after = applyMoves(solved, parseAlg(alg.moves.join(' ')));
      expect(preservesRouxBlocks(after), `${id} should preserve Roux 1x2x3 blocks`).toBe(true);
    }

    // LSE 4c Dots and Swap should preserve all corners as well (M-slice & U2 only)
    const dots = applyMoves(solved, parseAlg(ALGORITHM_BY_ID['roux-4c-dots'].moves.join(' ')));
    for (const f of ['U', 'D', 'F', 'B', 'L', 'R'] as FaceKey[]) {
      for (const ci of [0, 2, 6, 8]) {
        expect(dots.stickers[f][ci].elementId).toBe(solved.stickers[f][ci].elementId);
      }
    }
  });
});
