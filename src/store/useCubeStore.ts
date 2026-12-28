import { create } from 'zustand';
import {
  AlgSlotKey,
  DEFAULT_ACTION_KEYBINDS,
  DEFAULT_ALG_KEYBINDS,
  MoveActionId,
} from '../data/algorithms';
import {
  KeybindLoadout,
  PublicAccountSummary,
  SavedEntry,
  createAccount as createLocalAccount,
  createSavedEntry,
  deleteAccountById,
  exportAccountJson,
  getActiveSessionAccount,
  importIntoAccount,
  makeLoadoutTemplate,
  signInAccount,
  signOutAccount,
  updateAccountData,
} from './accountService';
import {
  EDITION_BY_ID,
  EditionId,
  FACE_NET_PROFILES,
  FaceNetProfile,
} from '../data/profiles';
import {
  applyMove,
  applyMoves,
  cloneCubeState,
  createSolvedState,
  generateScramble,
  invertAlg,
  invertMove,
  isSupercubeSolved,
  parseAlg,
  parseMove,
} from '../engine/cubeEngine';
import {
  OrientationFrame,
  WORLD_FRAME,
  findFaceKeyForElementFace,
  mapLogicalMove,
} from '../engine/orientation';
import type { ElementFaceId } from '../data/elements';
import type {
  CubeState,
  FaceKey,
  MoveToken,
  QuarterTurn,
  SolveResult,
  ValidationReport,
} from '../engine/types';
import { validateCubeState } from '../engine/validator';
import type {
  SolverWorkerRequest,
  SolverWorkerResponse,
} from '../engine/solverWorker';

export type AppMode = 'solve' | 'play' | 'tutorial' | 'input' | 'calibrate' | 'models' | 'settings';
export type PlayTier = 'casual' | 'strict';
export type RenderEngine = 'procedural' | 'glb';

export interface GlbValidationInfo {
  fileName: string;
  objectUrl: string;
  totalMeshes: number;
  cubieMeshesFound: number;
  centerNodesFound: number;
  hasTextures: boolean;
  normalizedSizeMm: string;
  valid: boolean;
  warnings: string[];
}

export interface PendingAnimation {
  id: number;
  move: MoveToken;
  direction: 1 | -1; // 1 = forward, -1 = undo/reverse
  targetIndex: number;
  /** Distinguishes walkthrough playback vs manual Free Play queue animations */
  source: 'solve' | 'manual';
  /** For manual moves, the exact resulting state once the animation commits */
  nextState?: CubeState;
  /** True when this manual animation is an Undo operation */
  isUndo?: boolean;
  /** True when this manual animation is a Redo operation */
  isRedo?: boolean;
  /** Hide move arrow overlay during rapid manual dragging if desired */
  showArrow?: boolean;
}

interface CubeStore {
  // Navigation & config
  mode: AppMode;
  setMode: (mode: AppMode) => void;

  editionId: EditionId;
  setEdition: (id: EditionId, syncNet?: boolean) => void;

  netProfile: FaceNetProfile;
  setNetProfileId: (id: 'tiktok-physical' | 'aliexpress-render') => void;
  updateFaceAssignment: (face: FaceKey, rot: QuarterTurn) => void;
  swapFaceAssignments: (a: FaceKey, b: FaceKey) => void;
  resetCustomNet: () => void;

  solverMode: 'beginner' | 'optimal';
  setSolverMode: (m: 'beginner' | 'optimal') => void;

  // View toggles
  showCenterArrows: boolean;
  showTwistRings: boolean;
  showFaceBorders: boolean;
  showOrientationTicks: boolean;
  show2DMiniNet: boolean;
  highContrastGlow: boolean;
  toggleViewOption: (
    key:
      | 'showCenterArrows'
      | 'showTwistRings'
      | 'showFaceBorders'
      | 'showOrientationTicks'
      | 'show2DMiniNet'
      | 'highContrastGlow'
  ) => void;

  // Rendering engine / Blender .glb
  renderEngine: RenderEngine;
  setRenderEngine: (engine: RenderEngine) => void;
  glbInfo: GlbValidationInfo | null;
  setGlbInfo: (info: GlbValidationInfo | null) => void;

  // Core cube state
  solvedState: CubeState;
  inputState: CubeState; // Base state to solve from (edited in Input mode or set by Scramble)
  displayState: CubeState; // State currently rendered in 3D
  validation: ValidationReport;

  // Virtual Cube / Free Play state
  manualQueue: { move: MoveToken; isUndo?: boolean; isRedo?: boolean }[];
  manualHistory: MoveToken[];
  manualRedoStack: MoveToken[];
  manualMoveCount: number;
  timerRunning: boolean;
  timerStartedAt: number | null;
  timerElapsedMs: number;
  manualSolvedBanner: boolean;
  dragTurnEnabled: boolean;
  setDragTurnEnabled: (enabled: boolean) => void;
  /** Practice sub-mode: Casual (hints & alg hotkeys) vs Strict (competition, no helpers) */
  playTier: PlayTier;
  setPlayTier: (tier: PlayTier) => void;
  /** Solver-backed move hints for Casual practice mode */
  hintMoves: MoveToken[];
  hintTotalRemaining: number;
  hintStage1Remaining: number;
  hintLoading: boolean;
  hintError: string | null;
  requestHint: () => void;
  clearHint: () => void;
  /** Chosen CFOP base (D face) element group in Free Play; null = world U/D */
  playBaseFace: ElementFaceId | null;
  setPlayBaseFace: (faceId: ElementFaceId | null, recenter?: boolean) => void;
  orientationFrame: OrientationFrame;
  setOrientationFrame: (frame: OrientationFrame) => void;
  cameraRecenterNonce: number;
  recenterPlayCamera: () => void;

  // Persistent keybinds & arrow-key orbit preferences
  algKeybinds: Record<AlgSlotKey, string>;
  actionKeybinds: Record<MoveActionId, string>;
  invertArrowX: boolean;
  invertArrowY: boolean;
  setAlgKeybind: (slot: AlgSlotKey, algId: string) => void;
  setActionKeybind: (action: MoveActionId, key: string) => void;
  toggleInvertArrowX: () => void;
  toggleInvertArrowY: () => void;
  resetKeybinds: () => void;

