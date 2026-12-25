import { ELEMENT_BY_ID } from '../data/elements';
import { EDITION_BY_ID } from '../data/profiles';
import { useCubeStore } from '../store/useCubeStore';
import type { FaceKey, QuarterTurn } from '../engine/types';

const ARROW_BY_ROT: Record<QuarterTurn, string> = {
  0: '↑',
  1: '→',
  2: '↓',
  3: '←',
};

const CROSS_LAYOUT: { face: FaceKey; gridRow: number; gridCol: number }[] = [
  { face: 'U', gridRow: 1, gridCol: 2 },
  { face: 'L', gridRow: 2, gridCol: 1 },
  { face: 'F', gridRow: 2, gridCol: 2 },
  { face: 'R', gridRow: 2, gridCol: 3 },
  { face: 'B', gridRow: 2, gridCol: 4 },
  { face: 'D', gridRow: 3, gridCol: 2 },
];

export function MiniNetOverlay() {
  const displayState = useCubeStore((s) => s.displayState);
  const editionId = useCubeStore((s) => s.editionId);
  const edition = EDITION_BY_ID[editionId];

  return (
    <div className="glass-panel rounded-2xl p-2.5 shadow-xl pointer-events-auto">
      <div className="text-[9px] font-mono tracking-wider uppercase text-slate-400 mb-1.5 px-1">
        2D Cross Net · Headings
      </div>
      <div className="grid grid-cols-4 grid-rows-3 gap-1">
        {CROSS_LAYOUT.map(({ face, gridRow, gridCol }) => (
          <div
            key={face}
            style={{ gridRow, gridColumn: gridCol }}
            className="grid grid-cols-3 gap-[2px] p-0.5 rounded bg-slate-950/60 border border-slate-700/60"
          >
            {displayState.stickers[face].map((st, idx) => {
              const el = ELEMENT_BY_ID[st.elementId];
              const pal = edition.palettes[el.faceId];
              return (
                <div
                  key={idx}
                  className="w-[20px] h-[20px] rounded-[3px] flex flex-col items-center justify-center leading-none border"
                  style={{
                    backgroundColor: pal.bgInner,
                    borderColor: idx === 4 ? '#f8fafc88' : `${pal.border}88`,
                    color: edition.tileStyle === 'striped' || edition.tileStyle === 'solid' ? '#0f172a' : '#f8fafc',
                  }}
                  title={`${face}[${idx}]: ${el.symbol} (${st.rot * 90}°)`}
                >
                  <span className="text-[7px] font-bold">{el.symbol}</span>
                  <span className="text-[6px] opacity-80">{ARROW_BY_ROT[st.rot]}</span>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
