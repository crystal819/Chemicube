import { ensureKociembaReady, solveChemicube } from './kociembaSolver';
import type { CubeState, SolveResult } from './types';

export type SolverWorkerRequest =
  | { type: 'INIT' }
  | {
      type: 'SOLVE';
      requestId: number;
      state: CubeState;
      solved: CubeState;
      mode: 'beginner' | 'optimal';
    }
  | {
      type: 'HINT';
      requestId: number;
      state: CubeState;
      solved: CubeState;
    };

export type SolverWorkerResponse =
  | { type: 'READY' }
  | { type: 'SOLVED'; requestId: number; result: SolveResult }
  | { type: 'HINT_READY'; requestId: number; result: SolveResult }
  | { type: 'ERROR'; requestId?: number; error: string };

self.onmessage = (event: MessageEvent<SolverWorkerRequest>) => {
  const msg = event.data;
  try {
    if (msg.type === 'INIT') {
      ensureKociembaReady();
      self.postMessage({ type: 'READY' } satisfies SolverWorkerResponse);
      return;
    }

    if (msg.type === 'SOLVE') {
      const result = solveChemicube(msg.state, msg.solved, msg.mode);
      self.postMessage({
        type: 'SOLVED',
        requestId: msg.requestId,
        result,
      } satisfies SolverWorkerResponse);
      return;
    }

    if (msg.type === 'HINT') {
      const result = solveChemicube(msg.state, msg.solved, 'optimal');
      self.postMessage({
        type: 'HINT_READY',
        requestId: msg.requestId,
        result,
      } satisfies SolverWorkerResponse);
    }
  } catch (err) {
    self.postMessage({
      type: 'ERROR',
      requestId: msg.type === 'SOLVE' || msg.type === 'HINT' ? msg.requestId : undefined,
      error: err instanceof Error ? err.message : String(err),
    } satisfies SolverWorkerResponse);
  }
};
