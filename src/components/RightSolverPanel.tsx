import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  RotateCw,
} from 'lucide-react';
import { ELEMENT_BY_ID } from '../data/elements';
import {
  describeMove,
  getCenterOffsets,
  isSupercubeSolved,
} from '../engine/cubeEngine';
import { FACE_KEYS } from '../engine/types';
import { useCubeStore } from '../store/useCubeStore';

export function RightSolverPanel() {
  const solution = useCubeStore((s) => s.solution);
  const stepIndex = useCubeStore((s) => s.stepIndex);
  const historyStates = useCubeStore((s) => s.historyStates);
  const displayState = useCubeStore((s) => s.displayState);
  const solvedState = useCubeStore((s) => s.solvedState);
  const isSolving = useCubeStore((s) => s.isSolving);
  const solveError = useCubeStore((s) => s.solveError);
  const jumpToStep = useCubeStore((s) => s.jumpToStep);
  const validation = useCubeStore((s) => s.validation);
  const workerReady = useCubeStore((s) => s.workerReady);
  const account = useCubeStore((s) => s.account);
  const saveCurrentSolve = useCubeStore((s) => s.saveCurrentSolve);
  const saveCurrentScramble = useCubeStore((s) => s.saveCurrentScramble);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const handleSave = (kind: 'solve' | 'scramble') => {
    const res = kind === 'solve' ? saveCurrentSolve() : saveCurrentScramble();
    setSavedNotice(res.ok ? (kind === 'solve' ? 'Solve saved!' : 'Scramble saved!') : res.error);
    window.setTimeout(() => setSavedNotice(null), 2200);
  };

  const offsets = useMemo(
    () => getCenterOffsets(displayState, solvedState),
    [displayState, solvedState]
  );

  const completelySolved = useMemo(
    () => isSupercubeSolved(displayState, solvedState),
    [displayState, solvedState]
  );

  const activeMove = solution?.moves[stepIndex] ?? null;
  const stateBeforeMove = historyStates[stepIndex] ?? displayState;
  const isStage2 = activeMove?.stage === 2;

  const misalignedCount = FACE_KEYS.filter((f) => offsets[f] !== 0).length;

  const handleCopyMoves = () => {
    if (!solution) return;
    const s1 = solution.stage1Moves.map((m) => m.notation).join(' ');
    const s2 = solution.stage2Moves.map((m) => m.notation).join(' ');
    const text = `Stage 1 (Corners & Edges, ${solution.stage1Moves.length}): ${s1 || 'none'}\nStage 2 (Center Alignment, ${solution.stage2Moves.length}): ${s2 || 'none'}`;
    navigator.clipboard?.writeText(text).catch(() => {});
  };

  return (
    <aside className="w-[310px] xl:w-[340px] shrink-0 border-l border-lab-border bg-[#0f1623]/92 flex flex-col gap-3 p-3.5 overflow-y-auto z-20">
      {/* 1. CURRENT STEP CARD */}
      <div
        className={`rounded-2xl p-4 border transition ${
          isStage2
            ? 'bg-amber-500/8 border-amber-500/40'
            : completelySolved
            ? 'bg-emerald-500/8 border-emerald-500/40'
            : 'bg-lab-panel border-lab-border'
        }`}
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-semibold tracking-[0.12em] text-slate-400 uppercase">
            {isStage2 ? 'Stage 2 · Center Twist Fix' : 'Current Step'}
          </span>
          {solution && (
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-lab-bg/80 border border-lab-border text-slate-300">
              {solution.solveTimeMs} ms
            </span>
          )}
        </div>

        {isSolving || !workerReady ? (
          <div className="py-5 flex flex-col items-center gap-2 text-slate-300">
            <Loader2 className="w-6 h-6 text-cyan-300 animate-spin" />
            <span className="text-xs">
              {workerReady ? 'Searching optimal supercube path…' : 'Initializing Kociemba tables…'}
            </span>
          </div>
        ) : solveError ? (
          <div className="py-2 flex items-start gap-2 text-rose-300 text-xs">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Cannot Solve</p>
              <p className="text-rose-200/80 mt-0.5">{solveError}</p>
            </div>
          </div>
        ) : completelySolved ? (
          <div className="py-3 flex flex-col items-center text-center gap-1.5">
            <CheckCircle2 className="w-9 h-9 text-emerald-400" />
            <p className="text-sm font-semibold text-emerald-300">All 54 Stickers &amp; 6 Centers Aligned</p>
            <p className="text-[11px] text-slate-400">
              Every element tile and center heading matches 0°!
            </p>
          </div>
        ) : activeMove ? (
          <div className="flex flex-col items-center text-center gap-2">
            <div
              className={`min-w-[74px] px-4 py-2 rounded-xl font-mono text-3xl font-bold tracking-tight border shadow-lg ${
                isStage2
                  ? 'bg-amber-500/20 text-amber-200 border-amber-400/50 shadow-amber-500/15'
                  : 'bg-cyan-500/15 text-cyan-200 border-cyan-400/50 shadow-cyan-500/15'
              }`}
            >
              {activeMove.notation}
            </div>
            <p className="text-xs font-medium text-slate-200">
              {describeMove(activeMove, stateBeforeMove)}
            </p>
            {activeMove.groupLabel && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-200">
                Macro: {activeMove.groupLabel}
              </span>
            )}
          </div>
        ) : (
          <div className="py-3 text-center text-xs text-slate-400">
            Click <span className="text-cyan-300 font-medium">Scramble</span> or switch to{' '}
            <span className="text-cyan-300 font-medium">Input</span> to solve a custom state.
          </div>
        )}
      </div>

      {/* 2. CENTER ORIENTATION MATRIX (6 circular gauges) */}
      <div className="rounded-2xl p-3.5 bg-lab-panel border border-lab-border">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[11px] font-semibold tracking-[0.12em] text-slate-400 uppercase">
            Center Orientation
          </span>
          <span
            className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
              misalignedCount === 0
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
            }`}
          >
            {misalignedCount === 0 ? '6/6 Aligned' : `${misalignedCount} Off`}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {FACE_KEYS.map((f) => {
            const centerId = displayState.stickers[f][4].elementId;
            const el = ELEMENT_BY_ID[centerId];
            const off = offsets[f];
            const deg = off * 90;
            const ringClass =
              off === 0
                ? 'border-emerald-400/70 text-emerald-200 bg-emerald-500/10'
                : off === 2
                ? 'border-rose-400/80 text-rose-200 bg-rose-500/12 shadow-[0_0_12px_rgba(244,63,94,0.2)]'
                : 'border-amber-400/80 text-amber-200 bg-amber-500/12 shadow-[0_0_12px_rgba(245,158,11,0.2)]';
            const badgeClass =
              off === 0 ? 'text-emerald-300' : off === 2 ? 'text-rose-300' : 'text-amber-300';

            return (
              <div
                key={f}
                className="flex flex-col items-center gap-1 p-2 rounded-xl bg-lab-bg/60 border border-lab-border/70"
              >
                <div
                  className={`w-11 h-11 rounded-full border-2 flex items-center justify-center transition ${ringClass}`}
                >
                  <span
                    className="font-bold text-sm select-none inline-block"
                    style={{ transform: `rotate(${deg}deg)` }}
                  >
                    {el?.symbol ?? f}
                  </span>
                </div>
                <span className="text-[10px] text-slate-400 font-medium">{f} · {el?.faceId}</span>
                <span className={`text-[10px] font-mono font-semibold ${badgeClass}`}>
                  {deg}°{off === 0 ? ' ✓' : ''}
                </span>
              </div>
            );
          })}
        </div>

        {/* Parity badge */}
        <div className="mt-3 pt-2.5 border-t border-lab-border/70 flex items-center justify-between text-[10px]">
          <span className="text-slate-400 flex items-center gap-1">
            <RotateCw className="w-3 h-3" /> Center twist parity
          </span>
          <span
            className={`font-mono font-semibold ${
              validation.centerParityOk ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            Σ={validation.centerTwistSum} ({validation.centerParityOk ? 'Valid' : 'Invalid'})
          </span>
        </div>
      </div>

      {/* 3. SOLUTION MOVE SEQUENCE (Dual-Track Stage 1 & Stage 2) */}
      <div className="rounded-2xl p-3.5 bg-lab-panel border border-lab-border flex-1 min-h-0 flex flex-col">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <span className="text-[11px] font-semibold tracking-[0.12em] text-slate-400 uppercase">
            Solution {solution ? `(${solution.moves.length} moves)` : ''}
          </span>
          <div className="flex items-center gap-2">
            {account && (
              <>
                <button
                  onClick={() => handleSave('scramble')}
                  className="flex items-center gap-1 text-[10px] text-amber-300/90 hover:text-amber-200 transition"
                  title="Save current scramble to account"
                >
                  <BookmarkPlus className="w-3 h-3" />
                  Scramble
                </button>
                {solution && (
                  <button
                    onClick={() => handleSave('solve')}
                    className="flex items-center gap-1 text-[10px] text-emerald-300/90 hover:text-emerald-200 transition"
                    title="Save current solve path to account"
                  >
                    <BookmarkPlus className="w-3 h-3" />
                    Solve
                  </button>
                )}
              </>
            )}
            {solution && solution.moves.length > 0 && (
              <button
                onClick={handleCopyMoves}
                className="flex items-center gap-1 text-[10px] text-slate-400 hover:text-cyan-300 transition"
                title="Copy move sequence"
              >
                <Copy className="w-3 h-3" />
                Copy
              </button>
            )}
          </div>
        </div>
        {savedNotice && (
          <div className="mb-2 text-[10px] font-mono text-emerald-300 flex items-center gap-1">
            <Check className="w-3 h-3" /> {savedNotice}
          </div>
        )}

        {!solution ? (
          <p className="text-xs text-slate-500 py-4 text-center">No active solution yet.</p>
        ) : (
          <div className="flex flex-col gap-3 overflow-y-auto pr-0.5">
            {/* Stage 1 */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-medium text-cyan-300">
                  Stage 1 · Corners &amp; Edges ({solution.stage1Moves.length})
                </span>
                {solution.mode === 'optimal' && solution.baselineMoveCount !== undefined && (
                  <span className="text-[10px] font-mono text-slate-500">
                    {solution.candidatesEvaluated} paths
                  </span>
                )}
              </div>
              {solution.stage1Moves.length === 0 ? (
                <div className="text-[11px] text-emerald-300/90 bg-emerald-500/10 border border-emerald-500/25 rounded-lg px-2.5 py-1.5">
                  Outer pieces already solved!
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {solution.stage1Moves.map((mv, i) => {
                    const active = stepIndex === i;
                    const done = stepIndex > i;
                    return (
                      <button
                        key={`s1-${i}`}
                        onClick={() => jumpToStep(i)}
                        className={`min-w-[32px] px-1.5 py-1 rounded-lg font-mono text-xs font-semibold border transition ${
                          active
                            ? 'bg-cyan-400 text-slate-950 border-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.5)] scale-105'
                            : done
                            ? 'bg-cyan-500/10 text-cyan-300/60 border-cyan-500/20'
                            : 'bg-lab-bg text-slate-200 border-lab-border hover:border-cyan-400/50'
                        }`}
                      >
                        {mv.notation}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Stage 2 */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-medium text-amber-300">
                  Stage 2 · Center Alignment ({solution.stage2Moves.length})
                </span>
                {solution.stage2Moves.length === 0 && (
                  <span className="text-[10px] font-mono text-emerald-400">0 twisted ✓</span>
                )}
              </div>
              {solution.stage2Moves.length === 0 ? (
                <div className="text-[11px] text-emerald-300/90 bg-emerald-500/10 border border-emerald-500/25 rounded-lg px-2.5 py-1.5">
                  All 6 centers land aligned at 0°!
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {solution.stage2Moves.map((mv, i) => {
                    const globalIdx = solution.stage1Moves.length + i;
                    const active = stepIndex === globalIdx;
                    const done = stepIndex > globalIdx;
                    return (
                      <button
                        key={`s2-${i}`}
                        onClick={() => jumpToStep(globalIdx)}
                        className={`min-w-[32px] px-1.5 py-1 rounded-lg font-mono text-xs font-semibold border transition ${
                          active
                            ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.5)] scale-105'
                            : done
                            ? 'bg-amber-500/10 text-amber-300/60 border-amber-500/20'
                            : 'bg-amber-500/10 text-amber-200 border-amber-500/35 hover:border-amber-400/70'
                        }`}
                      >
                        {mv.notation}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
