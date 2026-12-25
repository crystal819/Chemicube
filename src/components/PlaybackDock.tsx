import { useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import { useCubeStore } from '../store/useCubeStore';

const SPEEDS = [0.5, 1.0, 1.5, 2.0];

export function PlaybackDock() {
  const solution = useCubeStore((s) => s.solution);
  const stepIndex = useCubeStore((s) => s.stepIndex);
  const isPlaying = useCubeStore((s) => s.isPlaying);
  const playbackSpeed = useCubeStore((s) => s.playbackSpeed);
  const pendingAnimation = useCubeStore((s) => s.pendingAnimation);
  const stepForward = useCubeStore((s) => s.stepForward);
  const stepBack = useCubeStore((s) => s.stepBack);
  const jumpToStep = useCubeStore((s) => s.jumpToStep);
  const setPlaying = useCubeStore((s) => s.setPlaying);
  const setPlaybackSpeed = useCubeStore((s) => s.setPlaybackSpeed);

  const total = solution?.moves.length ?? 0;
  const s1Len = solution?.stage1Moves.length ?? 0;
  const s1Pct = total > 0 ? (s1Len / total) * 100 : 100;
  const progPct = total > 0 ? (stepIndex / total) * 100 : 0;

  // Drive automatic chained playback while `isPlaying` is true
  useEffect(() => {
    if (!isPlaying || pendingAnimation || !solution) return;
    if (stepIndex >= solution.moves.length) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      stepForward();
    }, Math.max(80, 220 / playbackSpeed));
    return () => window.clearTimeout(timer);
  }, [isPlaying, pendingAnimation, stepIndex, solution, playbackSpeed, stepForward, setPlaying]);

  return (
    <div className="pointer-events-auto glass-panel rounded-2xl px-4 py-2.5 shadow-2xl flex items-center gap-3 max-w-[760px] w-full">
      {/* Transport buttons */}
      <div className="flex items-center gap-1">
        <button
          onClick={() => jumpToStep(0)}
          disabled={total === 0}
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-white/5 disabled:opacity-35 transition"
          title="Jump to start"
        >
          <SkipBack className="w-4 h-4" />
        </button>
        <button
          onClick={() => stepBack()}
          disabled={stepIndex <= 0 || !!pendingAnimation}
          className="p-1.5 rounded-lg text-slate-300 hover:text-slate-100 hover:bg-white/5 disabled:opacity-35 transition"
          title="Previous step"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          onClick={() => setPlaying(!isPlaying)}
          disabled={total === 0}
          className="w-9 h-9 mx-1 rounded-full bg-cyan-400 hover:bg-cyan-300 disabled:bg-slate-700 text-slate-950 flex items-center justify-center shadow-[0_0_16px_rgba(34,211,238,0.45)] transition"
          title={isPlaying ? 'Pause' : 'Play'}
        >
          {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
        </button>
        <button
          onClick={() => stepForward()}
          disabled={stepIndex >= total || !!pendingAnimation}
          className="p-1.5 rounded-lg text-slate-300 hover:text-slate-100 hover:bg-white/5 disabled:opacity-35 transition"
          title="Next step"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
        <button
          onClick={() => jumpToStep(total)}
          disabled={total === 0}
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-white/5 disabled:opacity-35 transition"
          title="Jump to solved"
        >
          <SkipForward className="w-4 h-4" />
        </button>
      </div>

      {/* Dual-colored Stage 1 / Stage 2 scrubber */}
      <div className="flex-1 flex flex-col gap-1 min-w-[140px]">
        <div className="relative h-2 rounded-full bg-slate-800 overflow-hidden">
          <div
            className="absolute inset-y-0 left-0 bg-cyan-500/30"
            style={{ width: `${s1Pct}%` }}
          />
          <div
            className="absolute inset-y-0 right-0 bg-amber-500/30"
            style={{ width: `${100 - s1Pct}%` }}
          />
          <div
            className={`absolute inset-y-0 left-0 ${
              stepIndex > s1Len ? 'bg-amber-400' : 'bg-cyan-400'
            }`}
            style={{ width: `${progPct}%` }}
          />
          <input
            type="range"
            min={0}
            max={total}
            value={stepIndex}
            disabled={total === 0}
            onChange={(e) => jumpToStep(Number(e.target.value))}
            className="lab-scrubber absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
        </div>
        <div className="flex justify-between text-[10px] font-mono text-slate-400">
          <span className="text-cyan-300/80">S1: {s1Len}</span>
          {solution && solution.stage2Moves.length > 0 && (
            <span className="text-amber-300/90">S2: {solution.stage2Moves.length}</span>
          )}
        </div>
      </div>

      {/* Speed & counter */}
      <div className="flex items-center gap-2.5 shrink-0">
        <button
          onClick={() => {
            const idx = SPEEDS.indexOf(playbackSpeed);
            setPlaybackSpeed(SPEEDS[(idx + 1) % SPEEDS.length]);
          }}
          className="px-2 py-1 rounded-lg bg-lab-bg border border-lab-border font-mono text-[11px] text-slate-200 hover:border-cyan-400/50 transition"
          title="Cycle playback speed"
        >
          {playbackSpeed.toFixed(1)}×
        </button>

        <div className="text-[11px] font-mono text-slate-300 whitespace-nowrap">
          Step <span className="text-slate-100 font-semibold">{stepIndex}</span> / {total}
        </div>

        <button
          onClick={() => jumpToStep(0)}
          disabled={stepIndex === 0}
          className="hidden sm:flex p-1.5 rounded-lg text-slate-400 hover:text-slate-100 disabled:opacity-30 transition"
          title="Reset playback"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
