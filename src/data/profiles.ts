import type { ElementFaceId } from '../data/elements';
import type { FaceKey, QuarterTurn } from '../engine/types';

export interface FaceAssignment {
  elementFaceId: ElementFaceId;
  /** Solved CW rotation (0..3 quarter turns) relative to the standard cross-net face UP */
  solvedRotation: QuarterTurn;
}

export interface FaceNetProfile {
  id: 'tiktok-physical' | 'aliexpress-render' | 'custom';
  name: string;
  shortName: string;
  description: string;
  note?: string;
  faces: Record<FaceKey, FaceAssignment>;
}

export type EditionId =
  | 'tiktok-cosmic'
  | 'aliexpress-nebula'
  | 'aliexpress-solid'
  | 'aliexpress-striped'
  | 'aliexpress-black';

export interface FacePalette {
  bg: string;
  bgInner: string;
  nebula: string;
  border: string;
  text: string;
  subText: string;
  stripe?: string;
}

export interface EditionPreset {
  id: EditionId;
  name: string;
  subtitle: string;
  badge?: string;
  defaultNetId: 'tiktok-physical' | 'aliexpress-render';
  showAtomicNumber: boolean;
  massMode: 'rounded' | 'decimal';
  useUKSpelling: boolean;
  showChinese: boolean;
  bodyColor: string;
  tileStyle: 'nebula' | 'solid' | 'striped' | 'black';
  roughness: number;
  clearcoat: number;
  palettes: Record<ElementFaceId, FacePalette>;
}

export const FACE_NET_PROFILES: Record<'tiktok-physical' | 'aliexpress-render', FaceNetProfile> = {
  /**
   * Verified from @chemicube TikTok video frames (Posts #1, #2, #6, #7):
   * - F (Ni-Kr, rot 0) has U = Ne-Ar (Mg|Na|Ne touching Ni|Cu|Zn => rot 2),
   *   L = Po-U (Fr|Ac|U touching Ni|Ga|Se => rot 0),
   *   R = Ag-Pb (Au|Hg|Pb touching Zn|As|Kr => rot 1).
   * - D (H-F, rot 2) has right col N|Be|H touching R's bottom row Pb|Pt|I.
   * - B (K-Co) is set upright (rot 0) — customizable in Calibrate tab until verified on posts #11-#34.
   */
  'tiktok-physical': {
    id: 'tiktok-physical',
    name: 'TikTok @chemicube Physical Net',
    shortName: 'TikTok Physical Net',
    description: 'Matches @chemicube video frames (Ni–Kr borders Ne–Ar, Po–U, and Ag–Pb; Ag–Pb borders H–F).',
    note: 'K–Co rotation is set upright as default — verify & adjust in the Calibrate tab against your physical cube.',
    faces: {
      F: { elementFaceId: 'Ni-Kr', solvedRotation: 0 },
      U: { elementFaceId: 'Ne-Ar', solvedRotation: 2 },
      L: { elementFaceId: 'Po-U',  solvedRotation: 0 },
      R: { elementFaceId: 'Ag-Pb', solvedRotation: 1 },
      D: { elementFaceId: 'H-F',   solvedRotation: 2 },
      B: { elementFaceId: 'K-Co',  solvedRotation: 0 },
    },
  },

  /**
   * Exactly reverse-engineered from AliExpress listing 1005004991195026 dual-cube renders:
   * - Left cube: F = Ni-Kr (0), U = Ag-Pb (0), L = K-Co (0).
   * - Right cube: B = H-F (1), R = Po-U (0), D = Ne-Ar (3).
   * Every single one of the 24 edge seams matches the product photography.
   */
  'aliexpress-render': {
    id: 'aliexpress-render',
    name: 'AliExpress Marketing Render Net',
    shortName: 'AliExpress Render Net',
    description: 'Matches listing 1005004991195026 renders (opposite pairs: H–F↔Ni–Kr, Ag–Pb↔Ne–Ar, K–Co↔Po–U).',
    faces: {
      F: { elementFaceId: 'Ni-Kr', solvedRotation: 0 },
      U: { elementFaceId: 'Ag-Pb', solvedRotation: 0 },
      L: { elementFaceId: 'K-Co',  solvedRotation: 0 },
      B: { elementFaceId: 'H-F',   solvedRotation: 1 },
      R: { elementFaceId: 'Po-U',  solvedRotation: 0 },
      D: { elementFaceId: 'Ne-Ar', solvedRotation: 3 },
    },
  },
};

