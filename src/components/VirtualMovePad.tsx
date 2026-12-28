import { useEffect, useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  CheckCircle2,
  Compass,
  Hand,
  Keyboard,
  Lightbulb,
  Loader2,
  LocateFixed,
  Redo2,
  RotateCw,
  Shield,
  Sparkles,
  Timer,
  Trash2,
  Undo2,
  Wand2,
  Zap,
} from 'lucide-react';
import { ALGORITHM_BY_ID, ALG_SLOTS, formatKeyLabel } from '../data/algorithms';
import {
  CENTER_ELEMENT_BY_FACE,
  ELEMENT_BY_ID,
  FACE_ACCENT_COLOR,
  FACE_LABEL,
  FACE_ORDER,
} from '../data/elements';
import { EDITION_BY_ID } from '../data/profiles';
import { getCenterOffsets, isSupercubeSolved } from '../engine/cubeEngine';
import { worldMoveToLogicalMove } from '../engine/orientation';
import { BaseMove, FACE_KEYS, FaceKey } from '../engine/types';
import { useCubeStore } from '../store/useCubeStore';

const FACE_MOVES: { base: FaceKey; label: string }[] = [
  { base: 'U', label: 'Top' },
  { base: 'D', label: 'Base (D)' },
  { base: 'F', label: 'Front' },
  { base: 'B', label: 'Back' },
  { base: 'L', label: 'Left' },
  { base: 'R', label: 'Right' },
];

const SLICE_MOVES: { base: BaseMove; label: string; follows: string }[] = [
  { base: 'M', label: 'Middle', follows: 'follows L' },
  { base: 'E', label: 'Equatorial', follows: 'follows D' },
  { base: 'S', label: 'Standing', follows: 'follows F' },
];

function formatTime(ms: number): string {
  const totalSec = ms / 1000;
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins > 0) {
    return `${mins}:${secs.toFixed(2).padStart(5, '0')}`;
  }
  return `${secs.toFixed(2)}s`;
}

