import { useCallback, useEffect } from 'react';
import { TopBar } from './components/TopBar';
import { LeftRail } from './components/LeftRail';
import { CubeCanvas } from './components/CubeCanvas';
import { RightSolverPanel } from './components/RightSolverPanel';
import { PlaybackDock } from './components/PlaybackDock';
import { QuickPlayBar, VirtualMovePadPanel } from './components/VirtualMovePad';
import { MiniNetOverlay } from './components/MiniNetOverlay';
import { InputEditor } from './components/InputEditor';
import { CalibrationView } from './components/CalibrationView';
import { ModelsThemesView } from './components/ModelsThemesView';
import { TutorialView } from './components/TutorialView';
import { SettingsView } from './components/SettingsView';
import { ALGORITHM_BY_ID, ALG_SLOTS, AlgSlotKey } from './data/algorithms';
import { findFaceKeyForElementFace } from './engine/orientation';
import type { BaseMove, MoveToken } from './engine/types';
import { useCubeStore } from './store/useCubeStore';

const MOVE_BASES: BaseMove[] = ['U', 'R', 'F', 'D', 'L', 'B', 'M', 'E', 'S'];

export default function App() {
  const mode = useCubeStore((s) => s.mode);
  const initWorker = useCubeStore((s) => s.initWorker);
  const show2DMiniNet = useCubeStore((s) => s.show2DMiniNet);
  const solution = useCubeStore((s) => s.solution);
  const stepIndex = useCubeStore((s) => s.stepIndex);
  const stepForward = useCubeStore((s) => s.stepForward);
  const stepBack = useCubeStore((s) => s.stepBack);
  const isPlaying = useCubeStore((s) => s.isPlaying);
  const setPlaying = useCubeStore((s) => s.setPlaying);
  const queueManualMove = useCubeStore((s) => s.queueManualMove);
  const queueLogicalPlayMove = useCubeStore((s) => s.queueLogicalPlayMove);
  const undoManualMove = useCubeStore((s) => s.undoManualMove);
  const redoManualMove = useCubeStore((s) => s.redoManualMove);
  const dragTurnEnabled = useCubeStore((s) => s.dragTurnEnabled);
  const playTier = useCubeStore((s) => s.playTier);
  const requestHint = useCubeStore((s) => s.requestHint);
  const playBaseFace = useCubeStore((s) => s.playBaseFace);
  const displayState = useCubeStore((s) => s.displayState);
  const setOrientationFrame = useCubeStore((s) => s.setOrientationFrame);
  const cameraRecenterNonce = useCubeStore((s) => s.cameraRecenterNonce);
  const algKeybinds = useCubeStore((s) => s.algKeybinds);
  const actionKeybinds = useCubeStore((s) => s.actionKeybinds);

  useEffect(() => {
    initWorker();
  }, [initWorker]);

  const handleDirectMove = useCallback(
    (move: MoveToken) => {
      queueManualMove(move);
    },
    [queueManualMove]
  );

  const playBaseFaceKey = playBaseFace
    ? findFaceKeyForElementFace(displayState, playBaseFace)
    : null;

  // Dynamic keyboard shortcuts driven by user-remappable Settings -> Keybinds
  // (Arrow keys are reserved globally for smooth 3D camera orbiting everywhere!)
  useEffect(() => {
    if (mode === 'settings') return;

    const onKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }

      const normKey =
        e.key === ' '
          ? ' '
          : e.key === 'Backspace'
          ? 'BACKSPACE'
          : e.key.length === 1
          ? e.key.toUpperCase()
          : e.key;

      if (mode === 'solve') {
        if (normKey === actionKeybinds.playPause) {
          e.preventDefault();
          setPlaying(!isPlaying);
        } else if (normKey === actionKeybinds.stepNext) {
          e.preventDefault();
          stepForward();
        } else if (normKey === actionKeybinds.stepPrev) {
          e.preventDefault();
          stepBack();
        }
        return;
      }

      if (mode === 'play') {
        if (playTier === 'casual') {
          if ((e.ctrlKey || e.metaKey) && normKey === 'Z') {
            e.preventDefault();
            if (e.shiftKey) redoManualMove();
            else undoManualMove();
            return;
          }
          if ((e.ctrlKey || e.metaKey) && normKey === actionKeybinds.redo) {
            e.preventDefault();
            redoManualMove();
            return;
          }
          if (!e.ctrlKey && !e.metaKey && !e.altKey && normKey === actionKeybinds.undo) {
            e.preventDefault();
            undoManualMove();
            return;
          }
          if (!e.ctrlKey && !e.metaKey && !e.altKey && normKey === actionKeybinds.hint) {
            e.preventDefault();
            requestHint();
            return;
          }
          if (
            !e.ctrlKey &&
            !e.metaKey &&
            !e.altKey &&
            (ALG_SLOTS as readonly string[]).includes(e.key)
          ) {
            const algId = algKeybinds[e.key as AlgSlotKey];
            const alg = ALGORITHM_BY_ID[algId];
            if (alg) {
              e.preventDefault();
              alg.moves.forEach((m) => queueLogicalPlayMove(m));
            }
            return;
          }
        }

        if (!e.ctrlKey && !e.metaKey && !e.altKey) {
          const matchedBase = MOVE_BASES.find((b) => actionKeybinds[b] === normKey);
          if (matchedBase) {
            e.preventDefault();
            queueLogicalPlayMove(e.shiftKey ? `${matchedBase}'` : matchedBase);
          }
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    mode,
    playTier,
    isPlaying,
    setPlaying,
    stepForward,
    stepBack,
    queueLogicalPlayMove,
    undoManualMove,
    redoManualMove,
    requestHint,
    algKeybinds,
    actionKeybinds,
  ]);

  const activeStage = solution?.moves[stepIndex]?.stage ?? null;
  const stage2Active = activeStage === 2;

  return (
    <div className="h-screen w-screen flex flex-col bg-lab-bg text-slate-100 overflow-hidden">
      <TopBar />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <LeftRail />

        {mode === 'solve' && (
          <>
            <main className="flex-1 relative lab-grid-bg min-w-0 overflow-hidden">
              {solution && solution.moves.length > 0 && (
                <div className="absolute top-4 left-4 z-10 pointer-events-none">
                  <div
                    className={`px-3 py-1 rounded-full border text-[11px] font-medium backdrop-blur-md flex items-center gap-2 ${
                      stage2Active
                        ? 'bg-amber-500/15 border-amber-400/50 text-amber-200'
                        : 'bg-lab-panel/80 border-lab-border text-slate-200'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        stage2Active ? 'bg-amber-400 animate-pulse' : 'bg-cyan-400'
                      }`}
                    />
                    {stage2Active
                      ? 'Stage 2 of 2 · Center Twist Fix'
                      : solution.stage2Moves.length > 0
                      ? 'Stage 1 of 2 · Corners & Edges'
                      : 'Unified Solve · 0 Twisted Centers'}
                  </div>
                </div>
              )}

              {show2DMiniNet && (
                <div className="absolute top-4 right-4 z-10">
                  <MiniNetOverlay />
                </div>
              )}

              <div className="w-full h-full">
                <CubeCanvas interactive />
              </div>

              <div className="absolute bottom-4 inset-x-4 flex justify-center pointer-events-none z-10">
                <PlaybackDock />
              </div>
            </main>

            <RightSolverPanel />
          </>
        )}

        {mode === 'play' && (
          <>
            <main className="flex-1 relative lab-grid-bg min-w-0 overflow-hidden">
              <div className="absolute top-4 left-4 z-10 pointer-events-none">
                <div className="px-3 py-1 rounded-full border border-cyan-400/40 bg-cyan-500/12 text-[11px] font-medium text-cyan-200 backdrop-blur-md flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-cyan-400" />
                  Free Play ·{' '}
                  {playBaseFace
                    ? `Base: ${playBaseFace} (D) · Camera-relative F/L/R/B`
                    : dragTurnEnabled
                    ? 'Drag any sticker to turn · Arrows orbit view'
                    : 'Use keypad or keyboard · Arrows orbit view'}
                </div>
              </div>

              {show2DMiniNet && (
                <div className="absolute top-4 right-4 z-10">
                  <MiniNetOverlay />
                </div>
              )}

              <div className="w-full h-full">
                <CubeCanvas
                  interactive
                  allowDirectDrag={dragTurnEnabled}
                  onDirectMove={handleDirectMove}
                  orientationBaseFace={playBaseFaceKey}
                  onOrientationFrameChange={setOrientationFrame}
                  cameraRecenterNonce={cameraRecenterNonce}
                />
              </div>

              <div className="absolute bottom-4 inset-x-4 flex justify-center pointer-events-none z-10">
                <QuickPlayBar />
              </div>
            </main>

            <VirtualMovePadPanel />
          </>
        )}

        {mode === 'tutorial' && <TutorialView />}
        {mode === 'input' && <InputEditor />}
        {mode === 'calibrate' && <CalibrationView />}
        {mode === 'models' && <ModelsThemesView />}
        {mode === 'settings' && <SettingsView />}
      </div>
    </div>
  );
}
