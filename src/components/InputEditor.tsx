import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  RotateCcw,
  RotateCw,
  Search,
  Shuffle,
  XCircle,
} from 'lucide-react';
import {
  ELEMENTS_BY_FACE,
  ELEMENT_BY_ID,
  ElementFaceId,
  FACE_ACCENT_COLOR,
  FACE_LABEL,
  FACE_ORDER,
} from '../data/elements';
import { EDITION_BY_ID } from '../data/profiles';
import { getCenterOffsets } from '../engine/cubeEngine';
import { FACE_KEYS, FaceKey, QuarterTurn } from '../engine/types';
import { useCubeStore } from '../store/useCubeStore';
import { CubeCanvas } from './CubeCanvas';

const CROSS_LAYOUT: { face: FaceKey; row: number; col: number; label: string }[] = [
  { face: 'U', row: 1, col: 2, label: 'U · Top' },
  { face: 'L', row: 2, col: 1, label: 'L · Left' },
  { face: 'F', row: 2, col: 2, label: 'F · Front' },
  { face: 'R', row: 2, col: 3, label: 'R · Right' },
  { face: 'B', row: 2, col: 4, label: 'B · Back' },
  { face: 'D', row: 3, col: 2, label: 'D · Bottom' },
];

const DIR_OPTIONS: { rot: QuarterTurn; label: string; arrow: string }[] = [
  { rot: 0, label: '0°', arrow: '↑' },
  { rot: 1, label: '90°', arrow: '→' },
  { rot: 2, label: '180°', arrow: '↓' },
  { rot: 3, label: '270°', arrow: '←' },
];