  // Optional local user accounts, keybind loadouts & saved solves/scrambles
  account: PublicAccountSummary | null;
  signUpAccount: (params: {
    username: string;
    displayName?: string;
    password: string;
  }) => Promise<{ ok: true } | { ok: false; error: string }>;
  signIn: (username: string, password: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  signOut: () => void;
  deleteCurrentAccount: () => void;
  exportCurrentAccount: () => string | null;
  importAccountBackup: (rawJson: string) => { ok: true } | { ok: false; error: string };
  createLoadout: (template: 'cfop' | 'roux' | 'current', name: string) => void;
  activateLoadout: (id: string) => void;
  renameLoadout: (id: string, name: string) => void;
  duplicateLoadout: (id: string) => void;
  deleteLoadout: (id: string) => void;
  saveCurrentSolve: (label?: string) => { ok: true; entry: SavedEntry } | { ok: false; error: string };
  saveCurrentScramble: (label?: string) => { ok: true; entry: SavedEntry } | { ok: false; error: string };
  renameSavedEntry: (id: string, label: string) => void;
  deleteSavedEntry: (id: string) => void;
  loadSavedEntry: (id: string, targetMode: 'solve' | 'play') => void;

  // Input editor selection
  selectedSlot: { face: FaceKey; index: number };
  setSelectedSlot: (face: FaceKey, index: number) => void;
  setSlotElement: (face: FaceKey, index: number, elementId: string) => void;
  rotateSlot: (face: FaceKey, index: number, delta?: number) => void;
  setSlotRotation: (face: FaceKey, index: number, rot: QuarterTurn) => void;

  // Solver worker & playback timeline
  workerReady: boolean;
  isSolving: boolean;
  solveError: string | null;
  solution: SolveResult | null;
  historyStates: CubeState[]; // length = moves.length + 1
  stepIndex: number;
  isPlaying: boolean;
  playbackSpeed: number; // 0.25 .. 2.0
  pendingAnimation: PendingAnimation | null;
  lastScramble: MoveToken[];

  // Actions
  initWorker: () => void;
  scrambleCube: (len?: number) => void;
  demoCenterTwistCase: () => void;
  resetToSolved: () => void;
  solveCurrent: (fromState?: CubeState, autoGoSolve?: boolean) => void;
  stepForward: () => void;
  stepBack: () => void;
  jumpToStep: (idx: number) => void;
  setPlaying: (playing: boolean) => void;
  setPlaybackSpeed: (speed: number) => void;
  completePendingAnimation: () => void;
  applyManualMove: (move: MoveToken | string) => void;
  queueManualMove: (move: MoveToken | string) => void;
  queueLogicalPlayMove: (move: MoveToken | string) => void;
  undoManualMove: () => void;
  redoManualMove: () => void;
  clearManualHistory: () => void;
  resetTimer: () => void;
  startPlayFromCurrent: () => void;
  solveFromPlay: () => void;
  loadTutorialDemo: (opts: {
    moves: string[];
    setupInverse?: boolean;
    centerTwist?: Partial<Record<FaceKey, QuarterTurn>>;
    goPlay?: boolean;
  }) => void;
}

let workerInstance: Worker | null = null;
let reqCounter = 1;
let hintReqCounter = 1;
let animCounter = 1;

const SETTINGS_STORAGE_KEY = 'chemicube-settings-v1';

interface SavedSettings {
  algKeybinds?: Partial<Record<AlgSlotKey, string>>;
  actionKeybinds?: Partial<Record<MoveActionId, string>>;
  invertArrowX?: boolean;
  invertArrowY?: boolean;
}

function loadSavedSettings(): {
  algKeybinds: Record<AlgSlotKey, string>;
  actionKeybinds: Record<MoveActionId, string>;
  invertArrowX: boolean;
  invertArrowY: boolean;
} {
  try {
    const raw = typeof window !== 'undefined' ? window.localStorage.getItem(SETTINGS_STORAGE_KEY) : null;
    if (!raw) {
      return {
        algKeybinds: { ...DEFAULT_ALG_KEYBINDS },
        actionKeybinds: { ...DEFAULT_ACTION_KEYBINDS },
        invertArrowX: false,
        invertArrowY: false,
      };
    }
    const parsed = JSON.parse(raw) as SavedSettings;
    return {
      algKeybinds: { ...DEFAULT_ALG_KEYBINDS, ...(parsed.algKeybinds ?? {}) },
      actionKeybinds: { ...DEFAULT_ACTION_KEYBINDS, ...(parsed.actionKeybinds ?? {}) },
      invertArrowX: !!parsed.invertArrowX,
      invertArrowY: !!parsed.invertArrowY,
    };
  } catch {
    return {
      algKeybinds: { ...DEFAULT_ALG_KEYBINDS },
      actionKeybinds: { ...DEFAULT_ACTION_KEYBINDS },
      invertArrowX: false,
      invertArrowY: false,
    };
  }
}

function persistSettings(state: {
  algKeybinds: Record<AlgSlotKey, string>;
  actionKeybinds: Record<MoveActionId, string>;
  invertArrowX: boolean;
  invertArrowY: boolean;
}) {
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

const initialAccount = typeof window !== 'undefined' ? getActiveSessionAccount() : null;
const initialActiveLoadout = initialAccount
  ? initialAccount.keybindLoadouts.find((l) => l.id === initialAccount.activeLoadoutId) ??
    initialAccount.keybindLoadouts[0] ??
    null
  : null;
const guestSettings = loadSavedSettings();
const initialSettings = initialActiveLoadout
  ? {
      algKeybinds: { ...DEFAULT_ALG_KEYBINDS, ...initialActiveLoadout.algKeybinds },
      actionKeybinds: { ...DEFAULT_ACTION_KEYBINDS, ...initialActiveLoadout.actionKeybinds },
      invertArrowX: !!initialActiveLoadout.invertArrowX,
      invertArrowY: !!initialActiveLoadout.invertArrowY,
    }
  : guestSettings;

function syncKeybindsToAccountOrGuest(
  account: PublicAccountSummary | null,
  settings: {
    algKeybinds: Record<AlgSlotKey, string>;
    actionKeybinds: Record<MoveActionId, string>;
    invertArrowX: boolean;
    invertArrowY: boolean;
  }
): PublicAccountSummary | null {
  if (!account) {
    persistSettings(settings);
    return null;
  }
  const updated = updateAccountData(account.id, (acc) => {
    const targetId = acc.activeLoadoutId || acc.keybindLoadouts[0]?.id;
    const keybindLoadouts: KeybindLoadout[] = acc.keybindLoadouts.map((l) =>
      l.id === targetId
        ? {
            ...l,
            algKeybinds: { ...settings.algKeybinds },
            actionKeybinds: { ...settings.actionKeybinds },
            invertArrowX: settings.invertArrowX,
            invertArrowY: settings.invertArrowY,
            updatedAt: Date.now(),
          }
        : l
    );
    return { ...acc, keybindLoadouts };
  });
  return updated ?? account;
}

function getLoadoutKeybinds(loadout: KeybindLoadout) {
  return {
    algKeybinds: { ...DEFAULT_ALG_KEYBINDS, ...loadout.algKeybinds },
    actionKeybinds: { ...DEFAULT_ACTION_KEYBINDS, ...loadout.actionKeybinds },
    invertArrowX: !!loadout.invertArrowX,
    invertArrowY: !!loadout.invertArrowY,
  };
}

const defaultEdition = EDITION_BY_ID['tiktok-cosmic'];
const defaultNet = FACE_NET_PROFILES[defaultEdition.defaultNetId];
const initialSolved = createSolvedState(defaultNet);
const INITIAL_SCRAMBLE = generateScramble(16, 20250108);
const initialInput = applyMoves(initialSolved, INITIAL_SCRAMBLE);

function dequeueNextManualAnimation(
  get: () => CubeStore,
  set: (partial: Partial<CubeStore>) => void
) {
  const { manualQueue, pendingAnimation, displayState } = get();
  if (pendingAnimation || manualQueue.length === 0) return;

  const [nextItem, ...rest] = manualQueue;
  const nextState = applyMove(displayState, nextItem.move);
  set({
    manualQueue: rest,
    pendingAnimation: {
      id: ++animCounter,
      move: nextItem.move,
      direction: 1,
      targetIndex: get().stepIndex,
      source: 'manual',
      nextState,
      isUndo: nextItem.isUndo,
      isRedo: nextItem.isRedo,
      showArrow: false,
    },
  });
}

export const useCubeStore = create<CubeStore>((set, get) => ({
  mode: 'solve',
  setMode: (mode) => {
    const prevMode = get().mode;
    set({ mode, isPlaying: false, manualQueue: [] });

    if (mode === 'input') {
      const { displayState, inputState } = get();
      const base = prevMode === 'play' ? displayState : inputState;
      set({
        inputState: cloneCubeState(base),
        displayState: cloneCubeState(base),
        validation: validateCubeState(base, get().solvedState),
        pendingAnimation: null,
      });
    } else if (mode === 'play') {
      // Carry over the exact currently viewed 3D state into Free Play
      const { displayState } = get();
      set({
        inputState: cloneCubeState(displayState),
        displayState: cloneCubeState(displayState),
        pendingAnimation: null,
        manualQueue: [],
        manualSolvedBanner: false,
      });
    } else if (mode === 'solve') {
      if (prevMode === 'play') {
        const { displayState, solvedState } = get();
        set({
          inputState: cloneCubeState(displayState),
          displayState: cloneCubeState(displayState),
          validation: validateCubeState(displayState, solvedState),
          pendingAnimation: null,
        });
      } else if (get().historyStates.length > 0) {
        const { historyStates, stepIndex, inputState } = get();
        set({
          displayState: cloneCubeState(historyStates[stepIndex] ?? inputState),
          pendingAnimation: null,
        });
      }
    } else {
      set({ pendingAnimation: null });
    }
  },

  editionId: defaultEdition.id,
  setEdition: (id, syncNet = false) => {
    const preset = EDITION_BY_ID[id];
    if (syncNet) {
      const net = FACE_NET_PROFILES[preset.defaultNetId];
      const solved = createSolvedState(net);
      set({
        editionId: id,
        netProfile: net,
        solvedState: solved,
        inputState: cloneCubeState(solved),
        displayState: cloneCubeState(solved),
        validation: validateCubeState(solved, solved),
        solution: null,
        historyStates: [cloneCubeState(solved)],
        stepIndex: 0,
        isPlaying: false,
        pendingAnimation: null,
        manualQueue: [],
        manualHistory: [],
        manualRedoStack: [],
        manualMoveCount: 0,
        timerRunning: false,
        timerStartedAt: null,
        timerElapsedMs: 0,
        manualSolvedBanner: false,
      });
    } else {
      set({ editionId: id });
    }
  },

  netProfile: defaultNet,
  setNetProfileId: (id) => {
    const net = structuredClone(FACE_NET_PROFILES[id]);
    const solved = createSolvedState(net);
    set({
      netProfile: net,
      solvedState: solved,
      inputState: cloneCubeState(solved),
      displayState: cloneCubeState(solved),
      validation: validateCubeState(solved, solved),
      solution: null,
      historyStates: [cloneCubeState(solved)],
      stepIndex: 0,
      isPlaying: false,
      pendingAnimation: null,
      manualQueue: [],
      manualHistory: [],
      manualRedoStack: [],
      manualMoveCount: 0,
      timerRunning: false,
      timerStartedAt: null,
      timerElapsedMs: 0,
      manualSolvedBanner: false,
    });
  },

  updateFaceAssignment: (face, rot) => {
    const prev = get().netProfile;
    const next: FaceNetProfile = {
      ...prev,
      id: 'custom',
      name: 'Custom Calibrated Net',
      shortName: 'Custom Net',
      faces: {
        ...prev.faces,
        [face]: { ...prev.faces[face], solvedRotation: rot },
      },
    };
    const solved = createSolvedState(next);
    set({
      netProfile: next,
      solvedState: solved,
      inputState: cloneCubeState(solved),
      displayState: cloneCubeState(solved),
      validation: validateCubeState(solved, solved),
      solution: null,
      historyStates: [cloneCubeState(solved)],
      stepIndex: 0,
      isPlaying: false,
      pendingAnimation: null,
      manualQueue: [],
      manualHistory: [],
      manualRedoStack: [],
    });
  },

  swapFaceAssignments: (a, b) => {
    const prev = get().netProfile;
    const next: FaceNetProfile = {
      ...prev,
      id: 'custom',
      name: 'Custom Calibrated Net',
      shortName: 'Custom Net',
      faces: {
        ...prev.faces,
        [a]: { ...prev.faces[b] },
        [b]: { ...prev.faces[a] },
      },
    };
    const solved = createSolvedState(next);
    set({
      netProfile: next,
      solvedState: solved,
      inputState: cloneCubeState(solved),
      displayState: cloneCubeState(solved),
      validation: validateCubeState(solved, solved),
      solution: null,
      historyStates: [cloneCubeState(solved)],
      stepIndex: 0,
      isPlaying: false,
      pendingAnimation: null,
      manualQueue: [],
      manualHistory: [],
      manualRedoStack: [],
    });
  },

  resetCustomNet: () => {
    const preset = EDITION_BY_ID[get().editionId];
    get().setNetProfileId(preset.defaultNetId);
  },

  solverMode: 'optimal',
  setSolverMode: (solverMode) => {
    set({ solverMode });
    const { inputState, validation } = get();
    if (validation.valid) {
      get().solveCurrent(inputState, false);
    }
  },

  showCenterArrows: true,
  showTwistRings: true,
  showFaceBorders: true,
  showOrientationTicks: true,
  show2DMiniNet: false,
  highContrastGlow: false,
  toggleViewOption: (key) => set((s) => ({ [key]: !s[key] })),

  renderEngine: 'procedural',
  setRenderEngine: (renderEngine) => set({ renderEngine }),
  glbInfo: null,
  setGlbInfo: (glbInfo) => set({ glbInfo }),

  solvedState: initialSolved,
  inputState: initialInput,
  displayState: cloneCubeState(initialInput),
  validation: validateCubeState(initialInput, initialSolved),

  manualQueue: [],
  manualHistory: [],
  manualRedoStack: [],
  manualMoveCount: 0,
  timerRunning: false,
  timerStartedAt: null,
  timerElapsedMs: 0,
  manualSolvedBanner: false,
  dragTurnEnabled: true,
  setDragTurnEnabled: (dragTurnEnabled) => set({ dragTurnEnabled }),
  playTier: 'casual',
  setPlayTier: (playTier) =>
    set({
      playTier,
      hintMoves: [],
      hintError: null,
      hintLoading: false,
      hintTotalRemaining: 0,
      hintStage1Remaining: 0,
    }),
  hintMoves: [],
  hintTotalRemaining: 0,
  hintStage1Remaining: 0,
  hintLoading: false,
  hintError: null,
  requestHint: () => {
    const { playTier, displayState, solvedState, pendingAnimation, manualQueue } = get();
    if (playTier !== 'casual') return;
    if (pendingAnimation || manualQueue.length > 0) return;
    if (isSupercubeSolved(displayState, solvedState)) {
      set({ hintMoves: [], hintTotalRemaining: 0, hintStage1Remaining: 0, hintError: null });
      return;
    }
    const validation = validateCubeState(displayState, solvedState);
    if (!validation.valid) {
      set({ hintError: 'Current cube state is invalid.', hintLoading: false });
      return;
    }
    if (!workerInstance) {
      get().initWorker();
    }
    const requestId = ++hintReqCounter;
    set({ hintLoading: true, hintError: null });
    workerInstance?.postMessage({
      type: 'HINT',
      requestId,
      state: displayState,
      solved: solvedState,
    } satisfies SolverWorkerRequest);
  },
  clearHint: () =>
    set({
      hintMoves: [],
      hintTotalRemaining: 0,
      hintStage1Remaining: 0,
      hintLoading: false,
      hintError: null,
    }),
  playBaseFace: null,
  setPlayBaseFace: (playBaseFace, recenter = true) =>
    set((s) => ({
      playBaseFace,
      cameraRecenterNonce: recenter ? s.cameraRecenterNonce + 1 : s.cameraRecenterNonce,
    })),
  orientationFrame: WORLD_FRAME,
  setOrientationFrame: (orientationFrame) => set({ orientationFrame }),
  cameraRecenterNonce: 0,
  recenterPlayCamera: () => set((s) => ({ cameraRecenterNonce: s.cameraRecenterNonce + 1 })),

  algKeybinds: initialSettings.algKeybinds,
  actionKeybinds: initialSettings.actionKeybinds,
  invertArrowX: initialSettings.invertArrowX,
  invertArrowY: initialSettings.invertArrowY,
  setAlgKeybind: (slot, algId) =>
    set((s) => {
      const algKeybinds = { ...s.algKeybinds, [slot]: algId };
      const account = syncKeybindsToAccountOrGuest(s.account, {
        algKeybinds,
        actionKeybinds: s.actionKeybinds,
        invertArrowX: s.invertArrowX,
        invertArrowY: s.invertArrowY,
      });
      return { algKeybinds, account };
    }),
  setActionKeybind: (action, key) =>
    set((s) => {
      const actionKeybinds = { ...s.actionKeybinds, [action]: key };
      const account = syncKeybindsToAccountOrGuest(s.account, {
        algKeybinds: s.algKeybinds,
        actionKeybinds,
        invertArrowX: s.invertArrowX,
        invertArrowY: s.invertArrowY,
      });
      return { actionKeybinds, account };
    }),
  toggleInvertArrowX: () =>
    set((s) => {
      const invertArrowX = !s.invertArrowX;
      const account = syncKeybindsToAccountOrGuest(s.account, {
        algKeybinds: s.algKeybinds,
        actionKeybinds: s.actionKeybinds,
        invertArrowX,
        invertArrowY: s.invertArrowY,
      });
      return { invertArrowX, account };
    }),
  toggleInvertArrowY: () =>
    set((s) => {
      const invertArrowY = !s.invertArrowY;
      const account = syncKeybindsToAccountOrGuest(s.account, {
        algKeybinds: s.algKeybinds,
        actionKeybinds: s.actionKeybinds,
        invertArrowX: s.invertArrowX,
        invertArrowY,
      });
      return { invertArrowY, account };
    }),
  resetKeybinds: () =>
    set((s) => {
      const next = {
        algKeybinds: { ...DEFAULT_ALG_KEYBINDS },
        actionKeybinds: { ...DEFAULT_ACTION_KEYBINDS },
        invertArrowX: false,
        invertArrowY: false,
      };
      const account = syncKeybindsToAccountOrGuest(s.account, next);
      return { ...next, account };
    }),

  account: initialAccount,
  signUpAccount: async ({ username, displayName, password }) => {
    const s = get();
    const res = await createLocalAccount({
      username,
      displayName,
      password,
      seedCurrent: {
        algKeybinds: s.algKeybinds,
        actionKeybinds: s.actionKeybinds,
        invertArrowX: s.invertArrowX,
        invertArrowY: s.invertArrowY,
      },
    });
    if (!res.ok) return res;
    const active =
      res.account.keybindLoadouts.find((l) => l.id === res.account.activeLoadoutId) ??
      res.account.keybindLoadouts[0];
    set({
      account: res.account,
      ...(active ? getLoadoutKeybinds(active) : {}),
    });
    return { ok: true };
  },
  signIn: async (username, password) => {
    const res = await signInAccount(username, password);
    if (!res.ok) return res;
    const active =
      res.account.keybindLoadouts.find((l) => l.id === res.account.activeLoadoutId) ??
      res.account.keybindLoadouts[0];
    set({
      account: res.account,
      ...(active ? getLoadoutKeybinds(active) : {}),
    });
    return { ok: true };
  },
  signOut: () => {
    signOutAccount();
    const restored = loadSavedSettings();
    set({
      account: null,
      ...restored,
    });
  },
  deleteCurrentAccount: () => {
    const acc = get().account;
    if (!acc) return;
    deleteAccountById(acc.id);
    const restored = loadSavedSettings();
    set({
      account: null,
      ...restored,
    });
  },
  exportCurrentAccount: () => {
    const acc = get().account;
    if (!acc) return null;
    return exportAccountJson(acc);
  },
  importAccountBackup: (rawJson) => {
    const acc = get().account;
    if (!acc) return { ok: false, error: 'Sign in first to import a backup.' };
    const res = importIntoAccount(acc.id, rawJson);
    if (!res.ok) return res;
    const active =
      res.account.keybindLoadouts.find((l) => l.id === res.account.activeLoadoutId) ??
      res.account.keybindLoadouts[0];
    set({
      account: res.account,
      ...(active ? getLoadoutKeybinds(active) : {}),
    });
    return { ok: true };
  },
  createLoadout: (template, name) => {
    const s = get();
    if (!s.account) return;
    const trimmed =
      name.trim() ||
      (template === 'roux'
        ? 'Roux Loadout'
        : template === 'cfop'
        ? 'CFOP Loadout'
        : 'Custom Loadout');
    const newLoadout = makeLoadoutTemplate(template, trimmed, {
      algKeybinds: s.algKeybinds,
      actionKeybinds: s.actionKeybinds,
      invertArrowX: s.invertArrowX,
      invertArrowY: s.invertArrowY,
    });
    const updated = updateAccountData(s.account.id, (acc) => ({
      ...acc,
      activeLoadoutId: newLoadout.id,
      keybindLoadouts: [...acc.keybindLoadouts, newLoadout],
    }));
    if (!updated) return;
    set({
      account: updated,
      ...getLoadoutKeybinds(newLoadout),
    });
  },
  activateLoadout: (id) => {
    const acc = get().account;
    if (!acc) return;
    const target = acc.keybindLoadouts.find((l) => l.id === id);
    if (!target) return;
    const updated = updateAccountData(acc.id, (a) => ({
      ...a,
      activeLoadoutId: id,
    }));
    if (!updated) return;
    set({
      account: updated,
      ...getLoadoutKeybinds(target),
    });
  },
  renameLoadout: (id, name) => {
    const acc = get().account;
    const trimmed = name.trim();
    if (!acc || !trimmed) return;
    const updated = updateAccountData(acc.id, (a) => ({
      ...a,
      keybindLoadouts: a.keybindLoadouts.map((l) =>
        l.id === id ? { ...l, name: trimmed, updatedAt: Date.now() } : l
      ),
    }));
    if (updated) set({ account: updated });
  },
  duplicateLoadout: (id) => {
    const acc = get().account;
    if (!acc) return;
    const src = acc.keybindLoadouts.find((l) => l.id === id);
    if (!src) return;
    const copy = makeLoadoutTemplate('current', `${src.name} (Copy)`, {
      algKeybinds: src.algKeybinds,
      actionKeybinds: src.actionKeybinds,
      invertArrowX: src.invertArrowX,
      invertArrowY: src.invertArrowY,
    });
    copy.methodTag = src.methodTag;
    const updated = updateAccountData(acc.id, (a) => ({
      ...a,
      activeLoadoutId: copy.id,
      keybindLoadouts: [...a.keybindLoadouts, copy],
    }));
    if (!updated) return;
    set({
      account: updated,
      ...getLoadoutKeybinds(copy),
    });
  },
  deleteLoadout: (id) => {
    const acc = get().account;
    if (!acc || acc.keybindLoadouts.length <= 1) return;
    const updated = updateAccountData(acc.id, (a) => {
      const remaining = a.keybindLoadouts.filter((l) => l.id !== id);
      const activeLoadoutId =
        a.activeLoadoutId === id ? remaining[0].id : a.activeLoadoutId;
      return { ...a, keybindLoadouts: remaining, activeLoadoutId };
    });
    if (!updated) return;
    const active =
      updated.keybindLoadouts.find((l) => l.id === updated.activeLoadoutId) ??
      updated.keybindLoadouts[0];
    set({
      account: updated,
      ...(active ? getLoadoutKeybinds(active) : {}),
    });
  },
  saveCurrentSolve: (label) => {
    const s = get();
    if (!s.account) return { ok: false, error: 'Sign in inside Settings to save solves.' };

    const isPlay = s.mode === 'play';
    let moves: MoveToken[] = [];
    let initialState: CubeState;
    let timeMs: number | undefined;

    if (isPlay) {
      moves = [...s.manualHistory];
      if (moves.length === 0) {
        return { ok: false, error: 'Make at least one move before saving a solve.' };
      }
      initialState = applyMoves(s.displayState, invertAlg(moves));
      timeMs =
        s.timerRunning && s.timerStartedAt !== null
          ? Math.max(0, Date.now() - s.timerStartedAt)
          : s.timerElapsedMs;
    } else if (s.solution) {
      moves = [...s.solution.moves];
      initialState = cloneCubeState(s.inputState);
      timeMs = s.solution.solveTimeMs;
    } else {
      return { ok: false, error: 'No active solve to save yet.' };
    }

    const defaultLabel = isPlay
      ? `${isSupercubeSolved(s.displayState, s.solvedState) ? 'Solve' : 'Practice Run'} (${moves.length}m)`
      : `Solver Path (${moves.length}m)`;

    const entry = createSavedEntry({
      type: 'solve',
      label: label?.trim() || defaultLabel,
      editionId: s.editionId,
      netProfileId: s.netProfile.id,
      sourceMode: isPlay ? 'play' : 'solve',
      playTier: isPlay ? s.playTier : undefined,
      baseFace: isPlay ? s.playBaseFace : null,
      timeMs,
      moveCount: moves.length,
      moves,
      initialState,
    });

    const updated = updateAccountData(s.account.id, (a) => ({
      ...a,
      savedEntries: [entry, ...a.savedEntries],
    }));
    if (!updated) return { ok: false, error: 'Failed to save solve.' };
    set({ account: updated });
    return { ok: true, entry };
  },
  saveCurrentScramble: (label) => {
    const s = get();
    if (!s.account) return { ok: false, error: 'Sign in inside Settings to save scrambles.' };
    const isPlay = s.mode === 'play';
    const initialState = cloneCubeState(isPlay ? s.displayState : s.inputState);
    const moves = [...s.lastScramble];
    const entry = createSavedEntry({
      type: 'scramble',
      label:
        label?.trim() ||
        (moves.length > 0 ? `Scramble (${moves.length}m)` : 'Saved Cube State'),
      editionId: s.editionId,
      netProfileId: s.netProfile.id,
      sourceMode: isPlay ? 'play' : 'solve',
      baseFace: isPlay ? s.playBaseFace : null,
      moveCount: moves.length,
      moves,
      initialState,
    });
    const updated = updateAccountData(s.account.id, (a) => ({
      ...a,
      savedEntries: [entry, ...a.savedEntries],
    }));
    if (!updated) return { ok: false, error: 'Failed to save scramble.' };
    set({ account: updated });
    return { ok: true, entry };
  },
  renameSavedEntry: (id, label) => {
    const acc = get().account;
    const trimmed = label.trim();
    if (!acc || !trimmed) return;
    const updated = updateAccountData(acc.id, (a) => ({
      ...a,
      savedEntries: a.savedEntries.map((e) => (e.id === id ? { ...e, label: trimmed } : e)),
    }));
    if (updated) set({ account: updated });
  },
  deleteSavedEntry: (id) => {
    const acc = get().account;
    if (!acc) return;
    const updated = updateAccountData(acc.id, (a) => ({
      ...a,
      savedEntries: a.savedEntries.filter((e) => e.id !== id),
    }));
    if (updated) set({ account: updated });
  },
  loadSavedEntry: (id, targetMode) => {
    const s = get();
    if (!s.account) return;
    const entry = s.account.savedEntries.find((e) => e.id === id);
    if (!entry) return;

    const netKey =
      entry.netProfileId === 'aliexpress-render' || entry.netProfileId === 'tiktok-physical'
        ? entry.netProfileId
        : EDITION_BY_ID[entry.editionId]?.defaultNetId ?? 'tiktok-physical';
    const net = structuredClone(FACE_NET_PROFILES[netKey]);
    const solved = createSolvedState(net);
    const loadedState = cloneCubeState(entry.initialState);
    const validation = validateCubeState(loadedState, solved);

    set({
      mode: targetMode,
      editionId: EDITION_BY_ID[entry.editionId] ? entry.editionId : s.editionId,
      netProfile: net,
      solvedState: solved,
      inputState: loadedState,
      displayState: cloneCubeState(loadedState),
      validation,
      lastScramble: entry.type === 'scramble' ? [...entry.moves] : [],
      solution: null,
      historyStates: [cloneCubeState(loadedState)],
      stepIndex: 0,
      isPlaying: false,
      pendingAnimation: null,
      solveError: null,
      manualQueue: [],
      manualHistory: [],
      manualRedoStack: [],
      manualMoveCount: 0,
      timerRunning: false,
      timerStartedAt: null,
      timerElapsedMs: 0,
      manualSolvedBanner: false,
      hintMoves: [],
      hintTotalRemaining: 0,
      hintStage1Remaining: 0,
      hintError: null,
      ...(targetMode === 'play' && entry.baseFace !== undefined ? { playBaseFace: entry.baseFace } : {}),
    });

    if (targetMode === 'solve' && validation.valid) {
      get().solveCurrent(loadedState, true);
    }
  },

  selectedSlot: { face: 'F', index: 4 },
  setSelectedSlot: (face, index) => set({ selectedSlot: { face, index } }),

  setSlotElement: (face, index, elementId) => {
    const next = cloneCubeState(get().inputState);
    next.stickers[face][index] = {
      ...next.stickers[face][index],
      elementId,
    };
    const validation = validateCubeState(next, get().solvedState);
    set({
      inputState: next,
      displayState: cloneCubeState(next),
      validation,
      solution: null,
      historyStates: [cloneCubeState(next)],
      stepIndex: 0,
      isPlaying: false,
      pendingAnimation: null,
    });
  },

  rotateSlot: (face, index, delta = 1) => {
    const next = cloneCubeState(get().inputState);
    const cur = next.stickers[face][index];
    next.stickers[face][index] = {
      ...cur,
      rot: (((cur.rot + delta) % 4) + 4) % 4 as QuarterTurn,
    };
    const validation = validateCubeState(next, get().solvedState);
    set({
      inputState: next,
      displayState: cloneCubeState(next),
      validation,
      solution: null,
      historyStates: [cloneCubeState(next)],
      stepIndex: 0,
      isPlaying: false,
      pendingAnimation: null,
    });
  },

  setSlotRotation: (face, index, rot) => {
    const next = cloneCubeState(get().inputState);
    next.stickers[face][index] = {
      ...next.stickers[face][index],
      rot,
    };
    const validation = validateCubeState(next, get().solvedState);
    set({
      inputState: next,
      displayState: cloneCubeState(next),
      validation,
      solution: null,
      historyStates: [cloneCubeState(next)],
      stepIndex: 0,
      isPlaying: false,
      pendingAnimation: null,
    });
  },

  workerReady: false,
  isSolving: false,
  solveError: null,
  solution: null,
  historyStates: [cloneCubeState(initialInput)],
  stepIndex: 0,
  isPlaying: false,
  playbackSpeed: 1.0,
  pendingAnimation: null,
  lastScramble: INITIAL_SCRAMBLE,

  initWorker: () => {
    if (workerInstance) return;
    workerInstance = new Worker(
      new URL('../engine/solverWorker.ts', import.meta.url),
      { type: 'module' }
    );
    workerInstance.onmessage = (e: MessageEvent<SolverWorkerResponse>) => {
      const msg = e.data;
      if (msg.type === 'READY') {
        set({ workerReady: true });
        const { inputState, validation, mode } = get();
        if (mode === 'solve' && validation.valid && !get().solution) {
          get().solveCurrent(inputState, false);
        }
      } else if (msg.type === 'SOLVED') {
        if (msg.requestId !== reqCounter) return;
        const { inputState } = get();
        const history: CubeState[] = [cloneCubeState(inputState)];
        let cur = inputState;
        for (const mv of msg.result.moves) {
          cur = applyMove(cur, mv);
          history.push(cloneCubeState(cur));
        }
        set({
          solution: msg.result,
          historyStates: history,
          stepIndex: 0,
          displayState: cloneCubeState(inputState),
          isSolving: false,
          solveError: null,
          pendingAnimation: null,
          isPlaying: false,
        });
      } else if (msg.type === 'HINT_READY') {
        if (msg.requestId !== hintReqCounter) return;
        set({
          hintMoves: msg.result.moves.slice(0, 3),
          hintTotalRemaining: msg.result.moves.length,
          hintStage1Remaining: msg.result.stage1Moves.length,
          hintLoading: false,
          hintError: null,
        });
      } else if (msg.type === 'ERROR') {
        set({ isSolving: false, hintLoading: false, solveError: msg.error });
      }
    };
    workerInstance.postMessage({ type: 'INIT' } satisfies SolverWorkerRequest);
  },

  scrambleCube: (len = 18) => {
    const { solvedState, mode } = get();
    const scramble = generateScramble(len);
    const next = applyMoves(solvedState, scramble);
    const validation = validateCubeState(next, solvedState);
    set({
      inputState: next,
      displayState: cloneCubeState(next),
      lastScramble: scramble,
      validation,
      solution: null,
      historyStates: [cloneCubeState(next)],
      stepIndex: 0,
      isPlaying: false,
      pendingAnimation: null,
      manualQueue: [],
      manualHistory: [],
      manualRedoStack: [],
      manualMoveCount: 0,
      timerRunning: false,
      timerStartedAt: null,
      timerElapsedMs: 0,
      manualSolvedBanner: false,
      hintMoves: [],
      hintTotalRemaining: 0,
      hintStage1Remaining: 0,
      hintError: null,
    });
    if (mode === 'solve' && get().workerReady) {
      get().solveCurrent(next, false);
    }
  },

  demoCenterTwistCase: () => {
    const { solvedState } = get();
    const twisted = cloneCubeState(solvedState);
    twisted.stickers.F[4].rot = ((twisted.stickers.F[4].rot + 1) % 4) as QuarterTurn;
    twisted.stickers.U[4].rot = ((twisted.stickers.U[4].rot + 3) % 4) as QuarterTurn;
    twisted.stickers.L[4].rot = ((twisted.stickers.L[4].rot + 2) % 4) as QuarterTurn;
    twisted.stickers.R[4].rot = ((twisted.stickers.R[4].rot + 2) % 4) as QuarterTurn;
    const validation = validateCubeState(twisted, solvedState);
    set({
      mode: 'solve',
      inputState: twisted,
      displayState: cloneCubeState(twisted),
      lastScramble: [],
      validation,
      solution: null,
      historyStates: [cloneCubeState(twisted)],
      stepIndex: 0,
      isPlaying: false,
      pendingAnimation: null,
      manualQueue: [],
      manualHistory: [],
      manualRedoStack: [],
      manualSolvedBanner: false,
    });
    if (get().workerReady) {
      get().solveCurrent(twisted, false);
    }
  },

  resetToSolved: () => {
    const { solvedState } = get();
    set({
      inputState: cloneCubeState(solvedState),
      displayState: cloneCubeState(solvedState),
      lastScramble: [],
      validation: validateCubeState(solvedState, solvedState),
      solution: null,
      historyStates: [cloneCubeState(solvedState)],
      stepIndex: 0,
      isPlaying: false,
      pendingAnimation: null,
      solveError: null,
      manualQueue: [],
      manualHistory: [],
      manualRedoStack: [],
      manualMoveCount: 0,
      timerRunning: false,
      timerStartedAt: null,
      timerElapsedMs: 0,
      manualSolvedBanner: false,
      hintMoves: [],
      hintTotalRemaining: 0,
      hintStage1Remaining: 0,
      hintError: null,
    });
  },

  solveCurrent: (fromState, autoGoSolve = true) => {
    const target = fromState ?? get().inputState;
    const { solvedState, solverMode } = get();
    const validation = validateCubeState(target, solvedState);
    set({ validation });
    if (!validation.valid) {
      set({ solveError: 'Fix validation errors before solving.' });
      return;
    }
    if (!workerInstance) {
      get().initWorker();
    }
    if (autoGoSolve) set({ mode: 'solve' });
    set({
      isSolving: true,
      solveError: null,
      isPlaying: false,
      pendingAnimation: null,
      manualQueue: [],
    });
    const requestId = ++reqCounter;
    workerInstance?.postMessage({
      type: 'SOLVE',
      requestId,
      state: target,
      solved: solvedState,
      mode: solverMode,
    } satisfies SolverWorkerRequest);
  },

  stepForward: () => {
    const { solution, stepIndex, pendingAnimation } = get();
    if (!solution || pendingAnimation) return;
    if (stepIndex >= solution.moves.length) {
      set({ isPlaying: false });
      return;
    }
    const mv = solution.moves[stepIndex];
    set({
      pendingAnimation: {
        id: ++animCounter,
        move: mv,
        direction: 1,
        targetIndex: stepIndex + 1,
        source: 'solve',
        showArrow: true,
      },
    });
  },

  stepBack: () => {
    const { solution, stepIndex, pendingAnimation } = get();
    if (!solution || pendingAnimation) return;
    if (stepIndex <= 0) return;
    const mv = solution.moves[stepIndex - 1];
    set({
      isPlaying: false,
      pendingAnimation: {
        id: ++animCounter,
        move: mv,
        direction: -1,
        targetIndex: stepIndex - 1,
        source: 'solve',
        showArrow: true,
      },
    });
  },

  jumpToStep: (idx) => {
    const { historyStates } = get();
    if (historyStates.length === 0) return;
    const clamped = Math.max(0, Math.min(historyStates.length - 1, idx));
    set({
      stepIndex: clamped,
      displayState: cloneCubeState(historyStates[clamped]),
      isPlaying: false,
      pendingAnimation: null,
    });
  },

  setPlaying: (playing) => {
    const { solution, stepIndex } = get();
    if (!solution || solution.moves.length === 0) {
      set({ isPlaying: false });
      return;
    }
    if (playing && stepIndex >= solution.moves.length) {
      set({
        stepIndex: 0,
        displayState: cloneCubeState(get().historyStates[0]),
        isPlaying: true,
      });
      return;
    }
    set({ isPlaying: playing });
  },

  setPlaybackSpeed: (playbackSpeed) => set({ playbackSpeed }),

  completePendingAnimation: () => {
    const { pendingAnimation, historyStates, solution, solvedState } = get();
    if (!pendingAnimation) return;

    if (pendingAnimation.source === 'manual') {
      const nextState = pendingAnimation.nextState ?? applyMove(get().displayState, pendingAnimation.move);
      const validation = validateCubeState(nextState, solvedState);
      const solvedNow = isSupercubeSolved(nextState, solvedState);

      let nextHistory = get().manualHistory;
      let nextRedo = get().manualRedoStack;
      let nextCount = get().manualMoveCount;

      if (pendingAnimation.isUndo) {
        // Already popped when queued
        nextCount = Math.max(0, nextCount - 1);
      } else if (pendingAnimation.isRedo) {
        nextHistory = [...nextHistory, pendingAnimation.move];
        nextCount += 1;
      } else {
        nextHistory = [...nextHistory, pendingAnimation.move];
        nextRedo = [];
        nextCount += 1;
      }

      let { timerRunning, timerStartedAt, timerElapsedMs } = get();
      let manualSolvedBanner = false;

      if (solvedNow && nextCount > 0 && !pendingAnimation.isUndo) {
        if (timerRunning && timerStartedAt !== null) {
          timerElapsedMs = Date.now() - timerStartedAt;
        }
        timerRunning = false;
        timerStartedAt = null;
        manualSolvedBanner = true;
      }

      set({
        inputState: cloneCubeState(nextState),
        displayState: cloneCubeState(nextState),
        validation,
        solution: null,
        historyStates: [cloneCubeState(nextState)],
        stepIndex: 0,
        pendingAnimation: null,
        manualHistory: nextHistory,
        manualRedoStack: nextRedo,
        manualMoveCount: nextCount,
        timerRunning,
        timerStartedAt,
        timerElapsedMs,
        manualSolvedBanner,
      });

      // Immediately launch next queued manual turn for buttery rapid turning!
      dequeueNextManualAnimation(get, set);
      return;
    }

    const nextIdx = pendingAnimation.targetIndex;
    const nextState = historyStates[nextIdx] ?? get().displayState;
    const finished = solution ? nextIdx >= solution.moves.length : true;
    set({
      stepIndex: nextIdx,
      displayState: cloneCubeState(nextState),
      pendingAnimation: null,
      isPlaying: finished ? false : get().isPlaying,
    });
  },

  applyManualMove: (move) => {
    const token = typeof move === 'string' ? parseMove(move, 1) : move;
    const next = applyMove(get().displayState, token);
    const validation = validateCubeState(next, get().solvedState);
    set({
      inputState: next,
      displayState: cloneCubeState(next),
      validation,
      solution: null,
      historyStates: [cloneCubeState(next)],
      stepIndex: 0,
      isPlaying: false,
      pendingAnimation: null,
      manualHistory: [...get().manualHistory, token],
      manualRedoStack: [],
      manualMoveCount: get().manualMoveCount + 1,
    });
  },

  queueManualMove: (move) => {
    const token = typeof move === 'string' ? parseMove(move, 1) : move;
    const { timerRunning, timerStartedAt, manualQueue, solvedState, displayState } = get();
    const isCurrentlySolved = isSupercubeSolved(displayState, solvedState);

    // Prevent runaway queue spam while allowing full 14-move PLL / 12-move center algorithms
    if (manualQueue.length >= 24) return;

    // Start stopwatch automatically on first manual move when cube is scrambled
    let nextTimerRunning = timerRunning;
    let nextTimerStartedAt = timerStartedAt;
    if (!timerRunning && !isCurrentlySolved) {
      nextTimerRunning = true;
      nextTimerStartedAt = Date.now() - get().timerElapsedMs;
    }

    set({
      isPlaying: false,
      manualSolvedBanner: false,
      hintMoves: [],
      hintError: null,
      timerRunning: nextTimerRunning,
      timerStartedAt: nextTimerStartedAt,
      manualQueue: [...manualQueue, { move: token }],
    });

    dequeueNextManualAnimation(get, set);
  },

  queueLogicalPlayMove: (move) => {
    const { playBaseFace, orientationFrame } = get();
    const mapped = playBaseFace ? mapLogicalMove(move, orientationFrame) : move;
    get().queueManualMove(mapped);
  },

  undoManualMove: () => {
    const { manualHistory, manualRedoStack, manualQueue, pendingAnimation } = get();
    if (pendingAnimation || manualQueue.length > 0) return;
    if (manualHistory.length === 0) return;

    const last = manualHistory[manualHistory.length - 1];
    const inv = invertMove(last);
    set({
      manualHistory: manualHistory.slice(0, -1),
      manualRedoStack: [last, ...manualRedoStack],
      manualSolvedBanner: false,
      manualQueue: [{ move: inv, isUndo: true }],
    });
    dequeueNextManualAnimation(get, set);
  },

  redoManualMove: () => {
    const { manualRedoStack, manualQueue, pendingAnimation } = get();
    if (pendingAnimation || manualQueue.length > 0) return;
    if (manualRedoStack.length === 0) return;

    const [nextMove, ...rest] = manualRedoStack;
    set({
      manualRedoStack: rest,
      manualQueue: [{ move: nextMove, isRedo: true }],
    });
    dequeueNextManualAnimation(get, set);
  },

  clearManualHistory: () => {
    set({
      manualHistory: [],
      manualRedoStack: [],
      manualMoveCount: 0,
      timerRunning: false,
      timerStartedAt: null,
      timerElapsedMs: 0,
      manualSolvedBanner: false,
    });
  },

  resetTimer: () => {
    set({
      timerRunning: false,
      timerStartedAt: null,
      timerElapsedMs: 0,
      manualMoveCount: 0,
      manualSolvedBanner: false,
    });
  },

  startPlayFromCurrent: () => {
    const { displayState } = get();
    set({
      mode: 'play',
      isPlaying: false,
      pendingAnimation: null,
      manualQueue: [],
      inputState: cloneCubeState(displayState),
      displayState: cloneCubeState(displayState),
      manualSolvedBanner: false,
    });
  },

  solveFromPlay: () => {
    const { displayState, pendingAnimation, manualQueue } = get();
    if (pendingAnimation || manualQueue.length > 0) return;
    const snap = cloneCubeState(displayState);
    set({
      mode: 'solve',
      inputState: snap,
      displayState: cloneCubeState(snap),
    });
    get().solveCurrent(snap, true);
  },

  loadTutorialDemo: ({ moves, setupInverse = false, centerTwist, goPlay = false }) => {
    const { solvedState } = get();
    let start = cloneCubeState(solvedState);

    if (centerTwist) {
      for (const [fk, rot] of Object.entries(centerTwist)) {
        const f = fk as FaceKey;
        const r = rot ?? 0;
        start.stickers[f][4].rot = ((start.stickers[f][4].rot + r) % 4) as QuarterTurn;
      }
    } else if (setupInverse && moves.length > 0) {
      const tokens = parseAlg(moves.join(' '), 1);
      start = applyMoves(start, invertAlg(tokens));
    }

    const validation = validateCubeState(start, solvedState);
    set({
      inputState: cloneCubeState(start),
      displayState: cloneCubeState(start),
      validation,
      solution: null,
      historyStates: [cloneCubeState(start)],
      stepIndex: 0,
      isPlaying: false,
      pendingAnimation: null,
      manualQueue: [],
      manualHistory: [],
      manualRedoStack: [],
      manualMoveCount: 0,
      timerRunning: false,
      timerStartedAt: null,
      timerElapsedMs: 0,
      manualSolvedBanner: false,
      ...(goPlay ? { mode: 'play' as AppMode } : {}),
    });

    if (moves.length > 0) {
      const { playBaseFace } = get();
      // For tutorial demos, execute in canonical world frame so algorithms always demonstrate faithfully
      if (goPlay) {
        if (playBaseFace) {
          const baseKey = findFaceKeyForElementFace(start, playBaseFace);
          void baseKey;
        }
      } else {
        for (const m of moves) {
          get().queueManualMove(m);
        }
      }
    }
  },
}));
