export type AlgCategory = 'Trigger' | 'OLL' | 'PLL' | 'Center';

export interface QuickAlgorithm {
  /** Number keybind ('1'..'9', '0') */
  key: string;
  name: string;
  category: AlgCategory;
  moves: string[];
  description: string;
}

export const QUICK_ALGORITHMS: QuickAlgorithm[] = [
  {
    key: '1',
    name: 'Sexy Move',
    category: 'Trigger',
    moves: ['R', 'U', "R'", "U'"],
    description: 'Core 4-move F2L & corner trigger.',
  },
  {
    key: '2',
    name: 'Sune',
    category: 'OLL',
    moves: ['R', 'U', "R'", 'U', 'R', 'U2', "R'"],
    description: 'Orient 3 last-layer corners (1 solved FL).',
  },
  {
    key: '3',
    name: 'Antisune',
    category: 'OLL',
    moves: ['R', 'U2', "R'", "U'", 'R', "U'", "R'"],
    description: 'Opposite 3-corner OLL twist.',
  },
  {
    key: '4',
    name: 'Line → Cross',
    category: 'OLL',
    moves: ['F', 'R', 'U', "R'", "U'", "F'"],
    description: 'Flip top edges from bar to cross.',
  },
  {
    key: '5',
    name: 'T-Perm',
    category: 'PLL',
    moves: ['R', 'U', "R'", "U'", "R'", 'F', 'R2', "U'", "R'", "U'", 'R', 'U', "R'", "F'"],
    description: 'Swap 2 right corners + 2 opposite edges.',
  },
  {
    key: '6',
    name: 'Ua-Perm',
    category: 'PLL',
    moves: ['M2', 'U', 'M', 'U2', "M'", 'U', 'M2'],
    description: 'Cycle 3 top edges counter-clockwise.',
  },
  {
    key: '7',
    name: 'Ub-Perm',
    category: 'PLL',
    moves: ['M2', "U'", 'M', 'U2', "M'", "U'", 'M2'],
    description: 'Cycle 3 top edges clockwise.',
  },
  {
    key: '8',
    name: 'L CW · U CCW',
    category: 'Center',
    moves: ['M', 'E', "M'", 'U', 'M', "E'", "M'", "U'"],
    description: 'Pure 8-move adjacent 90° center twist.',
  },
  {
    key: '9',
    name: 'Adj. 180°',
    category: 'Center',
    moves: ['M', 'E', "M'", 'U2', 'M', "E'", "M'", 'U2'],
    description: 'Flip L and U centers 180° together.',
  },
  {
    key: '0',
    name: 'U 180°',
    category: 'Center',
    moves: ['R', 'L', 'U2', "R'", "L'", 'U', 'R', 'L', 'U2', "R'", "L'", 'U'],
    description: 'Flip only the top (U) center 180°.',
  },
];

export const QUICK_ALG_BY_KEY: Record<string, QuickAlgorithm> = Object.fromEntries(
  QUICK_ALGORITHMS.map((a) => [a.key, a])
);
