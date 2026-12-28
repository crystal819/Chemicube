import {
  AlgSlotKey,
  DEFAULT_ACTION_KEYBINDS,
  DEFAULT_ALG_KEYBINDS,
  DEFAULT_ROUX_ALG_KEYBINDS,
  MoveActionId,
} from '../data/algorithms';
import type { ElementFaceId } from '../data/elements';
import type { EditionId } from '../data/profiles';
import type { CubeState, MoveToken } from '../engine/types';

export type LoadoutMethodTag = 'CFOP' | 'Roux' | 'LBL' | 'Centers' | 'Custom';

export interface KeybindLoadout {
  id: string;
  name: string;
  methodTag: LoadoutMethodTag;
  algKeybinds: Record<AlgSlotKey, string>;
  actionKeybinds: Record<MoveActionId, string>;
  invertArrowX: boolean;
  invertArrowY: boolean;
  updatedAt: number;
}

export interface SavedEntry {
  id: string;
  type: 'solve' | 'scramble';
  label: string;
  createdAt: number;
  editionId: EditionId;
  netProfileId: string;
  sourceMode: 'solve' | 'play';
  playTier?: 'casual' | 'strict';
  baseFace: ElementFaceId | null;
  timeMs?: number;
  moveCount: number;
  moves: MoveToken[];
  initialState: CubeState;
}

export interface UserAccount {
  id: string;
  username: string;
  displayName: string;
  salt: string;
  passwordHash: string;
  createdAt: number;
  activeLoadoutId: string;
  keybindLoadouts: KeybindLoadout[];
  savedEntries: SavedEntry[];
}

export interface PublicAccountSummary {
  id: string;
  username: string;
  displayName: string;
  createdAt: number;
  activeLoadoutId: string;
  keybindLoadouts: KeybindLoadout[];
  savedEntries: SavedEntry[];
}

const ACCOUNTS_KEY = 'chemicube-accounts-v1';
const SESSION_KEY = 'chemicube-active-account-v1';

