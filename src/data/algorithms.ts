export type AlgCategory = 'Trigger / F2L' | 'OLL' | 'PLL' | 'Roux' | 'Center';

export interface QuickAlgorithm {
  id: string;
  name: string;
  category: AlgCategory;
  moves: string[];
  description: string;
}

export const ALGORITHM_LIBRARY: QuickAlgorithm[] = [
  // Triggers / F2L
  {
    id: 'sexy-move',
    name: 'Sexy Move',
    category: 'Trigger / F2L',
    moves: ['R', 'U', "R'", "U'"],
    description: 'Core 4-move F2L & corner insertion trigger.',
  },
  {
    id: 'inv-sexy',
    name: 'Inverse Sexy',
    category: 'Trigger / F2L',
    moves: ['U', 'R', "U'", "R'"],
    description: 'Reverse 4-move trigger for pairing and inserts.',
  },
  {
    id: 'sledgehammer',
    name: 'Sledgehammer',
    category: 'Trigger / F2L',
    moves: ["R'", 'F', 'R', "F'"],
    description: 'Classic F2L insert that also affects top edge orientation.',
  },
  {
    id: 'hedgeslammer',
    name: 'Hedgeslammer',
    category: 'Trigger / F2L',
    moves: ['F', "R'", "F'", 'R'],
    description: 'Inverse of Sledgehammer for top-layer edge control.',
  },
  {
    id: 'f2l-right',
    name: 'Right F2L Insert',
    category: 'Trigger / F2L',
    moves: ['R', 'U', "R'"],
    description: 'Insert a pre-paired corner+edge into the front-right slot.',
  },
  {
    id: 'f2l-left',
    name: 'Left F2L Insert',
    category: 'Trigger / F2L',
    moves: ["L'", "U'", 'L'],
    description: 'Insert a pre-paired corner+edge into the front-left slot.',
  },

  // OLL (2-Look & Common)
  {
    id: 'oll-sune',
    name: 'Sune',
    category: 'OLL',
    moves: ['R', 'U', "R'", 'U', 'R', 'U2', "R'"],
    description: 'Orient 3 last-layer corners (1 solved on front-left).',
  },
  {
    id: 'oll-antisune',
    name: 'Antisune',
    category: 'OLL',
    moves: ['R', 'U2', "R'", "U'", 'R', "U'", "R'"],
    description: 'Inverse of Sune for opposite 3-corner orientation.',
  },
  {
    id: 'oll-line',
    name: 'Line → Cross',
    category: 'OLL',
    moves: ['F', 'R', 'U', "R'", "U'", "F'"],
    description: 'Flip top edges from horizontal line to cross.',
  },
  {
    id: 'oll-lshape',
    name: 'L-Shape → Cross',
    category: 'OLL',
    moves: ['F', 'U', 'R', "U'", "R'", "F'"],
    description: 'Flip top edges from back-left L shape to cross.',
  },
  {
    id: 'oll-h',
    name: 'OLL H (Double Sune)',
    category: 'OLL',
    moves: ['R', 'U', "R'", 'U', 'R', "U'", "R'", 'U', 'R', 'U2', "R'"],
    description: 'Orient 4 corners with two pairs of opposite headlights.',
  },
  {
    id: 'oll-pi',
    name: 'OLL Pi',
    category: 'OLL',
    moves: ['R', 'U2', 'R2', "U'", 'R2', "U'", 'R2', 'U2', 'R'],
    description: 'Orient 4 corners (headlights on left, side stickers right).',
  },
  {
    id: 'oll-headlights',
    name: 'OLL Headlights (U)',
    category: 'OLL',
    moves: ['R2', 'D', "R'", 'U2', 'R', "D'", "R'", 'U2', "R'"],
    description: 'Orient 2 adjacent corners facing forward.',
  },
  {
    id: 'oll-bowtie',
    name: 'OLL Bowtie (L)',
    category: 'OLL',
    moves: ["F'", 'R', 'U', "R'", "U'", "R'", 'F', 'R'],
    description: 'Orient 2 diagonal corners on the top layer.',
  },
  {
    id: 'oll-t',
    name: 'OLL Chameleon (T)',
    category: 'OLL',
    moves: ['F', 'R', 'U', "R'", "U'", "F'", 'R', 'U', "R'", "U'"],
    description: 'Fast T-shape OLL orientation trigger.',
  },

  // PLL
  {
    id: 'pll-t',
    name: 'T-Perm',
    category: 'PLL',
    moves: ['R', 'U', "R'", "U'", "R'", 'F', 'R2', "U'", "R'", "U'", 'R', 'U', "R'", "F'"],
    description: 'Swap 2 right corners + 2 opposite horizontal edges.',
  },
  {
    id: 'pll-ua',
    name: 'Ua-Perm',
    category: 'PLL',
    moves: ['M2', 'U', 'M', 'U2', "M'", 'U', 'M2'],
    description: 'Cycle 3 top edges counter-clockwise.',
  },
  {
    id: 'pll-ub',
    name: 'Ub-Perm',
    category: 'PLL',
    moves: ['M2', "U'", 'M', 'U2', "M'", "U'", 'M2'],
    description: 'Cycle 3 top edges clockwise.',
  },
  {
    id: 'pll-h',
    name: 'H-Perm',
    category: 'PLL',
    moves: ['M2', 'U', 'M2', 'U2', 'M2', 'U', 'M2'],
    description: 'Swap both opposite pairs of top edges.',
  },
  {
    id: 'pll-z',
    name: 'Z-Perm',
    category: 'PLL',
    moves: ["M'", 'U', 'M2', 'U', 'M2', 'U', "M'", 'U2', 'M2'],
    description: 'Swap both adjacent pairs of top edges.',
  },
  {
    id: 'pll-jb',
    name: 'Jb-Perm',
    category: 'PLL',
    moves: ['R', 'U', "R'", "F'", 'R', 'U', "R'", "U'", "R'", 'F', 'R2', "U'", "R'", "U'"],
    description: 'Swap right adjacent corners + front/right edges.',
  },
  {
    id: 'pll-y',
    name: 'Y-Perm',
    category: 'PLL',
    moves: ['F', 'R', "U'", "R'", "U'", 'R', 'U', "R'", "F'", 'R', 'U', "R'", "U'", "R'", 'F', 'R', "F'"],
    description: 'Swap 2 diagonal corners + 2 adjacent edges.',
  },
  {
    id: 'pll-niklas',
    name: 'Niklas',
    category: 'PLL',
    moves: ['U', 'R', "U'", "L'", 'U', "R'", "U'", 'L'],
    description: 'Beginner 3-corner cycle keeping front-right fixed.',
  },

  // Roux (CMLL, Second Block & LSE / M-Slice)
  {
    id: 'roux-sb-insert-br',
    name: 'SB Back-Right Insert',
    category: 'Roux',
    moves: ["R'", "U'", 'R'],
    description: 'Insert a paired Roux Second Block piece into the back-right slot.',
  },
  {
    id: 'roux-sb-insert-fr',
    name: 'SB Front-Right Insert',
    category: 'Roux',
    moves: ["U'", 'R', 'U', "R'"],
    description: 'Insert a paired Roux Second Block piece into the front-right slot.',
  },
  {
    id: 'roux-cmll-h',
    name: 'CMLL H (Double Antisune)',
    category: 'Roux',
    moves: ['R', 'U2', "R'", "U'", 'R', 'U', "R'", "U'", 'R', "U'", "R'"],
    description: '2-gen H-case CMLL preserving left & right 1×2×3 blocks.',
  },
  {
    id: 'roux-cmll-pi',
    name: 'CMLL Pi (2-Gen)',
    category: 'Roux',
    moves: ['R', 'U2', 'R2', "U'", 'R2', "U'", 'R2', 'U2', 'R'],
    description: 'Preserves both Roux side blocks while orienting Pi corners.',
  },
  {
    id: 'roux-cmll-j',
    name: 'CMLL Adj. Swap (J-style)',
    category: 'Roux',
    moves: ['R', 'U', "R'", "F'", 'R', 'U', "R'", "U'", "R'", 'F', 'R2', "U'", "R'"],
    description: 'Swaps two adjacent right-side CMLL corners.',
  },
  {
    id: 'roux-cmll-anti-niklas',
    name: 'CMLL Anti-Niklas',
    category: 'Roux',
    moves: ['R', "U'", "L'", 'U', "R'", "U'", 'L'],
    description: 'Short 7-move corner cycle preserving bottom blocks.',
  },
  {
    id: 'roux-eo-4bad',
    name: 'LSE EO Trigger (M′ U M′)',
    category: 'Roux',
    moves: ["M'", 'U', "M'"],
    description: 'Core Roux 4a edge-orientation trigger (arrow / 4-bad setup).',
  },
  {
    id: 'roux-eo-m-u-mp',
    name: 'LSE EO Trigger (M U M′)',
    category: 'Roux',
    moves: ['M', 'U', "M'"],
    description: 'Forward M-slice edge-orientation & LR setup trigger.',
  },
  {
    id: 'roux-eo-6bad',
    name: 'LSE EO (2-Adj / 4-Cycle)',
    category: 'Roux',
    moves: ["M'", 'U', "M'", 'U2', "M'", 'U', "M'"],
    description: 'Standard Roux 4a sequence to transition bad edges to arrow.',
  },
  {
    id: 'roux-eo-alt',
    name: 'LSE EO (M′ U′ M)',
    category: 'Roux',
    moves: ["M'", "U'", 'M'],
    description: 'Quick 3-move M-slice flip preserving side blocks.',
  },
  {
    id: 'roux-4b-lr',
    name: 'LSE 4b Insert (M′ U2 M)',
    category: 'Roux',
    moves: ["M'", 'U2', 'M'],
    description: 'Cycle UF/UB/DF/DB while keeping UL/UR paired on U.',
  },
  {
    id: 'roux-4c-dots',
    name: 'LSE 4c Dots (M2 U2 M2 U2)',
    category: 'Roux',
    moves: ['M2', 'U2', 'M2', 'U2'],
    description: 'Pure M-slice opposite edge swap finish (preserves blocks).',
  },
  {
    id: 'roux-4c-cycle',
    name: 'LSE 4c Swap (M′ U2 M2 U2 M′)',
    category: 'Roux',
    moves: ["M'", 'U2', 'M2', 'U2', "M'"],
    description: 'Classic Roux 4c final permutation of M-slice edges.',
  },

  // Center Orientation (Chemicube Essentials)
  {
    id: 'ctr-lcw-uccw',
    name: 'L CW · U CCW',
    category: 'Center',
    moves: ['M', 'E', "M'", 'U', 'M', "E'", "M'", "U'"],
    description: 'Pure 8-move adjacent 90° center twist.',
  },
  {
    id: 'ctr-ucw-lccw',
    name: 'U CW · L CCW',
    category: 'Center',
    moves: ['U', 'M', 'E', "M'", "U'", 'M', "E'", "M'"],
    description: 'Reverse 8-move adjacent 90° center twist.',
  },
  {
    id: 'ctr-adj-180',
    name: 'Adj. 180° (L & U)',
    category: 'Center',
    moves: ['M', 'E', "M'", 'U2', 'M', "E'", "M'", 'U2'],
    description: 'Flip L and U centers 180° together in 8 moves.',
  },
  {
    id: 'ctr-u-180',
    name: 'U 180° (Short)',
    category: 'Center',
    moves: ['R', 'L', 'U2', "R'", "L'", 'U', 'R', 'L', 'U2', "R'", "L'", 'U'],
    description: 'Flip only the top (U) center 180° in 12 moves.',
  },
  {
    id: 'ctr-u-180-easy',
    name: 'U 180° (Easy ×5)',
    category: 'Center',
    moves: [
      'R', 'U', "R'", 'U',
      'R', 'U', "R'", 'U',
      'R', 'U', "R'", 'U',
      'R', 'U', "R'", 'U',
      'R', 'U', "R'", 'U',
    ],
    description: 'Intuitive (R U R\' U) × 5 to flip U center 180°.',
  },
];