export function VirtualMovePadPanel() {
  const displayState = useCubeStore((s) => s.displayState);
  const solvedState = useCubeStore((s) => s.solvedState);
  const editionId = useCubeStore((s) => s.editionId);
  const playTier = useCubeStore((s) => s.playTier);
  const setPlayTier = useCubeStore((s) => s.setPlayTier);
  const queueManualMove = useCubeStore((s) => s.queueManualMove);
  const queueLogicalPlayMove = useCubeStore((s) => s.queueLogicalPlayMove);
  const undoManualMove = useCubeStore((s) => s.undoManualMove);
  const redoManualMove = useCubeStore((s) => s.redoManualMove);
  const clearManualHistory = useCubeStore((s) => s.clearManualHistory);
  const manualHistory = useCubeStore((s) => s.manualHistory);
  const manualRedoStack = useCubeStore((s) => s.manualRedoStack);
  const manualMoveCount = useCubeStore((s) => s.manualMoveCount);
  const timerRunning = useCubeStore((s) => s.timerRunning);
  const timerStartedAt = useCubeStore((s) => s.timerStartedAt);
  const timerElapsedMs = useCubeStore((s) => s.timerElapsedMs);
  const resetTimer = useCubeStore((s) => s.resetTimer);
  const dragTurnEnabled = useCubeStore((s) => s.dragTurnEnabled);
  const setDragTurnEnabled = useCubeStore((s) => s.setDragTurnEnabled);
  const playBaseFace = useCubeStore((s) => s.playBaseFace);
  const setPlayBaseFace = useCubeStore((s) => s.setPlayBaseFace);
  const orientationFrame = useCubeStore((s) => s.orientationFrame);
  const recenterPlayCamera = useCubeStore((s) => s.recenterPlayCamera);
  const solveFromPlay = useCubeStore((s) => s.solveFromPlay);
  const pendingAnimation = useCubeStore((s) => s.pendingAnimation);
  const manualQueue = useCubeStore((s) => s.manualQueue);
  const manualSolvedBanner = useCubeStore((s) => s.manualSolvedBanner);

  // Hints (Casual mode only)
  const hintMoves = useCubeStore((s) => s.hintMoves);
  const hintTotalRemaining = useCubeStore((s) => s.hintTotalRemaining);
  const hintStage1Remaining = useCubeStore((s) => s.hintStage1Remaining);
  const hintLoading = useCubeStore((s) => s.hintLoading);
  const hintError = useCubeStore((s) => s.hintError);
  const requestHint = useCubeStore((s) => s.requestHint);
  const algKeybinds = useCubeStore((s) => s.algKeybinds);
  const actionKeybinds = useCubeStore((s) => s.actionKeybinds);
  const setMode = useCubeStore((s) => s.setMode);
  const account = useCubeStore((s) => s.account);
  const activateLoadout = useCubeStore((s) => s.activateLoadout);
  const saveCurrentSolve = useCubeStore((s) => s.saveCurrentSolve);
  const saveCurrentScramble = useCubeStore((s) => s.saveCurrentScramble);

  const edition = EDITION_BY_ID[editionId];
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const isCasual = playTier === 'casual';

  const triggerSave = (kind: 'solve' | 'scramble') => {
    const res = kind === 'solve' ? saveCurrentSolve() : saveCurrentScramble();
    setSaveFeedback(res.ok ? (kind === 'solve' ? 'Solve saved!' : 'Scramble saved!') : res.error);
    window.setTimeout(() => setSaveFeedback(null), 2200);
  };

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 33);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const liveElapsed =
    timerRunning && timerStartedAt !== null ? Math.max(0, nowMs - timerStartedAt) : timerElapsedMs;

  const offsets = useMemo(
    () => getCenterOffsets(displayState, solvedState),
    [displayState, solvedState]
  );

  const completelySolved = useMemo(
    () => isSupercubeSolved(displayState, solvedState),
    [displayState, solvedState]
  );

  const misalignedCount = FACE_KEYS.filter((f) => offsets[f] !== 0).length;
  const busy = !!pendingAnimation || manualQueue.length > 0;

  return (
    <aside className="w-[340px] xl:w-[376px] shrink-0 border-l border-lab-border bg-[#0f1623]/94 flex flex-col gap-3 p-3.5 overflow-y-auto z-20">
      {/* Casual vs Strict Practice Sub-Mode Switcher */}
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-lab-bg border border-lab-border">
        <button
          onClick={() => setPlayTier('casual')}
          className={`py-2 px-2 rounded-xl text-center transition flex flex-col items-center gap-0.5 border ${
            isCasual
              ? 'bg-cyan-500/18 text-cyan-200 border-cyan-400/50'
              : 'text-slate-400 border-transparent hover:text-slate-200'
          }`}
        >
          <span className="text-xs font-semibold flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> Casual
          </span>
          <span className="text-[9px] opacity-75">Hints &amp; 1–0 Algs</span>
        </button>

        <button
          onClick={() => setPlayTier('strict')}
          className={`py-2 px-2 rounded-xl text-center transition flex flex-col items-center gap-0.5 border ${
            !isCasual
              ? 'bg-rose-500/18 text-rose-200 border-rose-400/50'
              : 'text-slate-400 border-transparent hover:text-slate-200'
          }`}
        >
          <span className="text-xs font-semibold flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5" /> Strict
          </span>
          <span className="text-[9px] opacity-75">No Helpers · Timed</span>
        </button>
      </div>

      {/* Status & Timer Card */}
      <div
        className={`rounded-2xl p-3.5 border transition ${
          manualSolvedBanner || (completelySolved && manualMoveCount > 0)
            ? 'bg-emerald-500/12 border-emerald-400/50'
            : !isCasual
            ? 'bg-lab-panel border-rose-500/25'
            : 'bg-lab-panel border-lab-border'
        }`}
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-semibold tracking-[0.12em] uppercase text-slate-400 flex items-center gap-1.5">
            <Timer className={`w-3.5 h-3.5 ${isCasual ? 'text-cyan-300' : 'text-rose-300'}`} />
            {isCasual ? 'Casual Practice' : 'Strict Competition'}
          </span>
          <button
            onClick={() => resetTimer()}
            className="text-[10px] font-mono text-slate-400 hover:text-cyan-300 transition"
          >
            Reset Timer
          </button>
        </div>

        <div className="flex items-end justify-between">
          <div>
            <div className="font-mono text-2xl font-bold text-slate-100 leading-none">
              {formatTime(liveElapsed)}
            </div>
            <div className="text-[10px] font-mono text-slate-400 mt-1">
              {manualMoveCount} turn{manualMoveCount === 1 ? '' : 's'}
              {completelySolved ? (
                <span className="text-emerald-400 ml-2">● Solved (0° centers)</span>
              ) : isCasual ? (
                <span className="text-amber-300 ml-2">
                  ● {misalignedCount} center{misalignedCount === 1 ? '' : 's'} off
                </span>
              ) : (
                <span className="text-slate-500 ml-2">● Timed</span>
              )}
            </div>
          </div>

          {(manualSolvedBanner || (completelySolved && manualMoveCount > 0)) && (
            <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-semibold">
              <CheckCircle2 className="w-3 h-3" />
              Solved!
            </div>
          )}
        </div>

        {isCasual && (
          <button
            onClick={() => solveFromPlay()}
            disabled={busy || completelySolved}
            className="mt-3 w-full py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition disabled:opacity-40 disabled:cursor-not-allowed bg-cyan-400 hover:bg-cyan-300 text-slate-950 shadow-[0_0_16px_rgba(34,211,238,0.3)]"
          >
            <Wand2 className="w-3.5 h-3.5" />
            Solve Current State
          </button>
        )}

        {/* Save Solve / Scramble actions */}
        <div className="mt-2 pt-2 border-t border-lab-border/70 flex items-center justify-between gap-1.5">
          {account ? (
            <>
              <button
                onClick={() => triggerSave('solve')}
                disabled={manualHistory.length === 0}
                className="flex-1 py-1.5 px-2 rounded-lg bg-lab-bg hover:bg-lab-panelLight border border-lab-border text-[10px] font-medium text-emerald-300 flex items-center justify-center gap-1 disabled:opacity-35 transition"
                title="Save current practice solve to your account"
              >
                <BookmarkPlus className="w-3 h-3" />
                Save Solve
              </button>
              <button
                onClick={() => triggerSave('scramble')}
                className="flex-1 py-1.5 px-2 rounded-lg bg-lab-bg hover:bg-lab-panelLight border border-lab-border text-[10px] font-medium text-amber-300 flex items-center justify-center gap-1 transition"
                title="Save current cube state / scramble to your account"
              >
                <BookmarkPlus className="w-3 h-3" />
                Save Scramble
              </button>
            </>
          ) : (
            <button
              onClick={() => setMode('settings')}
              className="w-full py-1 text-[10px] text-slate-400 hover:text-cyan-300 transition text-center"
            >
              Sign in in Settings to save solves &amp; scrambles
            </button>
          )}
        </div>
        {saveFeedback && (
          <div className="mt-1.5 text-[10px] font-mono text-emerald-300 flex items-center justify-center gap-1">
            <Check className="w-3 h-3" /> {saveFeedback}
          </div>
        )}
      </div>

      {/* CASUAL ONLY: Move Hints */}
      {isCasual && (
        <div className="rounded-2xl p-3 bg-lab-panel border border-cyan-500/25 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold tracking-[0.12em] uppercase text-cyan-300 flex items-center gap-1.5">
              <Lightbulb className="w-3.5 h-3.5" />
              Move Hints
            </span>
            <button
              onClick={() => requestHint()}
              disabled={busy || hintLoading || completelySolved}
              className="px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-cyan-200 text-[10px] font-semibold flex items-center gap-1 transition disabled:opacity-40"
              title="Shortcut: press H"
            >
              {hintLoading ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Lightbulb className="w-3 h-3" />
              )}
              Get Hint ({formatKeyLabel(actionKeybinds.hint)})
            </button>
          </div>

          {hintError && (
            <p className="text-[10px] text-rose-300">{hintError}</p>
          )}

          {hintMoves.length > 0 ? (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                <span>
                  {hintStage1Remaining > 0
                    ? `Stage 1 · ${hintTotalRemaining} moves left`
                    : `Stage 2 Center Fix · ${hintTotalRemaining} moves left`}
                </span>
                <button
                  onClick={() => queueManualMove(hintMoves[0])}
                  disabled={busy}
                  className="text-cyan-300 hover:text-cyan-200 font-semibold transition"
                >
                  Apply Next →
                </button>
              </div>
              <div className="flex items-center gap-1.5">
                {hintMoves.map((mv, i) => {
                  const displayMv = playBaseFace
                    ? worldMoveToLogicalMove(mv, orientationFrame)
                    : mv;
                  return (
                    <button
                      key={`hint-${i}`}
                      onClick={() => {
                        for (let j = 0; j <= i; j++) queueManualMove(hintMoves[j]);
                      }}
                      disabled={busy}
                      title={
                        playBaseFace
                          ? `World: ${mv.notation} · View: ${displayMv.notation}`
                          : `Click to execute ${mv.notation}`
                      }
                      className={`flex-1 py-1.5 rounded-lg font-mono text-xs font-bold border transition ${
                        i === 0
                          ? mv.stage === 2
                            ? 'bg-amber-400 text-slate-950 border-amber-300'
                            : 'bg-cyan-400 text-slate-950 border-cyan-300'
                          : 'bg-lab-bg text-slate-200 border-lab-border hover:border-cyan-400/50'
                      }`}
                    >
                      {displayMv.notation}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <p className="text-[10px] text-slate-500">
              Stuck? Press <kbd className="px-1 py-0.5 rounded bg-lab-bg border border-slate-700 font-mono text-[9px] text-slate-300">H</kbd> for the next optimal moves{playBaseFace ? ' in your current base/camera view.' : '.'}
            </p>
          )}
        </div>
      )}

      {/* CFOP Base / Camera-Relative Orientation Selector */}
      <div className="rounded-2xl p-3 bg-lab-panel border border-lab-border flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold tracking-[0.12em] uppercase text-cyan-300 flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5" />
            Base / Orientation (D Face)
          </span>
          {playBaseFace && (
            <button
              onClick={() => recenterPlayCamera()}
              className="flex items-center gap-1 text-[10px] font-mono text-slate-300 hover:text-cyan-300 transition"
              title="Re-center camera over the selected base's opposite U face"
            >
              <LocateFixed className="w-3 h-3" />
              View
            </button>
          )}
        </div>

        <div className="grid grid-cols-4 gap-1">
          <button
            onClick={() => setPlayBaseFace(null, true)}
            className={`py-1.5 px-1.5 rounded-lg border text-[10px] font-medium transition ${
              playBaseFace === null
                ? 'bg-cyan-400 text-slate-950 border-cyan-300 font-semibold'
                : 'bg-lab-bg text-slate-300 border-lab-border hover:border-slate-500'
            }`}
          >
            Fixed
          </button>
          {FACE_ORDER.map((fid) => {
            const center = CENTER_ELEMENT_BY_FACE[fid];
            const active = playBaseFace === fid;
            return (
              <button
                key={fid}
                onClick={() => setPlayBaseFace(fid, true)}
                className={`py-1.5 px-1.5 rounded-lg border text-[10px] font-medium flex items-center justify-center gap-1 transition ${
                  active
                    ? 'bg-cyan-500/20 text-white border-cyan-300 ring-1 ring-cyan-400/50'
                    : 'bg-lab-bg text-slate-300 border-lab-border hover:border-slate-500'
                }`}
                title={`Solve with ${FACE_LABEL[fid]} (${center.symbol}) on bottom (D). F/L/R/B follow your camera!`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: FACE_ACCENT_COLOR[fid] }}
                />
                <span>{center.symbol}</span>
              </button>
            );
          })}
        </div>

        <p className="text-[10px] text-slate-400 leading-snug">
          {playBaseFace ? (
            <>
              <span className="text-slate-200 font-medium">{FACE_LABEL[playBaseFace]}</span> locked on{' '}
              <span className="font-mono text-cyan-300">D</span> ·{' '}
              <span className="font-mono text-cyan-300">F / L / R / B</span> follow your screen!
            </>
          ) : (
            'Fixed world axes (default). Pick a base face above for camera-relative CFOP solving.'
          )}
        </p>
      </div>

      {/* Drag toggle + Undo/Redo (Undo/Redo hidden in Strict mode) */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => setDragTurnEnabled(!dragTurnEnabled)}
          className={`flex-1 py-2 px-2.5 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 transition ${
            dragTurnEnabled
              ? 'bg-cyan-500/15 border-cyan-400/45 text-cyan-200'
              : 'bg-lab-panel border-lab-border text-slate-400 hover:text-slate-200'
          }`}
          title="Drag directly on any sticker to turn its layer, or drag background to orbit"
        >
          <Hand className="w-3.5 h-3.5" />
          Drag Faces: {dragTurnEnabled ? 'On' : 'Off'}
        </button>

        {isCasual && (
          <>
            <button
              onClick={() => undoManualMove()}
              disabled={manualHistory.length === 0 || busy}
              className="p-2 rounded-xl bg-lab-panel hover:bg-lab-panelLight border border-lab-border text-slate-200 disabled:opacity-35 transition"
              title="Undo last move (Ctrl+Z / Backspace)"
            >
              <Undo2 className="w-4 h-4" />
            </button>

            <button
              onClick={() => redoManualMove()}
              disabled={manualRedoStack.length === 0 || busy}
              className="p-2 rounded-xl bg-lab-panel hover:bg-lab-panelLight border border-lab-border text-slate-200 disabled:opacity-35 transition"
              title="Redo move (Ctrl+Y)"
            >
              <Redo2 className="w-4 h-4" />
            </button>
          </>
        )}
      </div>

      {/* Face Move Pad */}
      <div className="rounded-2xl p-3 bg-lab-panel border border-lab-border flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold tracking-[0.12em] uppercase text-slate-400">
            Face Turns {playBaseFace ? '· Camera-Relative' : ''}
          </span>
          <span className="text-[10px] text-slate-500 font-mono">CW · CCW · 180°</span>
        </div>

        <div className="flex flex-col gap-1.5">
          {FACE_MOVES.map(({ base, label }) => {
            const worldFace = playBaseFace ? orientationFrame[base] : base;
            const centerEl = ELEMENT_BY_ID[displayState.stickers[worldFace][4].elementId];
            const pal = edition.palettes[centerEl.faceId];
            const off = offsets[worldFace];

            return (
              <div
                key={base}
                className="flex items-center gap-1.5 p-1 rounded-xl bg-lab-bg/70 border border-lab-border/70"
              >
                <div className="flex items-center gap-2 min-w-[98px] pl-1">
                  <span
                    className="w-6 h-6 rounded-md border flex items-center justify-center text-[11px] font-bold shrink-0"
                    style={{
                      backgroundColor: pal.bgInner,
                      borderColor: pal.border,
                      color:
                        edition.tileStyle === 'striped' || edition.tileStyle === 'solid'
                          ? '#0f172a'
                          : '#f8fafc',
                    }}
                  >
                    {centerEl.symbol}
                  </span>
                  <div className="leading-tight">
                    <div className="text-[11px] font-semibold text-slate-200">{label}</div>
                    {isCasual ? (
                      <div
                        className={`text-[9px] font-mono ${
                          off === 0 ? 'text-emerald-400/80' : 'text-amber-300'
                        }`}
                      >
                        {off * 90}°
                      </div>
                    ) : (
                      <div className="text-[9px] font-mono text-slate-500">{centerEl.faceId}</div>
                    )}
                  </div>
                </div>

                <div className="flex-1 grid grid-cols-3 gap-1">
                  <MoveButton label={base} onClick={() => queueLogicalPlayMove(base)} />
                  <MoveButton label={`${base}'`} onClick={() => queueLogicalPlayMove(`${base}'`)} subtle />
                  <MoveButton label={`${base}2`} onClick={() => queueLogicalPlayMove(`${base}2`)} accent />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Slice Moves */}
      <div className="rounded-2xl p-3 bg-lab-panel border border-lab-border flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold tracking-[0.12em] uppercase text-amber-300/90 flex items-center gap-1">
            <RotateCw className="w-3 h-3" />
            Middle Slices
          </span>
          <span className="text-[10px] text-slate-500 font-mono">M · E · S</span>
        </div>

        <div className="flex flex-col gap-1.5">
          {SLICE_MOVES.map(({ base, label, follows }) => (
            <div
              key={base}
              className="flex items-center gap-1.5 p-1 rounded-xl bg-lab-bg/70 border border-amber-500/20"
            >
              <div className="min-w-[98px] pl-1.5 leading-tight">
                <div className="text-[11px] font-semibold text-slate-200">{label}</div>
                <div className="text-[9px] font-mono text-amber-300/75">{follows}</div>
              </div>
              <div className="flex-1 grid grid-cols-3 gap-1">
                <MoveButton label={base} onClick={() => queueLogicalPlayMove(base)} amber />
                <MoveButton label={`${base}'`} onClick={() => queueLogicalPlayMove(`${base}'`)} amber subtle />
                <MoveButton label={`${base}2`} onClick={() => queueLogicalPlayMove(`${base}2`)} amber />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* CASUAL ONLY: Number-Keybind Algorithm Macros (1–9, 0) */}
      {isCasual && (
        <div className="rounded-2xl p-3 bg-lab-panel border border-lab-border flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-semibold tracking-[0.12em] uppercase text-slate-300 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-300" />
              Algs (1–0)
            </span>
            <div className="flex items-center gap-1.5">
              {account && account.keybindLoadouts.length > 0 && (
                <select
                  value={account.activeLoadoutId}
                  onChange={(e) => activateLoadout(e.target.value)}
                  className="max-w-[128px] px-1.5 py-0.5 rounded-md bg-lab-bg border border-cyan-400/35 text-[9px] font-mono text-cyan-200 focus:outline-none"
                  title="Switch active keybind loadout"
                >
                  {account.keybindLoadouts.map((lo) => (
                    <option key={lo.id} value={lo.id}>
                      {lo.name}
                    </option>
                  ))}
                </select>
              )}
              <button
                onClick={() => setMode('settings')}
                className="text-[9px] font-mono text-cyan-300 hover:text-cyan-200 transition whitespace-nowrap"
              >
                Edit →
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {ALG_SLOTS.map((slot) => {
              const alg = ALGORITHM_BY_ID[algKeybinds[slot]];
              if (!alg) return null;
              const isCenter = alg.category === 'Center';
              return (
                <button
                  key={slot}
                  onClick={() => alg.moves.forEach((m) => queueLogicalPlayMove(m))}
                  title={`${alg.name} (${alg.moves.join(' ')}) — press ${slot}`}
                  className={`p-2 rounded-xl border text-left transition flex flex-col gap-0.5 active:scale-95 ${
                    isCenter
                      ? 'bg-amber-500/8 hover:bg-amber-500/18 border-amber-500/30'
                      : 'bg-lab-bg/75 hover:bg-lab-panelLight border-lab-border hover:border-cyan-400/45'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`text-[10px] font-semibold truncate ${
                        isCenter ? 'text-amber-200' : 'text-slate-100'
                      }`}
                    >
                      {alg.name}
                    </span>
                    <kbd className="px-1.5 py-0.5 rounded bg-lab-bg border border-slate-700 font-mono text-[9px] text-cyan-300 shrink-0">
                      {slot}
                    </kbd>
                  </div>
                  <span className="text-[9px] font-mono text-slate-400 truncate">
                    {alg.category} · {alg.moves.length}m
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Move History Tape */}
      <div className="rounded-2xl p-3 bg-lab-panel border border-lab-border flex-1 min-h-[80px] flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold tracking-[0.12em] uppercase text-slate-400">
            Move Log ({manualHistory.length})
          </span>
          {manualHistory.length > 0 && (
            <button
              onClick={() => clearManualHistory()}
              className="flex items-center gap-1 text-[10px] text-slate-400 hover:text-rose-300 transition"
              title="Clear move log (keeps current cube state)"
            >
              <Trash2 className="w-3 h-3" />
              Clear
            </button>
          )}
        </div>

        {manualHistory.length === 0 ? (
          <div className="text-[11px] text-slate-500 flex items-center gap-1.5 py-1.5">
            <Keyboard className="w-3.5 h-3.5 shrink-0" />
            <span>
              <kbd className="px-1 py-0.5 rounded bg-lab-bg border border-slate-700 font-mono text-[9px] text-slate-300">
                U R F D L B M E S
              </kbd>{' '}
              turns ·{' '}
              <kbd className="px-1 py-0.5 rounded bg-lab-bg border border-slate-700 font-mono text-[9px] text-slate-300">
                Arrows
              </kbd>{' '}
              orbit camera.
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto pr-0.5">
            {manualHistory.map((mv, i) => (
              <span
                key={`${mv.notation}-${i}`}
                className={`px-1.5 py-0.5 rounded font-mono text-[10px] border ${
                  mv.base === 'M' || mv.base === 'E' || mv.base === 'S'
                    ? 'bg-amber-500/12 border-amber-500/30 text-amber-200'
                    : 'bg-lab-bg border-lab-border text-slate-200'
                }`}
              >
                {mv.notation}
              </span>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}

function MoveButton({
  label,
  onClick,
  subtle = false,
  accent = false,
  amber = false,
}: {
  label: string;
  onClick: () => void;
  subtle?: boolean;
  accent?: boolean;
  amber?: boolean;
}) {
  const cls = amber
    ? subtle
      ? 'bg-amber-500/8 hover:bg-amber-500/20 text-amber-200/90 border-amber-500/25'
      : 'bg-amber-500/15 hover:bg-amber-500/28 text-amber-100 border-amber-500/40'
    : accent
    ? 'bg-cyan-500/14 hover:bg-cyan-500/25 text-cyan-200 border-cyan-500/35'
    : subtle
    ? 'bg-lab-panel hover:bg-lab-panelLight text-slate-300 border-lab-border'
    : 'bg-lab-panelLight hover:bg-slate-600/60 text-white border-slate-600/70';

  return (
    <button
      onClick={onClick}
      className={`py-1.5 rounded-lg border font-mono text-xs font-semibold active:scale-95 transition ${cls}`}
    >
      {label}
    </button>
  );
}

/** Compact floating quick-turn strip along the bottom of Free Play viewport */
export function QuickPlayBar() {
  const playTier = useCubeStore((s) => s.playTier);
  const queueLogicalPlayMove = useCubeStore((s) => s.queueLogicalPlayMove);
  const undoManualMove = useCubeStore((s) => s.undoManualMove);
  const redoManualMove = useCubeStore((s) => s.redoManualMove);
  const manualHistory = useCubeStore((s) => s.manualHistory);
  const manualRedoStack = useCubeStore((s) => s.manualRedoStack);
  const dragTurnEnabled = useCubeStore((s) => s.dragTurnEnabled);

  const keys: BaseMove[] = ['U', 'R', 'F', 'D', 'L', 'B', 'M', 'E', 'S'];
  const isCasual = playTier === 'casual';

  return (
    <div className="pointer-events-auto glass-panel rounded-2xl px-3 py-2 shadow-2xl flex items-center gap-2 flex-wrap justify-center">
      <span className="hidden md:inline text-[10px] font-mono text-slate-400 pr-1 border-r border-lab-border">
        {dragTurnEnabled ? 'Drag stickers · Arrows orbit' : 'Arrows orbit view'}
      </span>
      <div className="flex items-center gap-1">
        {keys.map((k) => {
          const isSlice = k === 'M' || k === 'E' || k === 'S';
          return (
            <button
              key={k}
              onClick={(e) => queueLogicalPlayMove(e.shiftKey ? `${k}'` : k)}
              title={`${k} CW (Shift+click for ${k}')`}
              className={`w-8 h-8 rounded-lg border font-mono text-xs font-bold active:scale-90 transition ${
                isSlice
                  ? 'bg-amber-500/12 hover:bg-amber-500/25 border-amber-500/35 text-amber-200'
                  : 'bg-lab-bg hover:bg-lab-panelLight border-lab-border hover:border-cyan-400/50 text-slate-100'
              }`}
            >
              {k}
            </button>
          );
        })}
      </div>
      {isCasual && (
        <div className="flex items-center gap-1 pl-1 border-l border-lab-border">
          <button
            onClick={() => undoManualMove()}
            disabled={manualHistory.length === 0}
            className="p-1.5 rounded-lg text-slate-300 hover:bg-white/5 disabled:opacity-30 transition"
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => redoManualMove()}
            disabled={manualRedoStack.length === 0}
            className="p-1.5 rounded-lg text-slate-300 hover:bg-white/5 disabled:opacity-30 transition"
            title="Redo (Ctrl+Y)"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
