import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Compass,
  Keyboard,
  RotateCcw,
  Settings,
  Zap,
} from 'lucide-react';
import {
  ALGORITHM_BY_ID,
  ALGORITHM_LIBRARY,
  ALG_SLOTS,
  AlgCategory,
  MoveActionId,
  formatKeyLabel,
} from '../data/algorithms';
import { useCubeStore } from '../store/useCubeStore';

const ACTION_GROUPS: {
  title: string;
  items: { id: MoveActionId; label: string; hint?: string }[];
}[] = [
  {
    title: 'Face Turns (Shift + Key = CCW)',
    items: [
      { id: 'U', label: 'Top (U)' },
      { id: 'D', label: 'Base / Bottom (D)' },
      { id: 'F', label: 'Front (F)' },
      { id: 'B', label: 'Back (B)' },
      { id: 'L', label: 'Left (L)' },
      { id: 'R', label: 'Right (R)' },
    ],
  },
  {
    title: 'Middle Slices (Shift + Key = CCW)',
    items: [
      { id: 'M', label: 'Middle Slice (M · L)' },
      { id: 'E', label: 'Equatorial (E · D)' },
      { id: 'S', label: 'Standing (S · F)' },
    ],
  },
  {
    title: 'Practice & Solve Playback',
    items: [
      { id: 'hint', label: 'Get Move Hint (Casual)' },
      { id: 'undo', label: 'Undo Move (Casual)' },
      { id: 'redo', label: 'Redo Move (Casual · Ctrl+key)' },
      { id: 'playPause', label: 'Play / Pause Solve' },
      { id: 'stepPrev', label: 'Previous Solve Step' },
      { id: 'stepNext', label: 'Next Solve Step' },
    ],
  },
];

const CATEGORIES: ('All' | AlgCategory)[] = ['All', 'Trigger / F2L', 'OLL', 'PLL', 'Center'];