export const ALGORITHM_BY_ID: Record<string, QuickAlgorithm> = Object.fromEntries(
  ALGORITHM_LIBRARY.map((a) => [a.id, a])
);

export const ALG_SLOTS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'] as const;
export type AlgSlotKey = (typeof ALG_SLOTS)[number];

export const DEFAULT_ALG_KEYBINDS: Record<AlgSlotKey, string> = {
  '1': 'sexy-move',
  '2': 'oll-sune',
  '3': 'oll-antisune',
  '4': 'oll-line',
  '5': 'pll-t',
  '6': 'pll-ua',
  '7': 'pll-ub',
  '8': 'ctr-lcw-uccw',
  '9': 'ctr-adj-180',
  '0': 'ctr-u-180',
};

export const DEFAULT_ROUX_ALG_KEYBINDS: Record<AlgSlotKey, string> = {
  '1': 'roux-sb-insert-br',
  '2': 'roux-sb-insert-fr',
  '3': 'roux-cmll-h',
  '4': 'roux-cmll-pi',
  '5': 'roux-cmll-j',
  '6': 'roux-eo-4bad',
  '7': 'roux-eo-6bad',
  '8': 'roux-4b-lr',
  '9': 'roux-4c-cycle',
  '0': 'ctr-u-180',
};

export type MoveActionId =
  | 'U'
  | 'R'
  | 'F'
  | 'D'
  | 'L'
  | 'B'
  | 'M'
  | 'E'
  | 'S'
  | 'hint'
  | 'undo'
  | 'redo'
  | 'playPause'
  | 'stepNext'
  | 'stepPrev';

export const DEFAULT_ACTION_KEYBINDS: Record<MoveActionId, string> = {
  U: 'U',
  R: 'R',
  F: 'F',
  D: 'D',
  L: 'L',
  B: 'B',
  M: 'M',
  E: 'E',
  S: 'S',
  hint: 'H',
  undo: 'BACKSPACE',
  redo: 'Y',
  playPause: ' ',
  stepNext: ']',
  stepPrev: '[',
};

export function formatKeyLabel(key: string): string {
  if (key === ' ') return 'Space';
  if (key === 'BACKSPACE') return 'Bksp';
  if (key.length === 1) return key.toUpperCase();
  return key;
}