function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(input);
    const hash = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hash))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Minimal deterministic fallback if subtle crypto is unavailable (non-HTTPS localhost edge case)
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function readAccounts(): UserAccount[] {
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAccounts(accounts: UserAccount[]): void {
  window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

function toPublic(acc: UserAccount): PublicAccountSummary {
  return {
    id: acc.id,
    username: acc.username,
    displayName: acc.displayName,
    createdAt: acc.createdAt,
    activeLoadoutId: acc.activeLoadoutId,
    keybindLoadouts: acc.keybindLoadouts,
    savedEntries: acc.savedEntries,
  };
}

export function makeLoadoutTemplate(
  template: 'cfop' | 'roux' | 'current',
  name: string,
  current?: {
    algKeybinds: Record<AlgSlotKey, string>;
    actionKeybinds: Record<MoveActionId, string>;
    invertArrowX: boolean;
    invertArrowY: boolean;
  }
): KeybindLoadout {
  if (template === 'roux') {
    return {
      id: uid('lo'),
      name,
      methodTag: 'Roux',
      algKeybinds: { ...DEFAULT_ROUX_ALG_KEYBINDS },
      actionKeybinds: { ...(current?.actionKeybinds ?? DEFAULT_ACTION_KEYBINDS) },
      invertArrowX: current?.invertArrowX ?? false,
      invertArrowY: current?.invertArrowY ?? false,
      updatedAt: Date.now(),
    };
  }
  if (template === 'current' && current) {
    return {
      id: uid('lo'),
      name,
      methodTag: 'Custom',
      algKeybinds: { ...current.algKeybinds },
      actionKeybinds: { ...current.actionKeybinds },
      invertArrowX: current.invertArrowX,
      invertArrowY: current.invertArrowY,
      updatedAt: Date.now(),
    };
  }
  return {
    id: uid('lo'),
    name,
    methodTag: 'CFOP',
    algKeybinds: { ...DEFAULT_ALG_KEYBINDS },
    actionKeybinds: { ...DEFAULT_ACTION_KEYBINDS },
    invertArrowX: false,
    invertArrowY: false,
    updatedAt: Date.now(),
  };
}

export function getActiveSessionAccount(): PublicAccountSummary | null {
  try {
    const id = window.localStorage.getItem(SESSION_KEY);
    if (!id) return null;
    const acc = readAccounts().find((a) => a.id === id);
    return acc ? toPublic(acc) : null;
  } catch {
    return null;
  }
}

export async function createAccount(params: {
  username: string;
  displayName?: string;
  password: string;
  seedCurrent?: {
    algKeybinds: Record<AlgSlotKey, string>;
    actionKeybinds: Record<MoveActionId, string>;
    invertArrowX: boolean;
    invertArrowY: boolean;
  };
}): Promise<{ ok: true; account: PublicAccountSummary } | { ok: false; error: string }> {
  const cleanUser = params.username.trim().toLowerCase();
  if (cleanUser.length < 3) {
    return { ok: false, error: 'Username must be at least 3 characters.' };
  }
  if (!/^[a-z0-9_.-]+$/.test(cleanUser)) {
    return { ok: false, error: 'Username may only use letters, numbers, _, ., and -.' };
  }
  if (params.password.length < 4) {
    return { ok: false, error: 'Password must be at least 4 characters.' };
  }

  const accounts = readAccounts();
  if (accounts.some((a) => a.username === cleanUser)) {
    return { ok: false, error: `Username "${cleanUser}" is already taken on this browser.` };
  }

  const salt = uid('salt');
  const passwordHash = await sha256Hex(`${salt}:${params.password}`);

  const cfopLoadout: KeybindLoadout = {
    id: uid('lo'),
    name: 'CFOP Default',
    methodTag: 'CFOP',
    algKeybinds: { ...(params.seedCurrent?.algKeybinds ?? DEFAULT_ALG_KEYBINDS) },
    actionKeybinds: { ...(params.seedCurrent?.actionKeybinds ?? DEFAULT_ACTION_KEYBINDS) },
    invertArrowX: params.seedCurrent?.invertArrowX ?? false,
    invertArrowY: params.seedCurrent?.invertArrowY ?? false,
    updatedAt: Date.now(),
  };
  const rouxLoadout = makeLoadoutTemplate('roux', 'Roux (M-Slice)', params.seedCurrent);

  const account: UserAccount = {
    id: uid('usr'),
    username: cleanUser,
    displayName: params.displayName?.trim() || params.username.trim(),
    salt,
    passwordHash,
    createdAt: Date.now(),
    activeLoadoutId: cfopLoadout.id,
    keybindLoadouts: [cfopLoadout, rouxLoadout],
    savedEntries: [],
  };

  accounts.push(account);
  writeAccounts(accounts);
  window.localStorage.setItem(SESSION_KEY, account.id);
  return { ok: true, account: toPublic(account) };
}

export async function signInAccount(
  username: string,
  password: string
): Promise<{ ok: true; account: PublicAccountSummary } | { ok: false; error: string }> {
  const cleanUser = username.trim().toLowerCase();
  const accounts = readAccounts();
  const acc = accounts.find((a) => a.username === cleanUser);
  if (!acc) {
    return { ok: false, error: 'Account not found on this browser.' };
  }
  const hash = await sha256Hex(`${acc.salt}:${password}`);
  if (hash !== acc.passwordHash) {
    return { ok: false, error: 'Incorrect password.' };
  }
  window.localStorage.setItem(SESSION_KEY, acc.id);
  return { ok: true, account: toPublic(acc) };
}

export function signOutAccount(): void {
  window.localStorage.removeItem(SESSION_KEY);
}

export function updateAccountData(
  accountId: string,
  updater: (acc: UserAccount) => UserAccount
): PublicAccountSummary | null {
  const accounts = readAccounts();
  const idx = accounts.findIndex((a) => a.id === accountId);
  if (idx === -1) return null;
  const updated = updater(accounts[idx]);
  accounts[idx] = updated;
  writeAccounts(accounts);
  return toPublic(updated);
}

export function deleteAccountById(accountId: string): void {
  const accounts = readAccounts().filter((a) => a.id !== accountId);
  writeAccounts(accounts);
  if (window.localStorage.getItem(SESSION_KEY) === accountId) {
    window.localStorage.removeItem(SESSION_KEY);
  }
}

export function exportAccountJson(account: PublicAccountSummary): string {
  return JSON.stringify(
    {
      schema: 'chemicube-account-export-v1',
      exportedAt: new Date().toISOString(),
      username: account.username,
      displayName: account.displayName,
      activeLoadoutId: account.activeLoadoutId,
      keybindLoadouts: account.keybindLoadouts,
      savedEntries: account.savedEntries,
    },
    null,
    2
  );
}

export function importIntoAccount(
  accountId: string,
  rawJson: string
): { ok: true; account: PublicAccountSummary } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawJson);
    if (!parsed || parsed.schema !== 'chemicube-account-export-v1') {
      return { ok: false, error: 'Unrecognized backup file format.' };
    }
    const updated = updateAccountData(accountId, (acc) => ({
      ...acc,
      keybindLoadouts:
        Array.isArray(parsed.keybindLoadouts) && parsed.keybindLoadouts.length > 0
          ? parsed.keybindLoadouts
          : acc.keybindLoadouts,
      activeLoadoutId:
        typeof parsed.activeLoadoutId === 'string'
          ? parsed.activeLoadoutId
          : acc.activeLoadoutId,
      savedEntries: Array.isArray(parsed.savedEntries)
        ? parsed.savedEntries
        : acc.savedEntries,
    }));
    if (!updated) return { ok: false, error: 'Account not found.' };
    return { ok: true, account: updated };
  } catch {
    return { ok: false, error: 'Invalid JSON file.' };
  }
}

export function createSavedEntry(
  data: Omit<SavedEntry, 'id' | 'createdAt'>
): SavedEntry {
  return {
    ...data,
    id: uid(data.type === 'solve' ? 'slv' : 'scr'),
    createdAt: Date.now(),
  };
}
