import { BookOpen, Box, Crosshair, Gamepad2, Palette, PenSquare, Settings } from 'lucide-react';
import { AppMode, useCubeStore } from '../store/useCubeStore';

const NAV_ITEMS: { id: AppMode; label: string; icon: typeof Box }[] = [
  { id: 'solve', label: 'Solve', icon: Box },
  { id: 'play', label: 'Play', icon: Gamepad2 },
  { id: 'tutorial', label: 'Tutorial', icon: BookOpen },
  { id: 'input', label: 'Input', icon: PenSquare },
  { id: 'calibrate', label: 'Calibrate', icon: Crosshair },
  { id: 'models', label: 'Themes', icon: Palette },
];

const TOGGLE_ITEMS: {
  key: 'showCenterArrows' | 'showTwistRings' | 'showFaceBorders' | 'showOrientationTicks' | 'show2DMiniNet';
  label: string;
}[] = [
  { key: 'showCenterArrows', label: 'Move Arrows' },
  { key: 'showTwistRings', label: 'Twist Rings' },
  { key: 'showFaceBorders', label: 'Face Borders' },
  { key: 'showOrientationTicks', label: 'Text Ticks' },
  { key: 'show2DMiniNet', label: '2D Mini-Net' },
];

export function LeftRail() {
  const mode = useCubeStore((s) => s.mode);
  const setMode = useCubeStore((s) => s.setMode);
  const toggleViewOption = useCubeStore((s) => s.toggleViewOption);
  const showCenterArrows = useCubeStore((s) => s.showCenterArrows);
  const showTwistRings = useCubeStore((s) => s.showTwistRings);
  const showFaceBorders = useCubeStore((s) => s.showFaceBorders);
  const showOrientationTicks = useCubeStore((s) => s.showOrientationTicks);
  const show2DMiniNet = useCubeStore((s) => s.show2DMiniNet);

  const values = {
    showCenterArrows,
    showTwistRings,
    showFaceBorders,
    showOrientationTicks,
    show2DMiniNet,
  };

  return (
    <aside className="w-[88px] shrink-0 border-r border-lab-border bg-[#0d131e]/90 flex flex-col items-center py-3 px-2 gap-4 z-20 select-none overflow-y-auto">
      {/* Mode Navigation */}
      <nav className="w-full flex flex-col gap-1.5">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = mode === id;
          return (
            <button
              key={id}
              onClick={() => setMode(id)}
              className={`w-full py-2.5 px-1 rounded-xl flex flex-col items-center gap-1 text-[11px] font-medium transition ${
                active
                  ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-400/40 shadow-[inset_0_0_12px_rgba(34,211,238,0.12)]'
                  : 'text-slate-400 border border-transparent hover:text-slate-200 hover:bg-lab-panel/70'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      <div className="w-10 h-px bg-lab-border" />

      {/* 3D Overlay Toggles */}
      <div className="w-full flex flex-col gap-3">
        {TOGGLE_ITEMS.map((item) => {
          const on = values[item.key];
          return (
            <button
              key={item.key}
              onClick={() => toggleViewOption(item.key)}
              className="w-full flex flex-col items-center gap-1 group focus:outline-none"
            >
              <div
                className={`w-8 h-4 rounded-full p-0.5 transition-colors flex items-center ${
                  on ? 'bg-cyan-400' : 'bg-slate-700/80'
                }`}
              >
                <div
                  className={`w-3 h-3 rounded-full bg-slate-950 shadow transition-transform ${
                    on ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </div>
              <span
                className={`text-[10px] leading-tight text-center transition ${
                  on ? 'text-slate-200' : 'text-slate-500 group-hover:text-slate-300'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Bottom Settings / Keybinds Button */}
      <div className="mt-auto pt-3 w-full border-t border-lab-border">
        <button
          onClick={() => setMode('settings')}
          className={`w-full py-2.5 px-1 rounded-xl flex flex-col items-center gap-1 text-[11px] font-medium transition ${
            mode === 'settings'
              ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-400/40 shadow-[inset_0_0_12px_rgba(34,211,238,0.12)]'
              : 'text-slate-400 border border-transparent hover:text-slate-200 hover:bg-lab-panel/70'
          }`}
          title="Keybinds, algorithm slots & camera settings"
        >
          <Settings className="w-4 h-4" />
          <span>Settings</span>
        </button>
      </div>
    </aside>
  );
}