export function InputEditor() {
  const inputState = useCubeStore((s) => s.inputState);
  const solvedState = useCubeStore((s) => s.solvedState);
  const editionId = useCubeStore((s) => s.editionId);
  const validation = useCubeStore((s) => s.validation);
  const selectedSlot = useCubeStore((s) => s.selectedSlot);
  const setSelectedSlot = useCubeStore((s) => s.setSelectedSlot);
  const setSlotElement = useCubeStore((s) => s.setSlotElement);
  const rotateSlot = useCubeStore((s) => s.rotateSlot);
  const setSlotRotation = useCubeStore((s) => s.setSlotRotation);
  const solveCurrent = useCubeStore((s) => s.solveCurrent);
  const scrambleCube = useCubeStore((s) => s.scrambleCube);
  const resetToSolved = useCubeStore((s) => s.resetToSolved);

  const [activeFaceTab, setActiveFaceTab] = useState<ElementFaceId>('Ni-Kr');
  const [searchQuery, setSearchQuery] = useState('');

  const edition = EDITION_BY_ID[editionId];

  const selectedSticker = inputState.stickers[selectedSlot.face][selectedSlot.index];
  const selectedElement = ELEMENT_BY_ID[selectedSticker.elementId];

  const centerOffsets = useMemo(
    () => getCenterOffsets(inputState, solvedState),
    [inputState, solvedState]
  );

  // Count placements for dimming already-placed elements
  const placementCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const f of FACE_KEYS) {
      for (const s of inputState.stickers[f]) {
        map.set(s.elementId, (map.get(s.elementId) ?? 0) + 1);
      }
    }
    return map;
  }, [inputState]);

  // Error/warning lookup per slot
  const slotIssues = useMemo(() => {
    const m = new Map<string, 'error' | 'warning'>();
    for (const issue of validation.issues) {
      if (!issue.affectedSlots) continue;
      for (const s of issue.affectedSlots) {
        const k = `${s.face}-${s.index}`;
        if (issue.severity === 'error' || !m.has(k)) {
          m.set(k, issue.severity);
        }
      }
    }
    return m;
  }, [validation]);

  // Bind 'R' hotkey to rotate selected tile text 90° CW
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        rotateSlot(selectedSlot.face, selectedSlot.index, e.shiftKey ? -1 : 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [rotateSlot, selectedSlot]);

  const pickerElements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return ELEMENTS_BY_FACE[activeFaceTab];
    return FACE_ORDER.flatMap((f) => ELEMENTS_BY_FACE[f]).filter(
      (el) =>
        el.symbol.toLowerCase().includes(q) ||
        el.nameUS.toLowerCase().includes(q) ||
        el.nameUK.toLowerCase().includes(q) ||
        el.massRounded.includes(q) ||
        el.massDecimal.includes(q) ||
        String(el.z) === q
    );
  }, [activeFaceTab, searchQuery]);

  const errorIssues = validation.issues.filter((i) => i.severity === 'error');
  const warningIssues = validation.issues.filter((i) => i.severity === 'warning');

  return (
    <div className="flex-1 flex min-h-0 overflow-hidden">
      {/* LEFT: 2D Unfolded Cross Net */}
      <div className="flex-1 lab-grid-bg relative flex flex-col items-center justify-center p-4 lg:p-6 overflow-auto">
        <div className="w-full max-w-[780px] flex items-center justify-between mb-3">
          <div>
            <h1 className="text-base font-semibold text-slate-100">Interactive Cube State Editor</h1>
            <p className="text-xs text-slate-400">
              Select any tile, pick its element, and set its printed text direction (0°–270°).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => scrambleCube(18)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-lab-panel hover:bg-lab-panelLight border border-lab-border text-xs text-slate-200 transition"
            >
              <Shuffle className="w-3.5 h-3.5 text-cyan-300" />
              Scramble
            </button>
            <button
              onClick={() => resetToSolved()}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-lab-panel hover:bg-lab-panelLight border border-lab-border text-xs text-slate-300 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>

        {/* Cross Net */}
        <div className="grid grid-cols-4 grid-rows-3 gap-3 md:gap-4 p-4 rounded-2xl bg-[#0d1420]/75 border border-lab-border/80 shadow-2xl">
          {CROSS_LAYOUT.map(({ face, row, col, label }) => {
            const centerOff = centerOffsets[face];
            return (
              <div
                key={face}
                style={{ gridRow: row, gridColumn: col }}
                className="flex flex-col gap-1"
              >
                <div className="flex items-center justify-between px-0.5">
                  <span className="text-[10px] font-mono text-slate-400">{label}</span>
                  {centerOff !== 0 && (
                    <span className="text-[9px] font-mono text-amber-300">
                      ↻{centerOff * 90}°
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-950/70 border border-slate-800">
                  {inputState.stickers[face].map((st, idx) => {
                    const el = ELEMENT_BY_ID[st.elementId];
                    const pal = edition.palettes[el.faceId];
                    const isSelected = selectedSlot.face === face && selectedSlot.index === idx;
                    const issue = slotIssues.get(`${face}-${idx}`);
                    const isCenter = idx === 4;
                    const isCenterTwisted = isCenter && centerOff !== 0;

                    return (
                      <button
                        key={idx}
                        onClick={() => {
                          setSelectedSlot(face, idx);
                          if (!searchQuery) setActiveFaceTab(el.faceId);
                        }}
                        className={`relative w-11 h-11 sm:w-12 sm:h-12 md:w-[54px] md:h-[54px] rounded-lg flex flex-col items-center justify-center transition border-2 ${
                          isSelected
                            ? 'border-cyan-300 ring-2 ring-cyan-400/50 scale-105 z-10 shadow-[0_0_16px_rgba(34,211,238,0.45)]'
                            : issue === 'error'
                            ? 'border-rose-500'
                            : issue === 'warning'
                            ? 'border-amber-400/80'
                            : 'hover:border-slate-400/70'
                        }`}
                        style={{
                          background:
                            edition.tileStyle === 'nebula'
                              ? `radial-gradient(circle at 50% 45%, ${pal.bgInner}, ${pal.bg})`
                              : pal.bg,
                          borderColor: isSelected
                            ? '#67e8f9'
                            : issue === 'error'
                            ? '#f43f5e'
                            : issue === 'warning'
                            ? '#f59e0b'
                            : `${pal.border}aa`,
                          color:
                            edition.tileStyle === 'striped' || edition.tileStyle === 'solid'
                              ? '#0f172a'
                              : '#f8fafc',
                        }}
                        title={`${face}[${idx}] ${el.symbol} · ${st.rot * 90}°`}
                      >
                        {/* Directional chevron indicator showing text heading */}
                        <span
                          className="absolute text-[8px] font-bold opacity-85"
                          style={{
                            top: st.rot === 0 ? 1 : st.rot === 2 ? undefined : '50%',
                            bottom: st.rot === 2 ? 1 : undefined,
                            left: st.rot === 3 ? 2 : st.rot === 1 ? undefined : '50%',
                            right: st.rot === 1 ? 2 : undefined,
                            transform:
                              st.rot === 0 || st.rot === 2
                                ? 'translateX(-50%)'
                                : 'translateY(-50%)',
                          }}
                        >
                          {DIR_OPTIONS[st.rot].arrow}
                        </span>

                        <span className="font-bold text-sm sm:text-base leading-none">
                          {el.symbol}
                        </span>

                        {isCenterTwisted && (
                          <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_6px_#f59e0b]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 px-3 py-1.5 rounded-full bg-lab-panel/90 border border-lab-border text-[11px] text-slate-400">
          Tip: Click any tile to edit · Press <kbd className="px-1.5 py-0.5 rounded bg-lab-bg border border-slate-700 text-slate-200 font-mono text-[10px]">R</kbd> to rotate text 90° CW (<kbd className="px-1.5 py-0.5 rounded bg-lab-bg border border-slate-700 text-slate-200 font-mono text-[10px]">Shift+R</kbd> CCW)
        </div>
      </div>

      {/* RIGHT INSPECTOR: Live 3D Preview + Element Picker + Orientation Compass + Parity Bar */}
      <aside className="w-[340px] xl:w-[380px] shrink-0 border-l border-lab-border bg-[#0f1623]/95 flex flex-col gap-3 p-3.5 overflow-y-auto">
        {/* Live 3D preview card */}
        <div className="rounded-2xl bg-lab-panel border border-lab-border overflow-hidden">
          <div className="px-3.5 pt-2.5 flex items-center justify-between">
            <span className="text-[10px] font-semibold tracking-[0.12em] uppercase text-slate-400">
              3D Live Preview
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-lab-bg border border-lab-border text-slate-400">
              Drag to orbit
            </span>
          </div>
          <div className="h-[145px] w-full">
            <CubeCanvas compact interactive />
          </div>
        </div>

        {/* Element Picker */}
        <div className="rounded-2xl p-3.5 bg-lab-panel border border-lab-border flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold tracking-[0.12em] uppercase text-slate-400">
              Element Picker
            </span>
            <span className="text-[10px] font-mono text-cyan-300">
              Slot {selectedSlot.face}[{selectedSlot.index}]
            </span>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search symbol, name, mass, or Z…"
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-lab-bg border border-lab-border text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/60"
            />
          </div>

          {/* 6 face group tabs */}
          {!searchQuery && (
            <div className="grid grid-cols-6 gap-1">
              {FACE_ORDER.map((fid) => {
                const active = activeFaceTab === fid;
                return (
                  <button
                    key={fid}
                    onClick={() => setActiveFaceTab(fid)}
                    className={`py-1 rounded-md text-[10px] font-medium border transition ${
                      active
                        ? 'bg-cyan-500/15 text-cyan-200 border-cyan-400/60'
                        : 'bg-lab-bg/70 text-slate-400 border-lab-border hover:text-slate-200'
                    }`}
                  >
                    <span
                      className="inline-block w-1.5 h-1.5 rounded-full mr-1 align-middle"
                      style={{ backgroundColor: FACE_ACCENT_COLOR[fid] }}
                    />
                    {FACE_LABEL[fid].split('–')[0]}
                  </button>
                );
              })}
            </div>
          )}

          {/* 3x3 element buttons */}
          <div className="grid grid-cols-3 gap-1.5 max-h-[168px] overflow-y-auto pr-0.5">
            {pickerElements.map((el) => {
              const count = placementCounts.get(el.id) ?? 0;
              const isCurrent = selectedSticker.elementId === el.id;
              const pal = edition.palettes[el.faceId];
              const mass = edition.massMode === 'rounded' ? el.massRounded : el.massDecimal;

              return (
                <button
                  key={el.id}
                  onClick={() => setSlotElement(selectedSlot.face, selectedSlot.index, el.id)}
                  className={`relative px-2 py-1.5 rounded-lg border text-left flex items-center justify-between transition ${
                    isCurrent
                      ? 'border-cyan-300 bg-cyan-500/20 text-white'
                      : count > 0
                      ? 'border-lab-border/70 bg-lab-bg/50 text-slate-400 hover:text-slate-200 hover:border-slate-600'
                      : 'border-lab-border bg-lab-bg text-slate-100 hover:border-cyan-400/50'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: pal.border }}
                    />
                    <div>
                      <div className="text-xs font-bold leading-tight">{el.symbol}</div>
                      <div className="text-[9px] font-mono text-slate-400 leading-tight">
                        {el.isRadiation ? 'RAD' : edition.showAtomicNumber ? `Z=${el.z}` : mass}
                      </div>
                    </div>
                  </div>
                  {count >= 1 && (
                    <span
                      className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] ${
                        count > 1
                          ? 'bg-rose-500/25 text-rose-300 font-bold'
                          : 'bg-emerald-500/20 text-emerald-300'
                      }`}
                    >
                      {count > 1 ? count : <Check className="w-2.5 h-2.5" />}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Text Orientation Compass */}
        <div className="rounded-2xl p-3.5 bg-lab-panel border border-lab-border">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-semibold tracking-[0.12em] uppercase text-slate-400">
              Text Orientation Compass
            </span>
            <button
              onClick={() => rotateSlot(selectedSlot.face, selectedSlot.index, 1)}
              className="flex items-center gap-1 text-[10px] text-cyan-300 hover:text-cyan-200 transition"
            >
              <RotateCw className="w-3 h-3" /> Rotate +90°
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex-1 grid grid-cols-4 gap-1">
              {DIR_OPTIONS.map((opt) => {
                const active = selectedSticker.rot === opt.rot;
                return (
                  <button
                    key={opt.rot}
                    onClick={() => setSlotRotation(selectedSlot.face, selectedSlot.index, opt.rot)}
                    className={`py-2 rounded-lg border flex flex-col items-center gap-0.5 text-[11px] font-mono transition ${
                      active
                        ? 'bg-cyan-400 text-slate-950 border-cyan-300 font-bold shadow-[0_0_12px_rgba(34,211,238,0.4)]'
                        : 'bg-lab-bg text-slate-300 border-lab-border hover:border-cyan-400/40'
                    }`}
                  >
                    <span className="text-sm leading-none">{opt.arrow}</span>
                    <span className="text-[9px]">{opt.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Live rotated tile preview */}
            <div
              className="w-14 h-14 rounded-xl border-2 border-slate-600/80 flex items-center justify-center shrink-0"
              style={{
                backgroundColor: edition.palettes[selectedElement.faceId].bgInner,
              }}
            >
              <div
                className="flex flex-col items-center leading-none transition-transform duration-200"
                style={{ transform: `rotate(${selectedSticker.rot * 90}deg)` }}
              >
                <span className="text-[7px] font-mono text-slate-300">
                  {selectedElement.isRadiation ? '' : edition.massMode === 'rounded' ? selectedElement.massRounded : selectedElement.massDecimal}
                </span>
                <span className="text-base font-bold text-white">{selectedElement.symbol}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Real-time 4-rule validity & parity bar */}
        <div className="rounded-2xl p-3.5 bg-lab-panel border border-lab-border flex flex-col gap-2.5 mt-auto">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold tracking-[0.12em] uppercase text-slate-400">
              Validity &amp; Parity Check
            </span>
            <span
              className={`text-[10px] font-semibold ${
                validation.valid ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {validation.valid ? 'Ready' : `${errorIssues.length} error${errorIssues.length === 1 ? '' : 's'}`}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono">
            <StatusPill ok={validation.uniqueCount === 54} label={`${validation.uniqueCount}/54 Unique`} />
            <StatusPill ok={validation.noDuplicates} label={validation.noDuplicates ? 'No Duplicates' : 'Duplicates!'} />
            <StatusPill ok={validation.permParityOk && validation.cubiesValid} label="Corner/Edge Parity" />
            <StatusPill
              ok={validation.centerParityOk}
              label={`Center Σ=${validation.centerTwistSum}`}
            />
          </div>

          {(errorIssues.length > 0 || warningIssues.length > 0) && (
            <div className="max-h-24 overflow-y-auto flex flex-col gap-1">
              {errorIssues.slice(0, 3).map((iss, i) => (
                <div
                  key={`e-${i}`}
                  className="text-[10px] text-rose-200 bg-rose-500/12 border border-rose-500/30 rounded-lg px-2 py-1 flex items-start gap-1.5"
                >
                  <XCircle className="w-3 h-3 shrink-0 mt-0.5 text-rose-400" />
                  <div>
                    <div className="font-semibold">{iss.message}</div>
                    {iss.hint && <div className="text-rose-200/75">{iss.hint}</div>}
                  </div>
                </div>
              ))}
              {warningIssues.slice(0, 2).map((iss, i) => (
                <div
                  key={`w-${i}`}
                  className="text-[10px] text-amber-200 bg-amber-500/12 border border-amber-500/30 rounded-lg px-2 py-1 flex items-start gap-1.5"
                >
                  <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5 text-amber-400" />
                  <span>{iss.message}</span>
                </div>
              ))}
            </div>
          )}

          <button
            disabled={!validation.valid}
            onClick={() => solveCurrent(inputState, true)}
            className="w-full py-2.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition disabled:opacity-40 disabled:cursor-not-allowed bg-cyan-400 hover:bg-cyan-300 text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.35)]"
          >
            Solve Chemicube
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </aside>
    </div>
  );
}

function StatusPill({ ok, label }: { ok: boolean; label: string }) {
  return (
    <div
      className={`px-2 py-1 rounded-lg border flex items-center gap-1.5 ${
        ok
          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
          : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
      }`}
    >
      {ok ? (
        <CheckCircle2 className="w-3 h-3 shrink-0" />
      ) : (
        <XCircle className="w-3 h-3 shrink-0" />
      )}
      <span className="truncate">{label}</span>
    </div>
  );
}
