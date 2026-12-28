import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  Check,
  Compass,
  Copy,
  Download,
  Gamepad2,
  Keyboard,
  Layers,
  LogIn,
  LogOut,
  Pencil,
  Plus,
  RotateCcw,
  Settings,
  Shuffle,
  Trash2,
  Upload,
  User,
  UserPlus,
  Wand2,
  X,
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

const CATEGORIES: ('All' | AlgCategory)[] = [
  'All',
  'Trigger / F2L',
  'OLL',
  'PLL',
  'Roux',
  'Center',
];

function formatDuration(ms?: number): string {
  if (ms === undefined || ms <= 0) return '—';
  const totalSec = ms / 1000;
  if (totalSec < 60) return `${totalSec.toFixed(totalSec < 1 ? 0 : 2)}s`;
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toFixed(2).padStart(5, '0')}`;
}

function formatDate(ts: number): string {
  try {
    return new Date(ts).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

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

  // Accounts, loadouts & saves
  const account = useCubeStore((s) => s.account);
  const signUpAccount = useCubeStore((s) => s.signUpAccount);
  const signIn = useCubeStore((s) => s.signIn);
  const signOut = useCubeStore((s) => s.signOut);
  const deleteCurrentAccount = useCubeStore((s) => s.deleteCurrentAccount);
  const exportCurrentAccount = useCubeStore((s) => s.exportCurrentAccount);
  const importAccountBackup = useCubeStore((s) => s.importAccountBackup);
  const createLoadout = useCubeStore((s) => s.createLoadout);
  const activateLoadout = useCubeStore((s) => s.activateLoadout);
  const renameLoadout = useCubeStore((s) => s.renameLoadout);
  const duplicateLoadout = useCubeStore((s) => s.duplicateLoadout);
  const deleteLoadout = useCubeStore((s) => s.deleteLoadout);
  const renameSavedEntry = useCubeStore((s) => s.renameSavedEntry);
  const deleteSavedEntry = useCubeStore((s) => s.deleteSavedEntry);
  const loadSavedEntry = useCubeStore((s) => s.loadSavedEntry);

  const [tab, setTab] = useState<'keybinds' | 'saves'>('keybinds');
  const [listeningAction, setListeningAction] = useState<MoveActionId | null>(null);
  const [algFilter, setAlgFilter] = useState<'All' | AlgCategory>('All');

  // Auth form state
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [confirmDeleteAcc, setConfirmDeleteAcc] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Loadout creation & renaming state
  const [newLoadoutName, setNewLoadoutName] = useState('');
  const [newLoadoutTemplate, setNewLoadoutTemplate] = useState<'cfop' | 'roux' | 'current'>('roux');
  const [editingLoadoutId, setEditingLoadoutId] = useState<string | null>(null);
  const [editingLoadoutName, setEditingLoadoutName] = useState('');

  // Saved entries filter & renaming state
  const [saveFilter, setSaveFilter] = useState<'all' | 'solve' | 'scramble'>('all');
  const [editingSaveId, setEditingSaveId] = useState<string | null>(null);
  const [editingSaveLabel, setEditingSaveLabel] = useState('');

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

  const filteredSaves = useMemo(() => {
    const list = account?.savedEntries ?? [];
    if (saveFilter === 'all') return list;
    return list.filter((e) => e.type === saveFilter);
  }, [account, saveFilter]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);
    setAuthBusy(true);
    try {
      const res =
        authMode === 'signup'
          ? await signUpAccount({ username, displayName, password })
          : await signIn(username, password);
      if (!res.ok) {
        setAuthError(res.error);
      } else {
        setUsername('');
        setDisplayName('');
        setPassword('');
        setAuthNotice(
          authMode === 'signup'
            ? 'Local account created with CFOP & Roux loadouts.'
            : 'Signed in and loaded your active keybind loadout.'
        );
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleExport = () => {
    const json = exportCurrentAccount();
    if (!json || !account) return;
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chemicube-${account.username}-backup.json`;
    a.click();
    URL.revokeObjectURL(url);
    setAuthNotice('Backup JSON exported.');
    setAuthError(null);
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const res = importAccountBackup(text);
      if (!res.ok) {
        setAuthError(res.error);
        setAuthNotice(null);
      } else {
        setAuthNotice('Backup imported successfully.');
        setAuthError(null);
      }
    } catch {
      setAuthError('Could not read the selected file.');
    }
  };

  const handleCreateLoadout = (e: FormEvent) => {
    e.preventDefault();
    createLoadout(newLoadoutTemplate, newLoadoutName);
    setNewLoadoutName('');
  };

  const activeLoadout = account
    ? account.keybindLoadouts.find((l) => l.id === account.activeLoadoutId) ??
      account.keybindLoadouts[0]
    : null;

  const initials = account
    ? (account.displayName || account.username).slice(0, 2).toUpperCase()
    : 'G';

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
              <h1 className="text-lg font-semibold text-slate-100">
                Settings, Account &amp; Keybinds
              </h1>
              <p className="text-xs text-slate-400">
                Manage your optional local account, keybind loadouts (CFOP / Roux / Custom), saved solves &amp; scrambles, and controls.
              </p>
            </div>
          </div>

          <button
            onClick={() => resetKeybinds()}
            className="px-3.5 py-2 rounded-xl bg-lab-panel hover:bg-lab-panelLight border border-lab-border text-xs font-medium text-slate-200 flex items-center gap-1.5 transition"
          >
            <RotateCcw className="w-3.5 h-3.5 text-cyan-300" />
            Reset Active Keybinds
          </button>
        </div>

        {/* Account Section */}
        <div className="rounded-2xl p-4 bg-lab-panel/92 border border-lab-border flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-full border flex items-center justify-center font-bold text-xs shrink-0 ${
                  account
                    ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200'
                    : 'bg-lab-bg border-lab-border text-slate-400'
                }`}
              >
                {account ? initials : <User className="w-4 h-4" />}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-semibold text-slate-100">
                    {account ? account.displayName : 'Guest Mode'}
                  </h2>
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                      account
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40'
                        : 'bg-lab-bg text-slate-400 border-lab-border'
                    }`}
                  >
                    {account ? `@${account.username}` : 'Not signed in'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  {account
                    ? `${account.keybindLoadouts.length} keybind loadout${
                        account.keybindLoadouts.length === 1 ? '' : 's'
                      } · ${account.savedEntries.length} saved item${
                        account.savedEntries.length === 1 ? '' : 's'
                      } · Stored locally in this browser (salted SHA-256).`
                    : 'Continue as Guest anytime, or create a free local browser account (salted SHA-256) to save solves, scrambles, and multiple keybind loadouts.'}
                </p>
              </div>
            </div>

            {account && (
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  onChange={handleImportFile}
                />
                <button
                  onClick={handleExport}
                  className="px-2.5 py-1.5 rounded-xl bg-lab-bg hover:bg-lab-panelLight border border-lab-border text-xs text-slate-200 flex items-center gap-1.5 transition"
                >
                  <Download className="w-3.5 h-3.5 text-cyan-300" />
                  Export JSON
                </button>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="px-2.5 py-1.5 rounded-xl bg-lab-bg hover:bg-lab-panelLight border border-lab-border text-xs text-slate-200 flex items-center gap-1.5 transition"
                >
                  <Upload className="w-3.5 h-3.5 text-cyan-300" />
                  Import JSON
                </button>
                <button
                  onClick={() => {
                    signOut();
                    setAuthNotice('Signed out. Returned to Guest mode.');
                    setAuthError(null);
                    setConfirmDeleteAcc(false);
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-lab-bg hover:bg-lab-panelLight border border-lab-border text-xs text-slate-200 flex items-center gap-1.5 transition"
                >
                  <LogOut className="w-3.5 h-3.5 text-amber-300" />
                  Sign Out
                </button>
                {!confirmDeleteAcc ? (
                  <button
                    onClick={() => setConfirmDeleteAcc(true)}
                    className="px-2.5 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/35 text-xs text-rose-300 flex items-center gap-1.5 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => {
                        deleteCurrentAccount();
                        setConfirmDeleteAcc(false);
                        setAuthNotice('Local account deleted.');
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-rose-500 text-white text-xs font-semibold transition"
                    >
                      Confirm Delete
                    </button>
                    <button
                      onClick={() => setConfirmDeleteAcc(false)}
                      className="p-1.5 rounded-xl bg-lab-bg border border-lab-border text-slate-300"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {!account && (
            <div className="pt-2 border-t border-lab-border/70 flex flex-col gap-3">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => {
                    setAuthMode('signin');
                    setAuthError(null);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition ${
                    authMode === 'signin'
                      ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                      : 'bg-lab-bg border-lab-border text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5" /> Sign In
                </button>
                <button
                  onClick={() => {
                    setAuthMode('signup');
                    setAuthError(null);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition ${
                    authMode === 'signup'
                      ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                      : 'bg-lab-bg border-lab-border text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" /> Create Account
                </button>
              </div>

              <form
                onSubmit={handleAuthSubmit}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 items-end"
              >
                <label className="flex flex-col gap-1">
                  <span className="text-[10px] font-medium text-slate-400">Username</span>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. chemi_cuber"
                    className="px-3 py-2 rounded-xl bg-lab-bg border border-lab-border text-xs text-slate-100 focus:outline-none focus:border-cyan-400/60"
                  />
                </label>

                {authMode === 'signup' && (
                  <label className="flex flex-col gap-1">
                    <span className="text-[10px] font-medium text-slate-400">
                      Display Name (optional)
                    </span>
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="e.g. Cuber"
                      className="px-3 py-2 rounded-xl bg-lab-bg border border-lab-border text-xs text-slate-100 focus:outline-none focus:border-cyan-400/60"
                    />
                  </label>
                )}

                <label className="flex flex-col gap-1">
                  <span className="text-[10px] font-medium text-slate-400">Password</span>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 4 characters"
                    className="px-3 py-2 rounded-xl bg-lab-bg border border-lab-border text-xs text-slate-100 focus:outline-none focus:border-cyan-400/60"
                  />
                </label>

                <button
                  type="submit"
                  disabled={authBusy}
                  className="py-2 px-4 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold text-xs transition disabled:opacity-50"
                >
                  {authMode === 'signup' ? 'Create Local Account' : 'Sign In'}
                </button>
              </form>
            </div>
          )}

          {authError && (
            <div className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2 flex items-center gap-2">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              {authError}
            </div>
          )}
          {authNotice && (
            <div className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-3 py-2 flex items-center gap-2">
              <Check className="w-3.5 h-3.5 shrink-0" />
              {authNotice}
            </div>
          )}
        </div>

        {/* Sub-navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-lab-border pb-2">
          <button
            onClick={() => setTab('keybinds')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition ${
              tab === 'keybinds'
                ? 'bg-cyan-500/18 border-cyan-400/50 text-cyan-200'
                : 'bg-lab-panel border-lab-border text-slate-400 hover:text-slate-200'
            }`}
          >
            <Keyboard className="w-3.5 h-3.5" />
            Keybinds &amp; Loadouts
            {account && (
              <span className="ml-1 px-1.5 py-0.5 rounded-full bg-lab-bg text-[10px] font-mono text-cyan-300">
                {account.keybindLoadouts.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setTab('saves')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition ${
              tab === 'saves'
                ? 'bg-cyan-500/18 border-cyan-400/50 text-cyan-200'
                : 'bg-lab-panel border-lab-border text-slate-400 hover:text-slate-200'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            Saved Solves &amp; Scrambles
            {account && (
              <span className="ml-1 px-1.5 py-0.5 rounded-full bg-lab-bg text-[10px] font-mono text-cyan-300">
                {account.savedEntries.length}
              </span>
            )}
          </button>
        </div>

        {tab === 'keybinds' ? (
          <>
            {/* Keybind Loadouts Manager */}
            <div className="rounded-2xl p-4 bg-lab-panel/92 border border-lab-border flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-cyan-300" />
                  <h2 className="text-sm font-semibold text-slate-100">
                    Keybind Loadouts
                  </h2>
                  {activeLoadout && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/40 text-cyan-200">
                      Active: {activeLoadout.name}
                    </span>
                  )}
                </div>
                {account && (
                  <span className="text-[10px] text-emerald-300/90 font-mono">
                    ● Keybind edits auto-save to active loadout
                  </span>
                )}
              </div>

              {!account ? (
                <p className="text-xs text-slate-400">
                  Sign in or create a local account above to save multiple keybind loadouts (for example, switch instantly between{' '}
                  <span className="text-slate-200">CFOP</span> and{' '}
                  <span className="text-slate-200">Roux</span> algorithm hotkeys). Guest edits still persist automatically on this browser.
                </p>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {account.keybindLoadouts.map((lo) => {
                      const isActive = lo.id === account.activeLoadoutId;
                      const isEditing = editingLoadoutId === lo.id;
                      return (
                        <div
                          key={lo.id}
                          className={`p-3 rounded-xl border flex flex-col gap-2 transition ${
                            isActive
                              ? 'bg-cyan-500/12 border-cyan-400/55 shadow-[0_0_16px_rgba(34,211,238,0.12)]'
                              : 'bg-lab-bg/75 border-lab-border hover:border-slate-500'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            {isEditing ? (
                              <div className="flex items-center gap-1 flex-1">
                                <input
                                  type="text"
                                  value={editingLoadoutName}
                                  onChange={(e) => setEditingLoadoutName(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      renameLoadout(lo.id, editingLoadoutName);
                                      setEditingLoadoutId(null);
                                    } else if (e.key === 'Escape') {
                                      setEditingLoadoutId(null);
                                    }
                                  }}
                                  autoFocus
                                  className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-lab-panel border border-cyan-400/60 text-xs text-slate-100 focus:outline-none"
                                />
                                <button
                                  onClick={() => {
                                    renameLoadout(lo.id, editingLoadoutName);
                                    setEditingLoadoutId(null);
                                  }}
                                  className="p-1 rounded-lg bg-cyan-400 text-slate-950"
                                >
                                  <Check className="w-3 h-3" />
                                </button>
                              </div>
                            ) : (
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-slate-100 truncate">
                                  {lo.name}
                                </div>
                                <div className="flex items-center gap-1.5 mt-0.5">
                                  <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-lab-panel border border-lab-border text-slate-300">
                                    {lo.methodTag}
                                  </span>
                                  {isActive && (
                                    <span className="text-[9px] font-mono text-emerald-300 font-semibold">
                                      ● Active
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 pt-1">
                            {!isActive && (
                              <button
                                onClick={() => activateLoadout(lo.id)}
                                className="flex-1 py-1.5 rounded-lg bg-cyan-500/18 hover:bg-cyan-500/28 border border-cyan-400/45 text-[11px] font-semibold text-cyan-200 transition"
                              >
                                Activate
                              </button>
                            )}
                            <button
                              onClick={() => {
                                setEditingLoadoutId(lo.id);
                                setEditingLoadoutName(lo.name);
                              }}
                              title="Rename loadout"
                              className="p-1.5 rounded-lg bg-lab-panel hover:bg-lab-panelLight border border-lab-border text-slate-300 transition"
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() => duplicateLoadout(lo.id)}
                              title="Duplicate loadout"
                              className="p-1.5 rounded-lg bg-lab-panel hover:bg-lab-panelLight border border-lab-border text-slate-300 transition"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() => deleteLoadout(lo.id)}
                              disabled={account.keybindLoadouts.length <= 1}
                              title="Delete loadout"
                              className="p-1.5 rounded-lg bg-lab-panel hover:bg-rose-500/20 border border-lab-border text-slate-300 hover:text-rose-300 disabled:opacity-30 transition"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <form
                    onSubmit={handleCreateLoadout}
                    className="flex flex-wrap items-center gap-2 pt-2 border-t border-lab-border/70"
                  >
                    <select
                      value={newLoadoutTemplate}
                      onChange={(e) =>
                        setNewLoadoutTemplate(e.target.value as 'cfop' | 'roux' | 'current')
                      }
                      className="px-2.5 py-1.5 rounded-xl bg-lab-bg border border-lab-border text-xs text-slate-100 focus:outline-none focus:border-cyan-400/60"
                    >
                      <option value="roux">Roux Preset</option>
                      <option value="cfop">CFOP Preset</option>
                      <option value="current">Copy Active Loadout</option>
                    </select>
                    <input
                      type="text"
                      value={newLoadoutName}
                      onChange={(e) => setNewLoadoutName(e.target.value)}
                      placeholder="New loadout name (e.g. Roux OH, Speed CFOP)"
                      className="flex-1 min-w-[200px] px-3 py-1.5 rounded-xl bg-lab-bg border border-lab-border text-xs text-slate-100 focus:outline-none focus:border-cyan-400/60"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold text-xs flex items-center gap-1 transition"
                    >
                      <Plus className="w-3.5 h-3.5" /> New Loadout
                    </button>
                  </form>
                </>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
              {/* LEFT COLUMN: Camera Arrow Settings + Cube Move & Action Keybinds */}
              <div className="flex flex-col gap-4">
                <div className="rounded-2xl p-4 bg-lab-panel/92 border border-lab-border flex flex-col gap-3">
                  <div className="flex items-center gap-2">
                    <Compass className="w-4 h-4 text-cyan-300" />
                    <h2 className="text-sm font-semibold text-slate-100">
                      Arrow-Key Camera Orbit
                    </h2>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Arrow keys rotate the 3D cube view in{' '}
                    <span className="text-slate-200">Solve</span>,{' '}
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
                    {filteredAlgs.length} / {ALGORITHM_LIBRARY.length} shown
                  </span>
                </div>

                <p className="text-xs text-slate-400">
                  Assign any Trigger, F2L, OLL, PLL,{' '}
                  <span className="text-cyan-300 font-medium">Roux</span>, or Chemicube Center algorithm to keys{' '}
                  <kbd className="px-1 py-0.5 rounded bg-lab-bg border border-slate-700 font-mono text-[10px] text-slate-200">
                    1–9, 0
                  </kbd>
                  . In <span className="text-cyan-300">Casual Practice</span>, pressing a number executes it in your active base/camera orientation.
                </p>

                {/* Category filter */}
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
                          <div
                            className="pl-9 text-[10px] font-mono text-slate-400 truncate"
                            title={currentAlg.moves.join(' ')}
                          >
                            {currentAlg.moves.join(' ')}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </>
        ) : (
          /* SAVED SOLVES & SCRAMBLES TAB */
          <div className="rounded-2xl p-4 bg-lab-panel/92 border border-lab-border flex flex-col gap-3">
            {!account ? (
              <div className="py-10 flex flex-col items-center text-center gap-2 text-slate-400">
                <Bookmark className="w-8 h-8 text-slate-500" />
                <p className="text-sm font-semibold text-slate-200">
                  Sign in to save solves &amp; scrambles
                </p>
                <p className="text-xs max-w-md">
                  Create a local account above to save interesting scrambles, practice runs, and solver paths so you can reload them in Solve or Free Play anytime.
                </p>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {(['all', 'solve', 'scramble'] as const).map((f) => (
                      <button
                        key={f}
                        onClick={() => setSaveFilter(f)}
                        className={`px-3 py-1 rounded-lg text-[11px] font-medium border transition ${
                          saveFilter === f
                            ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/50'
                            : 'bg-lab-bg text-slate-400 border-lab-border hover:text-slate-200'
                        }`}
                      >
                        {f === 'all'
                          ? `All (${account.savedEntries.length})`
                          : f === 'solve'
                          ? `Solves (${account.savedEntries.filter((e) => e.type === 'solve').length})`
                          : `Scrambles (${account.savedEntries.filter((e) => e.type === 'scramble').length})`}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredSaves.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400">
                    No saved {saveFilter === 'all' ? 'solves or scrambles' : `${saveFilter}s`} yet. Use{' '}
                    <span className="text-cyan-300 font-medium">Save Solve</span> or{' '}
                    <span className="text-cyan-300 font-medium">Save Scramble</span> in Play or Solve mode.
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {filteredSaves.map((entry) => {
                      const isEditing = editingSaveId === entry.id;
                      const previewMoves = entry.moves
                        .slice(0, 14)
                        .map((m) => m.notation)
                        .join(' ');
                      return (
                        <div
                          key={entry.id}
                          className="p-3 rounded-xl bg-lab-bg/80 border border-lab-border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0 flex-1 flex flex-col gap-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold border ${
                                  entry.type === 'solve'
                                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40'
                                    : 'bg-amber-500/15 text-amber-300 border-amber-400/40'
                                }`}
                              >
                                {entry.type === 'solve' ? (
                                  <Check className="w-3 h-3" />
                                ) : (
                                  <Shuffle className="w-3 h-3" />
                                )}
                                {entry.type === 'solve' ? 'Solve' : 'Scramble'}
                              </span>

                              {isEditing ? (
                                <div className="flex items-center gap-1">
                                  <input
                                    type="text"
                                    value={editingSaveLabel}
                                    onChange={(e) => setEditingSaveLabel(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        renameSavedEntry(entry.id, editingSaveLabel);
                                        setEditingSaveId(null);
                                      } else if (e.key === 'Escape') {
                                        setEditingSaveId(null);
                                      }
                                    }}
                                    autoFocus
                                    className="px-2 py-0.5 rounded bg-lab-panel border border-cyan-400/60 text-xs text-slate-100 focus:outline-none"
                                  />
                                  <button
                                    onClick={() => {
                                      renameSavedEntry(entry.id, editingSaveLabel);
                                      setEditingSaveId(null);
                                    }}
                                    className="p-1 rounded bg-cyan-400 text-slate-950"
                                  >
                                    <Check className="w-3 h-3" />
                                  </button>
                                </div>
                              ) : (
                                <span className="text-xs font-semibold text-slate-100 truncate">
                                  {entry.label}
                                </span>
                              )}

                              {entry.baseFace && (
                                <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-lab-panel border border-lab-border text-cyan-300">
                                  Base: {entry.baseFace}
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-3 text-[10px] font-mono text-slate-400">
                              <span>{entry.moveCount} moves</span>
                              {entry.timeMs !== undefined && entry.timeMs > 0 && (
                                <span>{formatDuration(entry.timeMs)}</span>
                              )}
                              <span>{entry.sourceMode === 'play' ? 'Free Play' : 'Auto Solve'}</span>
                              <span>{formatDate(entry.createdAt)}</span>
                            </div>

                            {previewMoves && (
                              <div className="text-[10px] font-mono text-slate-500 truncate">
                                {previewMoves}
                                {entry.moves.length > 14 ? ' …' : ''}
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={() => loadSavedEntry(entry.id, 'solve')}
                              className="px-2.5 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-[11px] font-medium text-cyan-200 flex items-center gap-1 transition"
                            >
                              <Wand2 className="w-3 h-3" /> Solve
                            </button>
                            <button
                              onClick={() => loadSavedEntry(entry.id, 'play')}
                              className="px-2.5 py-1.5 rounded-lg bg-lab-panel hover:bg-lab-panelLight border border-lab-border text-[11px] font-medium text-slate-200 flex items-center gap-1 transition"
                            >
                              <Gamepad2 className="w-3 h-3" /> Play
                            </button>
                            <button
                              onClick={() => {
                                setEditingSaveId(entry.id);
                                setEditingSaveLabel(entry.label);
                              }}
                              title="Rename"
                              className="p-1.5 rounded-lg bg-lab-panel hover:bg-lab-panelLight border border-lab-border text-slate-300 transition"
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() => deleteSavedEntry(entry.id)}
                              title="Delete"
                              className="p-1.5 rounded-lg bg-lab-panel hover:bg-rose-500/20 border border-lab-border text-slate-300 hover:text-rose-300 transition"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
