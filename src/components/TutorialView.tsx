import { useState } from 'react';
import {
  BookOpen,
  Gamepad2,
  Lightbulb,
  Play,
  RotateCw,
  Sparkles,
} from 'lucide-react';
import { TUTORIAL_TRACKS, TutorialTrackId } from '../data/tutorials';
import { useCubeStore } from '../store/useCubeStore';
import { CubeCanvas } from './CubeCanvas';

export function TutorialView() {
  const [trackId, setTrackId] = useState<TutorialTrackId>('cfop');
  const [stepIdx, setStepIdx] = useState(0);

  const loadTutorialDemo = useCubeStore((s) => s.loadTutorialDemo);
  const queueManualMove = useCubeStore((s) => s.queueManualMove);
  const pendingAnimation = useCubeStore((s) => s.pendingAnimation);
  const manualQueue = useCubeStore((s) => s.manualQueue);

  const track = TUTORIAL_TRACKS.find((t) => t.id === trackId) ?? TUTORIAL_TRACKS[0];
  const step = track.steps[stepIdx] ?? track.steps[0];
  const busy = !!pendingAnimation || manualQueue.length > 0;

  const selectTrack = (id: TutorialTrackId) => {
    setTrackId(id);
    setStepIdx(0);
    const first = TUTORIAL_TRACKS.find((t) => t.id === id)!.steps[0];
    loadTutorialDemo({
      moves: [],
      centerTwist: first.centerTwistDemo,
    });
  };

  const selectStep = (idx: number) => {
    setStepIdx(idx);
    const s = track.steps[idx];
    loadTutorialDemo({
      moves: [],
      centerTwist: s.centerTwistDemo,
    });
  };

  const runAlgDemo = (moves: string[], setupInverse = false, centerTwist?: typeof step.centerTwistDemo) => {
    if (moves.length === 0) return;
    loadTutorialDemo({
      moves,
      setupInverse,
      centerTwist,
    });
  };

  return (
    <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden lab-grid-bg">
      {/* Left: Interactive 3D Preview Cube */}
      <div className="flex-1 relative min-h-[280px] flex flex-col">
        <div className="absolute top-4 left-4 z-10 pointer-events-none flex flex-col gap-2 max-w-md">
          <div className="glass-panel rounded-xl px-3.5 py-2 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-cyan-300 shrink-0" />
            <div className="min-w-0">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                {track.title} · Step {stepIdx + 1}/{track.steps.length}
              </div>
              <div className="text-xs text-slate-200 truncate">{step.title}</div>
            </div>
          </div>
        </div>

        <div className="flex-1 min-h-0">
          <CubeCanvas interactive />
        </div>

        {/* Bottom quick actions on the 3D preview */}
        <div className="absolute bottom-4 inset-x-4 flex justify-center pointer-events-none z-10">
          <div className="pointer-events-auto glass-panel rounded-2xl px-3.5 py-2 flex items-center gap-2 shadow-2xl">
            {step.demoMoves.length > 0 && (
              <button
                onClick={() => runAlgDemo(step.demoMoves, step.setupInverse, step.centerTwistDemo)}
                disabled={busy}
                className="px-3.5 py-1.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 disabled:opacity-40 text-slate-950 font-semibold text-xs flex items-center gap-1.5 transition shadow-[0_0_14px_rgba(34,211,238,0.35)]"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Animate Demo
              </button>
            )}

            <button
              onClick={() =>
                loadTutorialDemo({
                  moves: step.setupInverse ? step.demoMoves : [],
                  setupInverse: step.setupInverse,
                  centerTwist: step.centerTwistDemo,
                  goPlay: true,
                })
              }
              className="px-3.5 py-1.5 rounded-xl bg-lab-panel hover:bg-lab-panelLight border border-lab-border text-slate-100 font-medium text-xs flex items-center gap-1.5 transition"
            >
              <Gamepad2 className="w-3.5 h-3.5 text-cyan-300" />
              Practice in Free Play
            </button>
          </div>
        </div>
      </div>

      {/* Right: Track selector, Steps, Explanation & Algorithms */}
      <aside className="w-full lg:w-[440px] xl:w-[480px] shrink-0 border-l border-lab-border bg-[#0f1623]/95 p-4 flex flex-col gap-3.5 overflow-y-auto z-20">
        {/* Track tabs */}
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-lab-bg border border-lab-border">
          {TUTORIAL_TRACKS.map((t) => {
            const active = t.id === trackId;
            return (
              <button
                key={t.id}
                onClick={() => selectTrack(t.id)}
                className={`py-2 px-2 rounded-xl text-center transition flex flex-col items-center gap-0.5 ${
                  active
                    ? t.id === 'centers'
                      ? 'bg-amber-500/20 text-amber-200 border border-amber-400/50'
                      : 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/50'
                    : 'text-slate-400 border border-transparent hover:text-slate-200'
                }`}
              >
                <span className="text-[11px] font-semibold leading-tight">
                  {t.id === 'cfop' ? 'CFOP' : t.id === 'lbl' ? 'Beginner' : 'Centers'}
                </span>
                <span className="text-[9px] opacity-75">{t.badge}</span>
              </button>
            );
          })}
        </div>

        {/* Step pills */}
        <div className="grid grid-cols-4 gap-1.5">
          {track.steps.map((s, i) => {
            const active = i === stepIdx;
            return (
              <button
                key={s.id}
                onClick={() => selectStep(i)}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-medium border transition truncate ${
                  active
                    ? trackId === 'centers'
                      ? 'bg-amber-400 text-slate-950 border-amber-300 font-semibold'
                      : 'bg-cyan-400 text-slate-950 border-cyan-300 font-semibold'
                    : 'bg-lab-panel text-slate-400 border-lab-border hover:text-slate-200'
                }`}
                title={s.title}
              >
                Step {i + 1}
              </button>
            );
          })}
        </div>

        {/* Active lesson card */}
        <div className="rounded-2xl p-4 bg-lab-panel border border-lab-border flex flex-col gap-2.5">
          <div>
            <h2 className="text-base font-semibold text-slate-100">{step.title}</h2>
            <p className="text-xs text-cyan-300/90 mt-0.5">{step.subtitle}</p>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">{step.summary}</p>

          <div
            className={`mt-1 p-3 rounded-xl border text-[11px] leading-relaxed flex items-start gap-2 ${
              trackId === 'centers'
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                : 'bg-cyan-500/10 border-cyan-500/30 text-cyan-100'
            }`}
          >
            {trackId === 'centers' ? (
              <RotateCw className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
            ) : (
              <Lightbulb className="w-4 h-4 shrink-0 mt-0.5 text-cyan-300" />
            )}
            <span>{step.chemicubeTip}</span>
          </div>
        </div>

        {/* Algorithms list */}
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between px-0.5">
            <span className="text-[10px] font-semibold tracking-[0.14em] uppercase text-slate-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
              Key Algorithms &amp; Rules
            </span>
          </div>

          {step.algorithms.map((alg) => (
            <div
              key={alg.name}
              className="rounded-2xl p-3.5 bg-lab-panel border border-lab-border flex flex-col gap-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-xs font-semibold text-slate-100">{alg.name}</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">{alg.description}</p>
                </div>
                {alg.moves.length > 0 && (
                  <button
                    onClick={() => runAlgDemo(alg.moves, trackId !== 'centers', step.centerTwistDemo)}
                    disabled={busy}
                    className={`shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-semibold flex items-center gap-1 border transition disabled:opacity-40 ${
                      trackId === 'centers'
                        ? 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-400/40 text-amber-200'
                        : 'bg-cyan-500/15 hover:bg-cyan-500/25 border-cyan-400/40 text-cyan-200'
                    }`}
                  >
                    <Play className="w-3 h-3 fill-current" />
                    Run
                  </button>
                )}
              </div>

              {alg.moves.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {alg.moves.map((mv, idx) => {
                    const isSlice = mv.startsWith('M') || mv.startsWith('E') || mv.startsWith('S');
                    return (
                      <button
                        key={`${mv}-${idx}`}
                        onClick={() => queueManualMove(mv)}
                        disabled={busy}
                        title="Click to apply this single move to the preview cube"
                        className={`min-w-[28px] px-1.5 py-0.5 rounded-md font-mono text-[11px] font-semibold border transition hover:scale-105 disabled:opacity-50 ${
                          isSlice
                            ? 'bg-amber-500/12 border-amber-500/35 text-amber-200'
                            : 'bg-lab-bg border-lab-border text-slate-200 hover:border-cyan-400/50'
                        }`}
                      >
                        {mv}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}
