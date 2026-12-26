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
import { QUICK_ALG_BY_KEY } from './data/algorithms';
import { findFaceKeyForElementFace } from './engine/orientation';
import type { BaseMove, MoveToken } from './engine/types';
import { useCubeStore } from './store/useCubeStore';

const MANUAL_KEY_MAP = new Set<string>(['U', 'R', 'F', 'D', 'L', 'B', 'M', 'E', 'S']);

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

  useEffect(() => {
    initWorker();
  }, [initWorker]);

  const handleDirectMove = useCallback(
    (move: MoveToken) => {
      // Direct 3D drag is already computed in physical world space!
      queueManualMove(move);
    },
    [queueManualMove]
  );

  const playBaseFaceKey = playBaseFace
    ? findFaceKeyForElementFace(displayState, playBaseFace)
    : null;

  // Keyboard shortcuts for Solve playback vs Free Play virtual cube
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (mode === 'solve') {
        if (e.code === 'Space') {
          e.preventDefault();
          setPlaying(!isPlaying);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          stepForward();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          stepBack();
        }
        return;
      }

      if (mode === 'play') {
        const keyUpper = e.key.toUpperCase();
        // Casual-only helper hotkeys: Undo/Redo, Hint (H), and Number Algorithms (1-9, 0)
        if (playTier === 'casual') {
          if ((e.ctrlKey || e.metaKey) && keyUpper === 'Z') {
            e.preventDefault();
            if (e.shiftKey) redoManualMove();
            else undoManualMove();
            return;
          }
          if ((e.ctrlKey || e.metaKey) && keyUpper === 'Y') {
            e.preventDefault();
            redoManualMove();
            return;
          }
          if (e.key === 'Backspace') {
            e.preventDefault();
            undoManualMove();
            return;
          }
          if (!e.ctrlKey && !e.metaKey && !e.altKey && keyUpper === 'H') {
            e.preventDefault();
            requestHint();
            return;
          }
          if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key in QUICK_ALG_BY_KEY) {
            e.preventDefault();
            const alg = QUICK_ALG_BY_KEY[e.key];
            alg.moves.forEach((m) => queueLogicalPlayMove(m));
            return;
          }
        }
        if (!e.ctrlKey && !e.metaKey && !e.altKey && MANUAL_KEY_MAP.has(keyUpper)) {
          e.preventDefault();
          const base = keyUpper as BaseMove;
          queueLogicalPlayMove(e.shiftKey ? `${base}'` : base);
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
                    ? 'Drag any sticker to turn · Drag background to orbit'
                    : 'Use keypad or keyboard (U/R/F/D/L/B/M/E/S)'}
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
      </div>
    </div>
  );
}
