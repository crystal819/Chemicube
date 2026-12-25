import Cube from 'cubejs';
import {
  applyMoves,
  areOuterPiecesSolved,
  getCenterOffsets,
  isSupercubeSolved,
  parseAlg,
  parseMove,
  simplifyMoves,
  toCubejsFacelets,
} from './cubeEngine';
import { estimateCenterFixCost, solveCenterOffsets } from './centerSolver';
import type { CubeState, MoveToken, SolveResult } from './types';

let solverInitialized = false;

export function ensureKociembaReady(): void {
  if (!solverInitialized) {
    Cube.initSolver();
    solverInitialized = true;
  }
}

/** Distinct 1-move prefixes used to diversify Kociemba solutions in Optimal mode */
const OPTIMAL_PREFIXES: string[] = [
  '',
  'U', "U'", 'U2',
  'R', "R'", 'R2',
  'F', "F'", 'F2',
  'D', "D'", 'D2',
  'L', "L'", 'L2',
  'B', "B'", 'B2',
];

/**
 * Two-stage Chemicube supercube solver:
 * - Stage 1: Solves all 8 corners and 12 edges via Kociemba Two-Phase (cubejs)
 * - Stage 2: Resolves all 6 center orientations (mod 4) via shortest pure commutator sequence
 * - Optimal mode: Evaluates 19 diverse Stage-1 candidates and picks the shortest combined total
 */
export function solveChemicube(
  state: CubeState,
  solved: CubeState,
  mode: 'beginner' | 'optimal' = 'optimal'
): SolveResult {
  const t0 = performance.now();

  // Short-circuit if already solved
  if (isSupercubeSolved(state, solved)) {
    return {
      moves: [],
      stage1Moves: [],
      stage2Moves: [],
      afterStage1State: state,
      stage1CenterOffsets: getCenterOffsets(state, solved),
      candidatesEvaluated: 1,
      solveTimeMs: Math.round(performance.now() - t0),
      mode,
    };
  }

  // Short-circuit if outer pieces are already solved and only centers need twisting!
  if (areOuterPiecesSolved(state, solved)) {
    const offsets = getCenterOffsets(state, solved);
    const stage2Moves = solveCenterOffsets(offsets);
    return {
      moves: stage2Moves,
      stage1Moves: [],
      stage2Moves,
      afterStage1State: state,
      stage1CenterOffsets: offsets,
      candidatesEvaluated: 1,
      solveTimeMs: Math.round(performance.now() - t0),
      mode,
    };
  }

  ensureKociembaReady();
  const baseFacelets = toCubejsFacelets(state);
  const prefixes = mode === 'optimal' ? OPTIMAL_PREFIXES : [''];

  let bestStage1: MoveToken[] = [];
  let bestAfterStage1: CubeState = state;
  let bestOffsets = getCenterOffsets(state, solved);
  let bestEstTotal = Infinity;
  let baselineTotal = 0;

  for (let i = 0; i < prefixes.length; i++) {
    const pref = prefixes[i];
    const c = Cube.fromString(baseFacelets);
    const prefTokens = pref ? [parseMove(pref, 1)] : [];
    if (pref) c.move(pref);
    const algStr = c.isSolved() ? '' : c.solve();
    const candidateS1 = simplifyMoves([
      ...prefTokens,
      ...parseAlg(algStr, 1),
    ]);

    const afterS1 = applyMoves(state, candidateS1);
    const offsets = getCenterOffsets(afterS1, solved);
    const estS2 = estimateCenterFixCost(offsets);
    const total = candidateS1.length + estS2;

    if (i === 0) baselineTotal = total;
    if (total < bestEstTotal) {
      bestEstTotal = total;
      bestStage1 = candidateS1;
      bestAfterStage1 = afterS1;
      bestOffsets = offsets;
      if (estS2 === 0 && candidateS1.length <= 20) break;
    }
  }

  const stage2Moves = solveCenterOffsets(bestOffsets);
  const combined = [...bestStage1, ...stage2Moves];

  return {
    moves: combined,
    stage1Moves: bestStage1,
    stage2Moves,
    afterStage1State: bestAfterStage1,
    stage1CenterOffsets: bestOffsets,
    candidatesEvaluated: prefixes.length,
    solveTimeMs: Math.round(performance.now() - t0),
    mode,
    baselineMoveCount: baselineTotal,
  };
}
