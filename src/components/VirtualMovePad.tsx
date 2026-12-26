import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Hand,
  Keyboard,
  LocateFixed,
  Redo2,
  RotateCw,
  Sparkles,
  Timer,
  Trash2,
  Undo2,
  Wand2,
} from 'lucide-react';
import {
  CENTER_ELEMENT_BY_FACE,
  ELEMENT_BY_ID,
  FACE_ACCENT_COLOR,
  FACE_LABEL,
  FACE_ORDER,
} from '../data/elements';
import { EDITION_BY_ID } from '../data/profiles';
import { getCenterOffsets, isSupercubeSolved } from '../engine/cubeEngine';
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

  const edition = EDITION_BY_ID[editionId];
  const [nowMs, setNowMs] = useState(() => Date.now());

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
    <aside className="w-[335px] xl:w-[368px] shrink-0 border-l border-lab-border bg-[#0f1623]/94 flex flex-col gap-3 p-3.5 overflow-y-auto z-20">
      {/* Status & Timer Card */}
      <div
        className={`rounded-2xl p-3.5 border transition ${
          manualSolvedBanner || (completelySolved && manualMoveCount > 0)
            ? 'bg-emerald-500/12 border-emerald-400/50'
            : 'bg-lab-panel border-lab-border'
        }`}
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-semibold tracking-[0.12em] uppercase text-slate-400 flex items-center gap-1.5">
            <Timer className="w-3.5 h-3.5 text-cyan-300" />
            Virtual Cube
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
              ) : (
                <span className="text-amber-300 ml-2">
                  ● {misalignedCount} center{misalignedCount === 1 ? '' : 's'} off
                </span>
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

        <button
          onClick={() => solveFromPlay()}
          disabled={busy || completelySolved}
          className="mt-3 w-full py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition disabled:opacity-40 disabled:cursor-not-allowed bg-cyan-400 hover:bg-cyan-300 text-slate-950 shadow-[0_0_16px_rgba(34,211,238,0.3)]"
        >
          <Wand2 className="w-3.5 h-3.5" />
          Solve Current State
        </button>
      </div>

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
              <span className="font-mono text-cyan-300">F / L / R / B</span> follow whichever side faces your screen!
            </>
          ) : (
            'Fixed world axes (default). Pick a base face above for camera-relative CFOP solving.'
          )}
        </p>
      </div>

      {/* Controls: Drag toggle + Undo / Redo */}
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
      </div>

      {/* Face Move Pad (dynamically reflects selected base + camera!) */}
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
                    <div
                      className={`text-[9px] font-mono ${
                        off === 0 ? 'text-emerald-400/80' : 'text-amber-300'
                      }`}
                    >
                      {off * 90}°
                    </div>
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
          <span className="text-[10px] text-slate-500 font-mono">Center Fix</span>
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

        {/* One-click famous Chemicube center commutators (camera-relative!) */}
        <div className="pt-1.5 border-t border-lab-border/70 flex flex-wrap gap-1.5">
          <button
            onClick={() => {
              ['M', 'E', "M'", 'U', 'M', "E'", "M'", "U'"].forEach((m) =>
                queueLogicalPlayMove(m)
              );
            }}
            className="flex-1 py-1.5 px-2 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-[10px] font-mono text-amber-200 flex items-center justify-center gap-1 transition"
            title="Run pure 8-move adjacent commutator: L CW, U CCW (in current view frame)"
          >
            <Sparkles className="w-3 h-3" />
            L CW · U CCW
          </button>
          <button
            onClick={() => {
              ['R', 'L', 'U2', "R'", "L'", 'U', 'R', 'L', 'U2', "R'", "L'", 'U'].forEach((m) =>
                queueLogicalPlayMove(m)
              );
            }}
            className="flex-1 py-1.5 px-2 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-[10px] font-mono text-amber-200 flex items-center justify-center gap-1 transition"
            title="Run pure 12-move single center 180° twist on U (in current view frame)"
          >
            <RotateCw className="w-3 h-3" />
            U 180°
          </button>
        </div>
      </div>

      {/* Move History Tape */}
      <div className="rounded-2xl p-3 bg-lab-panel border border-lab-border flex-1 min-h-[84px] flex flex-col gap-2">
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
          <div className="text-[11px] text-slate-500 flex items-center gap-1.5 py-2">
            <Keyboard className="w-3.5 h-3.5 shrink-0" />
            <span>
              Press{' '}
              <kbd className="px-1 py-0.5 rounded bg-lab-bg border border-slate-700 font-mono text-[10px] text-slate-300">
                U R F D L B M E S
              </kbd>{' '}
              (+{' '}
              <kbd className="px-1 py-0.5 rounded bg-lab-bg border border-slate-700 font-mono text-[10px] text-slate-300">
                Shift
              </kbd>{' '}
              for CCW).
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
  const queueLogicalPlayMove = useCubeStore((s) => s.queueLogicalPlayMove);
  const undoManualMove = useCubeStore((s) => s.undoManualMove);
  const redoManualMove = useCubeStore((s) => s.redoManualMove);
  const manualHistory = useCubeStore((s) => s.manualHistory);
  const manualRedoStack = useCubeStore((s) => s.manualRedoStack);
  const dragTurnEnabled = useCubeStore((s) => s.dragTurnEnabled);

  const keys: BaseMove[] = ['U', 'R', 'F', 'D', 'L', 'B', 'M', 'E', 'S'];

  return (
    <div className="pointer-events-auto glass-panel rounded-2xl px-3 py-2 shadow-2xl flex items-center gap-2 flex-wrap justify-center">
      <span className="hidden md:inline text-[10px] font-mono text-slate-400 pr-1 border-r border-lab-border">
        {dragTurnEnabled ? 'Drag stickers or click:' : 'Click or press key:'}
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
    </div>
  );
}