export function SettingsView() {
  const algKeybinds = useCubeStore((s) => s.algKeybinds);
  const actionKeybinds = useCubeStore((s) => s.actionKeybinds);
  const invertArrowX = useCubeStore((s) => s.invertArrowX);
  const invertArrowY = useCubeStore((s) => s.invertArrowY);
  const setAlgKeybind = useCubeStore((s) => s.setAlgKeybind);
  const setActionKeybind = useCubeStore((s) => s.setActionKeybind);
  const toggleInvertArrowX = useCubeStore((s) => s.toggleInvertArrowX);
  const toggleInvertArrowY = useCubeStore((s) => s.toggleInvertArrowY);
  const resetKeybinds = useCubeStore((s) => s.resetKeybinds);

  const [listeningAction, setListeningAction] = useState<MoveActionId | null>(null);
  const [algFilter, setAlgFilter] = useState<'All' | AlgCategory>('All');

  // Capture next keypress when remapping an action/move keybind
  useEffect(() => {
    if (!listeningAction) return;
    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Escape') {
        setListeningAction(null);
        return;
      }
      if (
        e.key === 'Shift' ||
        e.key === 'Control' ||
        e.key === 'Alt' ||
        e.key === 'Meta'
      ) {
        return;
      }
      const normalized =
        e.key === ' '
          ? ' '
          : e.key === 'Backspace'
          ? 'BACKSPACE'
          : e.key.length === 1
          ? e.key.toUpperCase()
          : e.key;
      setActionKeybind(listeningAction, normalized);
      setListeningAction(null);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [listeningAction, setActionKeybind]);

  // Detect duplicate action keys for clear feedback
  const duplicateKeys = useMemo(() => {
    const counts = new Map<string, number>();
    for (const val of Object.values(actionKeybinds)) {
      counts.set(val, (counts.get(val) ?? 0) + 1);
    }
    const dups = new Set<string>();
    for (const [k, c] of counts.entries()) {
      if (c > 1) dups.add(k);
    }
    return dups;
  }, [actionKeybinds]);

  const filteredAlgs = useMemo(() => {
    if (algFilter === 'All') return ALGORITHM_LIBRARY;
    return ALGORITHM_LIBRARY.filter((a) => a.category === algFilter);
  }, [algFilter]);

  return (
    <div className="flex-1 overflow-y-auto lab-grid-bg p-4 md:p-6">
      <div className="max-w-[1160px] mx-auto flex flex-col gap-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center">
              <Settings className="w-5 h-5 text-cyan-300" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-slate-100">Settings &amp; Keybinds</h1>
              <p className="text-xs text-slate-400">
                Remap cube move keys, camera arrow directions, and assign any algorithm to keys 1–0. Saved automatically.
              </p>
            </div>
          </div>

          <button
            onClick={() => resetKeybinds()}
            className="px-3.5 py-2 rounded-xl bg-lab-panel hover:bg-lab-panelLight border border-lab-border text-xs font-medium text-slate-200 flex items-center gap-1.5 transition"
          >
            <RotateCcw className="w-3.5 h-3.5 text-cyan-300" />
            Reset All Defaults
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          {/* LEFT COLUMN: Camera Arrow Settings + Cube Move & Action Keybinds */}
          <div className="flex flex-col gap-4">
            {/* Arrow Keys Direction Card */}
            <div className="rounded-2xl p-4 bg-lab-panel/92 border border-lab-border flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-cyan-300" />
                <h2 className="text-sm font-semibold text-slate-100">
                  Arrow-Key Camera Orbit
                </h2>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Arrow keys rotate the 3D cube view in <span className="text-slate-200">Solve</span>,{' '}
                <span className="text-slate-200">Play</span>,{' '}
                <span className="text-slate-200">Tutorial</span>,{' '}
                <span className="text-slate-200">Calibrate</span>, and{' '}
                <span className="text-slate-200">Themes</span>.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  onClick={toggleInvertArrowX}
                  className={`p-3 rounded-xl border text-left transition flex items-center justify-between ${
                    invertArrowX
                      ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-100'
                      : 'bg-lab-bg/70 border-lab-border text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <div>
                    <div className="text-xs font-semibold">Invert Left / Right</div>
                    <div className="text-[10px] text-slate-400">
                      {invertArrowX ? 'Swapped' : 'Default (→ shows right side)'}
                    </div>
                  </div>
                  <div
                    className={`w-8 h-4 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
                      invertArrowX ? 'bg-cyan-400' : 'bg-slate-700'
                    }`}
                  >
                    <div
                      className={`w-3 h-3 rounded-full bg-slate-950 transition-transform ${
                        invertArrowX ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </div>
                </button>

                <button
                  onClick={toggleInvertArrowY}
                  className={`p-3 rounded-xl border text-left transition flex items-center justify-between ${
                    invertArrowY
                      ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-100'
                      : 'bg-lab-bg/70 border-lab-border text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <div>
                    <div className="text-xs font-semibold">Invert Up / Down</div>
                    <div className="text-[10px] text-slate-400">
                      {invertArrowY ? 'Swapped' : 'Default (↑ shows top face)'}
                    </div>
                  </div>
                  <div
                    className={`w-8 h-4 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
                      invertArrowY ? 'bg-cyan-400' : 'bg-slate-700'
                    }`}
                  >
                    <div
                      className={`w-3 h-3 rounded-full bg-slate-950 transition-transform ${
                        invertArrowY ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </div>
                </button>
              </div>
            </div>

            {/* Action & Move Keybind Remapper */}
            <div className="rounded-2xl p-4 bg-lab-panel/92 border border-lab-border flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Keyboard className="w-4 h-4 text-cyan-300" />
                  <h2 className="text-sm font-semibold text-slate-100">
                    Cube Move &amp; Action Keybinds
                  </h2>
                </div>
                {duplicateKeys.size > 0 && (
                  <span className="text-[10px] text-amber-300 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> Duplicate key
                  </span>
                )}
              </div>

              {ACTION_GROUPS.map((group) => (
                <div key={group.title} className="flex flex-col gap-1.5">
                  <span className="text-[10px] font-semibold tracking-[0.12em] uppercase text-slate-400 px-0.5">
                    {group.title}
                  </span>
                  <div className="grid grid-cols-1 gap-1.5">
                    {group.items.map((item) => {
                      const bound = actionKeybinds[item.id];
                      const isListening = listeningAction === item.id;
                      const isDup = duplicateKeys.has(bound);

                      return (
                        <div
                          key={item.id}
                          className="px-3 py-2 rounded-xl bg-lab-bg/75 border border-lab-border/80 flex items-center justify-between gap-2"
                        >
                          <span className="text-xs text-slate-200">{item.label}</span>
                          <button
                            onClick={() => setListeningAction(isListening ? null : item.id)}
                            className={`min-w-[82px] px-2.5 py-1 rounded-lg font-mono text-[11px] font-semibold border transition ${
                              isListening
                                ? 'bg-cyan-400 text-slate-950 border-cyan-300 animate-pulse'
                                : isDup
                                ? 'bg-amber-500/20 text-amber-200 border-amber-400/60'
                                : 'bg-lab-panel hover:bg-lab-panelLight text-cyan-300 border-slate-600/70'
                            }`}
                          >
                            {isListening ? 'Press key…' : formatKeyLabel(bound)}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* RIGHT COLUMN: Algorithm Hotkey Slot Editor (1-9, 0) */}
          <div className="rounded-2xl p-4 bg-lab-panel/92 border border-lab-border flex flex-col gap-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-300" />
                <h2 className="text-sm font-semibold text-slate-100">
                  Algorithm Keybind Slots (1–0)
                </h2>
              </div>
              <span className="text-[10px] font-mono text-slate-400">
                {ALGORITHM_LIBRARY.length} algorithms available
              </span>
            </div>

            <p className="text-xs text-slate-400">
              Assign any Trigger, F2L, OLL, PLL, or Chemicube Center algorithm to keys{' '}
              <kbd className="px-1 py-0.5 rounded bg-lab-bg border border-slate-700 font-mono text-[10px] text-slate-200">
                1–9, 0
              </kbd>
              . In <span className="text-cyan-300">Casual Practice</span>, pressing a number executes it in your active base/camera orientation.
            </p>

            {/* Category filter for dropdown choices */}
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => {
                const active = algFilter === cat;
                return (
                  <button
                    key={cat}
                    onClick={() => setAlgFilter(cat)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-medium border transition ${
                      active
                        ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/50'
                        : 'bg-lab-bg text-slate-400 border-lab-border hover:text-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-2">
              {ALG_SLOTS.map((slot) => {
                const currentId = algKeybinds[slot];
                const currentAlg = ALGORITHM_BY_ID[currentId];
                const options =
                  currentAlg && !filteredAlgs.some((a) => a.id === currentAlg.id)
                    ? [currentAlg, ...filteredAlgs]
                    : filteredAlgs;

                return (
                  <div
                    key={slot}
                    className="p-2.5 rounded-xl bg-lab-bg/75 border border-lab-border/80 flex flex-col gap-1.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <kbd className="w-7 h-7 rounded-lg bg-lab-panel border border-cyan-400/40 font-mono text-xs font-bold text-cyan-300 flex items-center justify-center shrink-0">
                        {slot}
                      </kbd>
                      <select
                        value={currentId}
                        onChange={(e) => setAlgKeybind(slot, e.target.value)}
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-lab-panel border border-lab-border text-xs text-slate-100 focus:outline-none focus:border-cyan-400/60"
                      >
                        {options.map((alg) => (
                          <option key={alg.id} value={alg.id}>
                            [{alg.category}] {alg.name} ({alg.moves.length}m)
                          </option>
                        ))}
                      </select>
                    </div>
                    {currentAlg && (
                      <div className="pl-9 text-[10px] font-mono text-slate-400 truncate" title={currentAlg.moves.join(' ')}>
                        {currentAlg.moves.join(' ')}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