export const EDITION_PRESETS: EditionPreset[] = [
  {
    id: 'tiktok-cosmic',
    name: 'TikTok Cosmic Edition',
    subtitle: 'Rounded Mass · Aluminium · No Z',
    badge: 'DEFAULT',
    defaultNetId: 'tiktok-physical',
    showAtomicNumber: false,
    massMode: 'rounded',
    useUKSpelling: true,
    showChinese: true,
    bodyColor: '#0b0d12',
    tileStyle: 'nebula',
    roughness: 0.22,
    clearcoat: 0.55,
    palettes: {
      'H-F':   { bg: '#16090c', bgInner: '#471520', nebula: '#ef4444', border: '#dc2626', text: '#f8fafc', subText: '#fca5a5' },
      'Ne-Ar': { bg: '#070e1c', bgInner: '#133063', nebula: '#3b82f6', border: '#2563eb', text: '#f8fafc', subText: '#93c5fd' },
      'K-Co':  { bg: '#151208', bgInner: '#4a3d10', nebula: '#eab308', border: '#ca8a04', text: '#f8fafc', subText: '#fde047' },
      'Ni-Kr': { bg: '#061410', bgInner: '#0f4734', nebula: '#10b981', border: '#059669', text: '#f8fafc', subText: '#6ee7b7' },
      'Ag-Pb': { bg: '#120a1f', bgInner: '#3f1e6b', nebula: '#a855f7', border: '#9333ea', text: '#f8fafc', subText: '#d8b4fe' },
      'Po-U':  { bg: '#090d16', bgInner: '#1c2a42', nebula: '#94a3b8', border: '#eab308', text: '#f8fafc', subText: '#cbd5e1' },
    },
  },
  {
    id: 'aliexpress-nebula',
    name: 'AliExpress Nebula',
    subtitle: 'Atomic No. + Decimal Mass · Aluminum',
    defaultNetId: 'aliexpress-render',
    showAtomicNumber: true,
    massMode: 'decimal',
    useUKSpelling: false,
    showChinese: true,
    bodyColor: '#0e1117',
    tileStyle: 'nebula',
    roughness: 0.24,
    clearcoat: 0.5,
    palettes: {
      'H-F':   { bg: '#1d0b0d', bgInner: '#591c22', nebula: '#f43f5e', border: '#e11d48', text: '#f8fafc', subText: '#fda4af' },
      'Ne-Ar': { bg: '#081322', bgInner: '#14417a', nebula: '#38bdf8', border: '#0284c7', text: '#f8fafc', subText: '#bae6fd' },
      'K-Co':  { bg: '#1d1607', bgInner: '#5c410d', nebula: '#f59e0b', border: '#d97706', text: '#f8fafc', subText: '#fde68a' },
      'Ni-Kr': { bg: '#071b14', bgInner: '#13573d', nebula: '#22c55e', border: '#16a34a', text: '#f8fafc', subText: '#86efac' },
      'Ag-Pb': { bg: '#170a24', bgInner: '#4e227d', nebula: '#c084fc', border: '#a855f7', text: '#f8fafc', subText: '#e9d5ff' },
      'Po-U':  { bg: '#11161f', bgInner: '#363b1c', nebula: '#facc15', border: '#ca8a04', text: '#f8fafc', subText: '#fef08a' },
    },
  },
  {
    id: 'aliexpress-solid',
    name: 'Bright Solid (Type 1)',
    subtitle: 'High-Visibility Solid Faces · Z + Mass',
    defaultNetId: 'aliexpress-render',
    showAtomicNumber: true,
    massMode: 'decimal',
    useUKSpelling: false,
    showChinese: true,
    bodyColor: '#1e293b',
    tileStyle: 'solid',
    roughness: 0.28,
    clearcoat: 0.35,
    palettes: {
      'H-F':   { bg: '#dc2626', bgInner: '#ef4444', nebula: '#f87171', border: '#991b1b', text: '#111827', subText: '#1f2937' },
      'Ne-Ar': { bg: '#22d3ee', bgInner: '#38bdf8', nebula: '#67e8f9', border: '#0e7490', text: '#0f172a', subText: '#1e293b' },
      'K-Co':  { bg: '#f97316', bgInner: '#fb923c', nebula: '#fdba74', border: '#9a3412', text: '#0f172a', subText: '#1f2937' },
      'Ni-Kr': { bg: '#34d399', bgInner: '#22c55e', nebula: '#86efac', border: '#047857', text: '#0f172a', subText: '#1f2937' },
      'Ag-Pb': { bg: '#facc15', bgInner: '#fde047', nebula: '#fef08a', border: '#a16207', text: '#0f172a', subText: '#1f2937' },
      'Po-U':  { bg: '#eab308', bgInner: '#facc15', nebula: '#fef08a', border: '#854d0e', text: '#0f172a', subText: '#1f2937' },
    },
  },
  {
    id: 'aliexpress-striped',
    name: 'White Striped (Type 6)',
    subtitle: 'White Tiles · Pastel Accent Bands',
    defaultNetId: 'aliexpress-render',
    showAtomicNumber: true,
    massMode: 'decimal',
    useUKSpelling: false,
    showChinese: true,
    bodyColor: '#cbd5e1',
    tileStyle: 'striped',
    roughness: 0.3,
    clearcoat: 0.3,
    palettes: {
      'H-F':   { bg: '#f8fafc', bgInner: '#f8fafc', nebula: '#f43f5e', stripe: '#fb7185', border: '#e11d48', text: '#9f1239', subText: '#be123c' },
      'Ne-Ar': { bg: '#f8fafc', bgInner: '#f8fafc', nebula: '#38bdf8', stripe: '#7dd3fc', border: '#0284c7', text: '#0369a1', subText: '#0284c7' },
      'K-Co':  { bg: '#f8fafc', bgInner: '#f8fafc', nebula: '#f59e0b', stripe: '#fdba74', border: '#d97706', text: '#9a3412', subText: '#b45309' },
      'Ni-Kr': { bg: '#f8fafc', bgInner: '#f8fafc', nebula: '#84cc16', stripe: '#bef264', border: '#4d7c0f', text: '#3f6212', subText: '#4d7c0f' },
      'Ag-Pb': { bg: '#f8fafc', bgInner: '#f8fafc', nebula: '#c084fc', stripe: '#d8b4fe', border: '#9333ea', text: '#6b21a8', subText: '#7e22ce' },
      'Po-U':  { bg: '#f8fafc', bgInner: '#f8fafc', nebula: '#eab308', stripe: '#fde047', border: '#ca8a04', text: '#854d0e', subText: '#a16207' },
    },
  },
  {
    id: 'aliexpress-black',
    name: 'Classic Black (Type 5)',
    subtitle: 'Monochrome Print · White Text',
    defaultNetId: 'aliexpress-render',
    showAtomicNumber: true,
    massMode: 'decimal',
    useUKSpelling: false,
    showChinese: true,
    bodyColor: '#050608',
    tileStyle: 'black',
    roughness: 0.25,
    clearcoat: 0.4,
    palettes: {
      'H-F':   { bg: '#0c0d10', bgInner: '#13151a', nebula: '#ffffff', border: '#ef4444', text: '#f8fafc', subText: '#cbd5e1' },
      'Ne-Ar': { bg: '#0c0d10', bgInner: '#13151a', nebula: '#ffffff', border: '#3b82f6', text: '#f8fafc', subText: '#cbd5e1' },
      'K-Co':  { bg: '#0c0d10', bgInner: '#13151a', nebula: '#ffffff', border: '#eab308', text: '#f8fafc', subText: '#cbd5e1' },
      'Ni-Kr': { bg: '#0c0d10', bgInner: '#13151a', nebula: '#ffffff', border: '#10b981', text: '#f8fafc', subText: '#cbd5e1' },
      'Ag-Pb': { bg: '#0c0d10', bgInner: '#13151a', nebula: '#ffffff', border: '#a855f7', text: '#f8fafc', subText: '#cbd5e1' },
      'Po-U':  { bg: '#0c0d10', bgInner: '#13151a', nebula: '#ffffff', border: '#94a3b8', text: '#f8fafc', subText: '#cbd5e1' },
    },
  },
];

export const EDITION_BY_ID: Record<EditionId, EditionPreset> = Object.fromEntries(
  EDITION_PRESETS.map((p) => [p.id, p])
) as Record<EditionId, EditionPreset>;
