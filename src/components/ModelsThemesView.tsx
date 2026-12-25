import { useRef, useState } from 'react';
import {
  AlertTriangle,
  Box,
  CheckCircle2,
  Cpu,
  Upload,
} from 'lucide-react';
import {
  EDITION_PRESETS,
  EditionId,
  FACE_NET_PROFILES,
} from '../data/profiles';
import { useCubeStore } from '../store/useCubeStore';
import { inspectGlbFile } from '../three/GlbCube';
import { CubeCanvas } from './CubeCanvas';

export function ModelsThemesView() {
  const editionId = useCubeStore((s) => s.editionId);
  const setEdition = useCubeStore((s) => s.setEdition);
  const netProfile = useCubeStore((s) => s.netProfile);
  const setNetProfileId = useCubeStore((s) => s.setNetProfileId);
  const renderEngine = useCubeStore((s) => s.renderEngine);
  const setRenderEngine = useCubeStore((s) => s.setRenderEngine);
  const glbInfo = useCubeStore((s) => s.glbInfo);
  const setGlbInfo = useCubeStore((s) => s.setGlbInfo);
  const showFaceBorders = useCubeStore((s) => s.showFaceBorders);
  const showOrientationTicks = useCubeStore((s) => s.showOrientationTicks);
  const show2DMiniNet = useCubeStore((s) => s.show2DMiniNet);
  const highContrastGlow = useCubeStore((s) => s.highContrastGlow);
  const toggleViewOption = useCubeStore((s) => s.toggleViewOption);
  const setMode = useCubeStore((s) => s.setMode);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [loadingGlb, setLoadingGlb] = useState(false);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.glb') && !file.name.toLowerCase().endsWith('.gltf')) {
      setUploadError('Please upload a .glb or .gltf Blender export.');
      return;
    }
    setLoadingGlb(true);
    setUploadError(null);
    try {
      const info = await inspectGlbFile(file);
      setGlbInfo(info);
      setRenderEngine('glb');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to parse .glb file');
    } finally {
      setLoadingGlb(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto lab-grid-bg p-4 md:p-6">
      <div className="max-w-[1180px] mx-auto flex flex-col gap-5">
        {/* Header + Rendering Engine Switcher */}
        <div className="flex flex-col items-center gap-2">
          <span className="text-[10px] font-semibold tracking-[0.18em] uppercase text-slate-400">
            Rendering Engine Switcher
          </span>
          <div className="inline-flex p-1 rounded-2xl bg-lab-panel border border-lab-border shadow-lg">
            <button
              onClick={() => setRenderEngine('procedural')}
              className={`px-5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition ${
                renderEngine === 'procedural'
                  ? 'bg-cyan-400 text-slate-950 shadow-[0_0_16px_rgba(34,211,238,0.4)]'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" />
              Procedural Three.js {renderEngine === 'procedural' ? '(Active)' : ''}
            </button>
            <button
              onClick={() => setRenderEngine('glb')}
              className={`px-5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition ${
                renderEngine === 'glb'
                  ? 'bg-cyan-400 text-slate-950 shadow-[0_0_16px_rgba(34,211,238,0.4)]'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              Custom Blender .glb Import
            </button>
          </div>
        </div>

        {/* Two-column upper workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Left: Active 3D Preview + Face-Net Profile Selector */}
          <div className="rounded-2xl p-4 bg-lab-panel/90 border border-lab-border flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-100">
                Active 3D Preview &amp; Face-Net Profile
              </h2>
              <button
                onClick={() => setMode('calibrate')}
                className="text-[11px] font-medium text-cyan-300 hover:text-cyan-200 transition"
              >
                Open Calibrate →
              </button>
            </div>
            <div className="h-[220px] rounded-xl bg-lab-bg/80 border border-lab-border/80 overflow-hidden">
              <CubeCanvas compact interactive />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-[0.12em] font-semibold text-slate-400 mb-1.5">
                Face Adjacency Net Profile
              </label>
              <select
                value={netProfile.id === 'custom' ? 'tiktok-physical' : netProfile.id}
                onChange={(e) =>
                  setNetProfileId(e.target.value as 'tiktok-physical' | 'aliexpress-render')
                }
                className="w-full px-3 py-2 rounded-xl bg-lab-bg border border-lab-border text-xs text-slate-100 focus:outline-none focus:border-cyan-400/60"
              >
                <option value="tiktok-physical">{FACE_NET_PROFILES['tiktok-physical'].name}</option>
                <option value="aliexpress-render">{FACE_NET_PROFILES['aliexpress-render'].name}</option>
              </select>
            </div>
          </div>

          {/* Right: Blender .glb Import Dropzone + Validation Checklist */}
          <div className="rounded-2xl p-4 bg-lab-panel/90 border border-lab-border flex flex-col gap-3">
            <h2 className="text-sm font-semibold text-slate-100">Blender .glb Import</h2>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                void handleFile(e.dataTransfer.files?.[0]);
              }}
              className={`flex-1 min-h-[160px] rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-2.5 p-4 text-center transition ${
                dragging
                  ? 'border-cyan-300 bg-cyan-500/10'
                  : 'border-cyan-500/35 bg-lab-bg/60 hover:border-cyan-400/60'
              }`}
            >
              <Upload className="w-7 h-7 text-cyan-300" />
              <div>
                <p className="text-xs font-semibold text-slate-100">
                  {loadingGlb ? 'Inspecting model…' : 'Drop Chemicube .glb / .gltf file here'}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Expected naming: <span className="font-mono text-slate-300">Cubie_X_Y_Z</span> (26 nodes, 56 mm normalized)
                </p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".glb,.gltf"
                className="hidden"
                onChange={(e) => void handleFile(e.target.files?.[0])}
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-3.5 py-1.5 rounded-lg bg-lab-panelLight hover:bg-slate-700 border border-slate-600 text-xs font-medium text-slate-100 transition"
              >
                Browse Local Model
              </button>
              {uploadError && (
                <p className="text-[11px] text-rose-300 mt-1">{uploadError}</p>
              )}
            </div>

            {/* Validation Checklist */}
            <div className="rounded-xl bg-lab-bg/70 border border-lab-border p-3 flex flex-col gap-1.5 text-[11px]">
              <span className="text-[10px] font-semibold tracking-[0.12em] uppercase text-slate-400 mb-0.5">
                {glbInfo ? `Model Checklist · ${glbInfo.fileName}` : 'Target Blender Export Spec'}
              </span>
              <ChecklistRow
                ok={glbInfo ? glbInfo.cubieMeshesFound >= 26 : true}
                text={
                  glbInfo
                    ? `Mesh Hierarchy: ${glbInfo.cubieMeshesFound}/26 Cubies (Cubie_X_Y_Z)`
                    : 'Mesh Hierarchy: 26 Cubies (Cubie_X_Y_Z)'
                }
              />
              <ChecklistRow
                ok={glbInfo ? glbInfo.centerNodesFound >= 6 : true}
                text={
                  glbInfo
                    ? `Center Cap Nodes & Pivot Axes (${glbInfo.centerNodesFound}/6)`
                    : 'Center Cap Nodes & Pivot Axes (Center_U..B)'
                }
              />
              <ChecklistRow
                ok={glbInfo ? glbInfo.hasTextures : true}
                text={
                  glbInfo
                    ? glbInfo.hasTextures
                      ? 'Texture Atlas / Material Maps Detected'
                      : 'No Texture Maps Found (Using Material Colors)'
                    : 'Texture Atlas / UV Orientation Verified'
                }
              />
              <ChecklistRow ok={true} text="Physical Scale: 56×56×56 mm Normalized" />

              {glbInfo && glbInfo.warnings.length > 0 && (
                <div className="mt-1 pt-1.5 border-t border-lab-border/70 flex flex-col gap-1">
                  {glbInfo.warnings.map((w, i) => (
                    <div key={i} className="flex items-start gap-1.5 text-[10px] text-amber-300">
                      <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
                      <span>{w}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Lower row: Print Edition & Colorway Presets */}
        <div className="flex flex-col gap-2.5">
          <span className="text-[10px] font-semibold tracking-[0.14em] uppercase text-slate-400">
            Cube Print Edition &amp; Colorway Presets
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {EDITION_PRESETS.map((preset) => {
              const active = editionId === preset.id;
              const pHF = preset.palettes['H-F'];
              const pNe = preset.palettes['Ne-Ar'];
              const pNi = preset.palettes['Ni-Kr'];
              const pAg = preset.palettes['Ag-Pb'];

              return (
                <button
                  key={preset.id}
                  onClick={() => setEdition(preset.id as EditionId, true)}
                  className={`relative rounded-2xl p-3.5 text-left border transition flex flex-col items-center gap-2.5 ${
                    active
                      ? 'bg-cyan-500/10 border-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.18)]'
                      : 'bg-lab-panel/90 border-lab-border hover:border-slate-500'
                  }`}
                >
                  {active && (
                    <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded-md bg-cyan-400 text-slate-950 text-[9px] font-bold">
                      ACTIVE
                    </span>
                  )}

                  {/* Stylized mini 3x3 face swatch preview */}
                  <div className="w-16 h-16 grid grid-cols-2 grid-rows-2 gap-1 p-1.5 rounded-xl bg-slate-950/70 border border-slate-700/70">
                    <div className="rounded" style={{ background: pNi.bgInner, border: `1px solid ${pNi.border}` }} />
                    <div className="rounded" style={{ background: pNe.bgInner, border: `1px solid ${pNe.border}` }} />
                    <div className="rounded" style={{ background: pHF.bgInner, border: `1px solid ${pHF.border}` }} />
                    <div className="rounded" style={{ background: pAg.bgInner, border: `1px solid ${pAg.border}` }} />
                  </div>

                  <div className="text-center">
                    <div className="text-xs font-semibold text-slate-100">{preset.name}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5 leading-snug">
                      {preset.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom accessibility toggles strip */}
        <div className="rounded-2xl p-3.5 bg-lab-panel/90 border border-lab-border flex flex-wrap items-center justify-between gap-4">
          <ToggleSwitch
            checked={showFaceBorders}
            onChange={() => toggleViewOption('showFaceBorders')}
            label="Colorblind Face-Border Assist"
          />
          <ToggleSwitch
            checked={showOrientationTicks}
            onChange={() => toggleViewOption('showOrientationTicks')}
            label="Show Orientation Ticks"
          />
          <ToggleSwitch
            checked={show2DMiniNet}
            onChange={() => toggleViewOption('show2DMiniNet')}
            label="Show 2D Mini-Net"
          />
          <ToggleSwitch
            checked={highContrastGlow}
            onChange={() => toggleViewOption('highContrastGlow')}
            label="High-Contrast Text Glow"
          />
        </div>
      </div>
    </div>
  );
}

function ChecklistRow({ ok, text }: { ok: boolean; text: string }) {
  return (
    <div className="flex items-center gap-2">
      {ok ? (
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
      ) : (
        <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
      )}
      <span className={ok ? 'text-slate-200' : 'text-amber-200'}>{text}</span>
    </div>
  );
}

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      onClick={onChange}
      className="flex items-center gap-2.5 text-xs text-slate-200 hover:text-white transition"
    >
      <div
        className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center ${
          checked ? 'bg-cyan-400' : 'bg-slate-700'
        }`}
      >
        <div
          className={`w-4 h-4 rounded-full bg-slate-950 shadow transition-transform ${
            checked ? 'translate-x-4' : 'translate-x-0'
          }`}
        />
      </div>
      <span>{label}</span>
    </button>
  );
}
