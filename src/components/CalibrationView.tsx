import { useState } from 'react';
import { ArrowLeftRight, CheckCircle2, Info, RotateCcw, RotateCw } from 'lucide-react';
import { CENTER_ELEMENT_BY_FACE, FACE_ACCENT_COLOR } from '../data/elements';
import { EDITION_BY_ID, FACE_NET_PROFILES } from '../data/profiles';
import { FACE_KEYS, FaceKey, QuarterTurn } from '../engine/types';
import { useCubeStore } from '../store/useCubeStore';
import { CubeCanvas } from './CubeCanvas';

const FACE_NAMES: Record<FaceKey, string> = {
  U: 'Top (U)',
  F: 'Front (F)',
  R: 'Right (R)',
  L: 'Left (L)',
  D: 'Bottom (D)',
  B: 'Back (B)',
};

export function CalibrationView() {
  const netProfile = useCubeStore((s) => s.netProfile);
  const editionId = useCubeStore((s) => s.editionId);
  const setNetProfileId = useCubeStore((s) => s.setNetProfileId);
  const updateFaceAssignment = useCubeStore((s) => s.updateFaceAssignment);
  const swapFaceAssignments = useCubeStore((s) => s.swapFaceAssignments);
  const resetCustomNet = useCubeStore((s) => s.resetCustomNet);

  const [swapPick, setSwapPick] = useState<FaceKey | null>(null);
  const edition = EDITION_BY_ID[editionId];

  const handleSwapClick = (face: FaceKey) => {
    if (!swapPick) {
      setSwapPick(face);
    } else if (swapPick === face) {
      setSwapPick(null);
    } else {
      swapFaceAssignments(swapPick, face);
      setSwapPick(null);
    }
  };

  return (
    <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden lab-grid-bg">
      {/* Live 3D Calibration Preview */}
      <div className="flex-1 relative min-h-[300px]">
        <div className="absolute top-4 left-4 z-10 glass-panel rounded-xl px-3.5 py-2 max-w-sm">
          <p className="text-[11px] font-semibold text-cyan-300 uppercase tracking-wider">
            Face-Net Calibration Wizard
          </p>
          <p className="text-xs text-slate-300 mt-0.5">
            Match the solved face positions and 90° text headings to your physical Chemicube batch.
          </p>
        </div>
        <CubeCanvas interactive />
      </div>

      {/* Calibration Controls */}
      <aside className="w-full lg:w-[440px] shrink-0 border-l border-lab-border bg-[#0f1623]/95 p-4 flex flex-col gap-4 overflow-y-auto">
        <div className="rounded-2xl p-4 bg-lab-panel border border-lab-border flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold tracking-[0.12em] uppercase text-slate-400">
              Base Net Profile
            </span>
            <button
              onClick={resetCustomNet}
              className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-cyan-300 transition"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2">
            {(['tiktok-physical', 'aliexpress-render'] as const).map((id) => {
              const p = FACE_NET_PROFILES[id];
              const active = netProfile.id === id;
              return (
                <button
                  key={id}
                  onClick={() => setNetProfileId(id)}
                  className={`p-3 rounded-xl border text-left transition ${
                    active
                      ? 'bg-cyan-500/12 border-cyan-400/60'
                      : 'bg-lab-bg/70 border-lab-border hover:border-slate-500'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-100">{p.name}</span>
                    {active && <CheckCircle2 className="w-4 h-4 text-cyan-300" />}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">{p.description}</p>
                </button>
              );
            })}
          </div>

          {netProfile.note && (
            <div className="mt-1 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200 flex items-start gap-2">
              <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-400" />
              <span>{netProfile.note}</span>
            </div>
          )}
        </div>

        {/* Per-face rotation & swap controls */}
        <div className="rounded-2xl p-4 bg-lab-panel border border-lab-border flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold tracking-[0.12em] uppercase text-slate-400">
              Face Headings &amp; Placement
            </span>
            {swapPick && (
              <span className="text-[10px] font-mono text-cyan-300 animate-pulse">
                Pick 2nd face to swap with {swapPick}
              </span>
            )}
          </div>

          <div className="flex flex-col gap-2">
            {FACE_KEYS.map((face) => {
              const assign = netProfile.faces[face];
              const centerEl = CENTER_ELEMENT_BY_FACE[assign.elementFaceId];
              const pal = edition.palettes[assign.elementFaceId];
              const isSwapping = swapPick === face;

              return (
                <div
                  key={face}
                  className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 transition ${
                    isSwapping
                      ? 'bg-cyan-500/15 border-cyan-400'
                      : 'bg-lab-bg/70 border-lab-border'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-9 h-9 rounded-lg border flex items-center justify-center font-bold text-sm shrink-0"
                      style={{
                        backgroundColor: pal.bgInner,
                        borderColor: FACE_ACCENT_COLOR[assign.elementFaceId],
                        color: '#fff',
                      }}
                    >
                      <span
                        className="transition-transform duration-200"
                        style={{ transform: `rotate(${assign.solvedRotation * 90}deg)` }}
                      >
                        {centerEl.symbol}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-100">
                        {FACE_NAMES[face]} · <span className="text-slate-300">{assign.elementFaceId}</span>
                      </div>
                      <div className="text-[10px] font-mono text-slate-400">
                        Solved heading: {assign.solvedRotation * 90}° CW
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => handleSwapClick(face)}
                      title="Swap face position with another face"
                      className={`p-1.5 rounded-lg border text-xs transition ${
                        isSwapping
                          ? 'bg-cyan-400 text-slate-950 border-cyan-300'
                          : 'bg-lab-panel border-lab-border text-slate-300 hover:border-cyan-400/50'
                      }`}
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() =>
                        updateFaceAssignment(
                          face,
                          ((assign.solvedRotation + 1) % 4) as QuarterTurn
                        )
                      }
                      title="Rotate solved text heading +90° CW"
                      className="px-2 py-1.5 rounded-lg bg-lab-panel border border-lab-border text-cyan-300 hover:border-cyan-400/50 flex items-center gap-1 text-[11px] font-mono transition"
                    >
                      <RotateCw className="w-3 h-3" />
                      90°
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </aside>
    </div>
  );
}
