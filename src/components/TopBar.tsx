import { Box, Gamepad2, RotateCcw, Shuffle, Sparkles, Upload, User } from 'lucide-react';
import { EDITION_BY_ID } from '../data/profiles';
import { useCubeStore } from '../store/useCubeStore';

export function TopBar() {
  const mode = useCubeStore((s) => s.mode);
  const setMode = useCubeStore((s) => s.setMode);
  const editionId = useCubeStore((s) => s.editionId);
  const netProfile = useCubeStore((s) => s.netProfile);
  const solverMode = useCubeStore((s) => s.solverMode);
  const setSolverMode = useCubeStore((s) => s.setSolverMode);
  const scrambleCube = useCubeStore((s) => s.scrambleCube);
  const demoCenterTwistCase = useCubeStore((s) => s.demoCenterTwistCase);
  const resetToSolved = useCubeStore((s) => s.resetToSolved);
  const startPlayFromCurrent = useCubeStore((s) => s.startPlayFromCurrent);
  const workerReady = useCubeStore((s) => s.workerReady);
  const account = useCubeStore((s) => s.account);

  const edition = EDITION_BY_ID[editionId];

  return (
    <header className="h-14 shrink-0 px-4 flex items-center justify-between border-b border-lab-border bg-[#0d131e]/95 backdrop-blur-md z-30">
      {/* Left: brand + active edition pill */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={() => setMode('solve')}
          className="flex items-center gap-2.5 group focus:outline-none"
        >
          <div className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center shadow-[0_0_16px_rgba(34,211,238,0.2)] group-hover:border-cyan-300 transition">
            <Box className="w-4 h-4 text-cyan-300" />
          </div>
          <span className="font-semibold tracking-[0.08em] text-sm text-slate-100 whitespace-nowrap">
            CHEMICUBE SOLVER
          </span>
        </button>

        <div className="hidden lg:flex items-center gap-2 px-2.5 py-1 rounded-full bg-lab-panel border border-lab-border text-[11px] text-slate-300 whitespace-nowrap">
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              workerReady ? 'bg-emerald-400 shadow-[0_0_6px_#10b981]' : 'bg-amber-400 animate-pulse'
            }`}
          />
          <span className="font-medium text-slate-200">{edition.name}</span>
          <span className="text-slate-500">·</span>
          <span className="text-slate-400">{netProfile.shortName}</span>
        </div>
      </div>

      {/* Right: quick actions + Beginner / Optimal switcher */}
      <div className="flex items-center gap-2">
        {mode === 'solve' && (
          <>
            <button
              onClick={() => startPlayFromCurrent()}
              title="Take control of this cube state and make manual moves freely"
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-cyan-500/12 hover:bg-cyan-500/22 border border-cyan-400/35 text-cyan-200 text-xs font-medium transition"
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              Free Play
            </button>

            <button
              onClick={() => demoCenterTwistCase()}
              title="Load solved outer cube with twisted centers to inspect Stage 2"
              className="hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/35 text-amber-300 text-xs font-medium transition"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Center Twist Demo
            </button>

            <button
              onClick={() => scrambleCube(18)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-lab-panel hover:bg-lab-panelLight border border-lab-border text-slate-200 text-xs font-medium transition"
            >
              <Shuffle className="w-3.5 h-3.5 text-cyan-300" />
              <span className="hidden sm:inline">Scramble</span>
            </button>

            <button
              onClick={() => resetToSolved()}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-lab-panel hover:bg-lab-panelLight border border-lab-border text-slate-300 text-xs font-medium transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Solved</span>
            </button>
          </>
        )}

        {mode === 'play' && (
          <>
            <button
              onClick={() => scrambleCube(20)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-lab-panel hover:bg-lab-panelLight border border-lab-border text-slate-200 text-xs font-medium transition"
            >
              <Shuffle className="w-3.5 h-3.5 text-cyan-300" />
              <span>Scramble</span>
            </button>

            <button
              onClick={() => resetToSolved()}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-lab-panel hover:bg-lab-panelLight border border-lab-border text-slate-300 text-xs font-medium transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </>
        )}

        <div className="flex items-center p-0.5 rounded-lg bg-lab-bg border border-lab-border">
          <button
            onClick={() => setSolverMode('beginner')}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
              solverMode === 'beginner'
                ? 'bg-lab-panelLight text-slate-100 border border-slate-600/60'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Beginner
          </button>
          <button
            onClick={() => setSolverMode('optimal')}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
              solverMode === 'optimal'
                ? 'bg-cyan-400 text-slate-950 font-semibold shadow-[0_0_12px_rgba(34,211,238,0.4)]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Optimal
          </button>
        </div>

        <button
          onClick={() => setMode('models')}
          className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-lab-panel hover:bg-lab-panelLight border border-lab-border text-slate-200 text-xs font-medium transition"
        >
          <Upload className="w-3.5 h-3.5 text-cyan-300" />
          Import .glb
        </button>

        <button
          onClick={() => setMode('settings')}
          title={account ? `Signed in as ${account.displayName} (@${account.username})` : 'Guest mode — click to sign in or edit settings'}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition ${
            account
              ? 'bg-cyan-500/12 hover:bg-cyan-500/22 border-cyan-400/40 text-cyan-200'
              : 'bg-lab-panel hover:bg-lab-panelLight border-lab-border text-slate-300'
          }`}
        >
          <User className="w-3.5 h-3.5" />
          <span className="hidden sm:inline max-w-[96px] truncate">
            {account ? account.displayName : 'Guest'}
          </span>
        </button>
      </div>
    </header>
  );
}
