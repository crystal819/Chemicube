export type ElementFaceId = 'H-F' | 'Ne-Ar' | 'K-Co' | 'Ni-Kr' | 'Ag-Pb' | 'Po-U';

export interface ElementTile {
  /** Unique canonical ID (element symbol or 'RAD' for radiation trefoil) */
  id: string;
  /** Atomic number Z (85 for RAD placeholder) */
  z: number;
  /** Printed symbol (or '☢' for radioactive center) */
  symbol: string;
  /** Chinese character printed beside symbol on OEM cube */
  zh: string;
  /** US English name (AliExpress print edition) */
  nameUS: string;
  /** UK English name (TikTok @chemicube print edition: Aluminium) */
  nameUK: string;
  /** Decimal atomic mass string (AliExpress edition) */
  massDecimal: string;
  /** Rounded integer mass string (TikTok edition; Cl is 35.5) */
  massRounded: string;
  /** Solved logical face group */
  faceId: ElementFaceId;
  /** 0..2 row index when face is upright */
  row: 0 | 1 | 2;
  /** 0..2 col index when face is upright */
  col: 0 | 1 | 2;
  /** True for the 6 center caps */
  isCenter: boolean;
  /** True for radiation trefoil center */
  isRadiation?: boolean;
}

export const FACE_ORDER: ElementFaceId[] = ['H-F', 'Ne-Ar', 'K-Co', 'Ni-Kr', 'Ag-Pb', 'Po-U'];

export const ELEMENTS: ElementTile[] = [
  // Face 1: H-F (Z 1..9) — Crimson / Red Nebula
  { id: 'H',  z: 1,  symbol: 'H',  zh: '氢', nameUS: 'Hydrogen',  nameUK: 'Hydrogen',  massDecimal: '1.008', massRounded: '1',  faceId: 'H-F', row: 0, col: 0, isCenter: false },
  { id: 'He', z: 2,  symbol: 'He', zh: '氦', nameUS: 'Helium',    nameUK: 'Helium',    massDecimal: '4.003', massRounded: '4',  faceId: 'H-F', row: 0, col: 1, isCenter: false },
  { id: 'Li', z: 3,  symbol: 'Li', zh: '锂', nameUS: 'Lithium',   nameUK: 'Lithium',   massDecimal: '6.941', massRounded: '7',  faceId: 'H-F', row: 0, col: 2, isCenter: false },
  { id: 'Be', z: 4,  symbol: 'Be', zh: '铍', nameUS: 'Beryllium', nameUK: 'Beryllium', massDecimal: '9.012', massRounded: '9',  faceId: 'H-F', row: 1, col: 0, isCenter: false },
  { id: 'B',  z: 5,  symbol: 'B',  zh: '硼', nameUS: 'Boron',     nameUK: 'Boron',     massDecimal: '10.81', massRounded: '11', faceId: 'H-F', row: 1, col: 1, isCenter: true },
  { id: 'C',  z: 6,  symbol: 'C',  zh: '碳', nameUS: 'Carbon',    nameUK: 'Carbon',    massDecimal: '12.01', massRounded: '12', faceId: 'H-F', row: 1, col: 2, isCenter: false },
  { id: 'N',  z: 7,  symbol: 'N',  zh: '氮', nameUS: 'Nitrogen',  nameUK: 'Nitrogen',  massDecimal: '14.01', massRounded: '14', faceId: 'H-F', row: 2, col: 0, isCenter: false },
  { id: 'O',  z: 8,  symbol: 'O',  zh: '氧', nameUS: 'Oxygen',    nameUK: 'Oxygen',    massDecimal: '16.00', massRounded: '16', faceId: 'H-F', row: 2, col: 1, isCenter: false },
  { id: 'F',  z: 9,  symbol: 'F',  zh: '氟', nameUS: 'Fluorine',  nameUK: 'Fluorine',  massDecimal: '19.00', massRounded: '19', faceId: 'H-F', row: 2, col: 2, isCenter: false },

  // Face 2: Ne-Ar (Z 10..18) — Cobalt / Blue Nebula
  { id: 'Ne', z: 10, symbol: 'Ne', zh: '氖', nameUS: 'Neon',       nameUK: 'Neon',       massDecimal: '20.18', massRounded: '20',   faceId: 'Ne-Ar', row: 0, col: 0, isCenter: false },
  { id: 'Na', z: 11, symbol: 'Na', zh: '钠', nameUS: 'Sodium',     nameUK: 'Sodium',     massDecimal: '22.99', massRounded: '23',   faceId: 'Ne-Ar', row: 0, col: 1, isCenter: false },
  { id: 'Mg', z: 12, symbol: 'Mg', zh: '镁', nameUS: 'Magnesium',  nameUK: 'Magnesium',  massDecimal: '24.31', massRounded: '24',   faceId: 'Ne-Ar', row: 0, col: 2, isCenter: false },
  { id: 'Al', z: 13, symbol: 'Al', zh: '铝', nameUS: 'Aluminum',   nameUK: 'Aluminium',  massDecimal: '26.98', massRounded: '27',   faceId: 'Ne-Ar', row: 1, col: 0, isCenter: false },
  { id: 'Si', z: 14, symbol: 'Si', zh: '硅', nameUS: 'Silicon',    nameUK: 'Silicon',    massDecimal: '28.09', massRounded: '28',   faceId: 'Ne-Ar', row: 1, col: 1, isCenter: true },
  { id: 'P',  z: 15, symbol: 'P',  zh: '磷', nameUS: 'Phosphorus', nameUK: 'Phosphorus', massDecimal: '30.97', massRounded: '31',   faceId: 'Ne-Ar', row: 1, col: 2, isCenter: false },
  { id: 'S',  z: 16, symbol: 'S',  zh: '硫', nameUS: 'Sulfur',     nameUK: 'Sulfur',     massDecimal: '32.06', massRounded: '32',   faceId: 'Ne-Ar', row: 2, col: 0, isCenter: false },
  { id: 'Cl', z: 17, symbol: 'Cl', zh: '氯', nameUS: 'Chlorine',   nameUK: 'Chlorine',   massDecimal: '35.45', massRounded: '35.5', faceId: 'Ne-Ar', row: 2, col: 1, isCenter: false },
  { id: 'Ar', z: 18, symbol: 'Ar', zh: '氩', nameUS: 'Argon',      nameUK: 'Argon',      massDecimal: '39.95', massRounded: '40',   faceId: 'Ne-Ar', row: 2, col: 2, isCenter: false },

  // Face 3: K-Co (Z 19..27) — Olive / Amber-Gold Nebula
  { id: 'K',  z: 19, symbol: 'K',  zh: '钾', nameUS: 'Potassium', nameUK: 'Potassium', massDecimal: '39.10', massRounded: '39', faceId: 'K-Co', row: 0, col: 0, isCenter: false },
  { id: 'Ca', z: 20, symbol: 'Ca', zh: '钙', nameUS: 'Calcium',   nameUK: 'Calcium',   massDecimal: '40.08', massRounded: '40', faceId: 'K-Co', row: 0, col: 1, isCenter: false },
  { id: 'Sc', z: 21, symbol: 'Sc', zh: '钪', nameUS: 'Scandium',  nameUK: 'Scandium',  massDecimal: '44.96', massRounded: '45', faceId: 'K-Co', row: 0, col: 2, isCenter: false },
  { id: 'Ti', z: 22, symbol: 'Ti', zh: '钛', nameUS: 'Titanium',  nameUK: 'Titanium',  massDecimal: '47.87', massRounded: '48', faceId: 'K-Co', row: 1, col: 0, isCenter: false },
  { id: 'V',  z: 23, symbol: 'V',  zh: '钒', nameUS: 'Vanadium',  nameUK: 'Vanadium',  massDecimal: '50.94', massRounded: '51', faceId: 'K-Co', row: 1, col: 1, isCenter: true },
  { id: 'Cr', z: 24, symbol: 'Cr', zh: '铬', nameUS: 'Chromium',  nameUK: 'Chromium',  massDecimal: '52.00', massRounded: '52', faceId: 'K-Co', row: 1, col: 2, isCenter: false },
  { id: 'Mn', z: 25, symbol: 'Mn', zh: '锰', nameUS: 'Manganese', nameUK: 'Manganese', massDecimal: '54.94', massRounded: '55', faceId: 'K-Co', row: 2, col: 0, isCenter: false },
  { id: 'Fe', z: 26, symbol: 'Fe', zh: '铁', nameUS: 'Iron',      nameUK: 'Iron',      massDecimal: '55.85', massRounded: '56', faceId: 'K-Co', row: 2, col: 1, isCenter: false },
  { id: 'Co', z: 27, symbol: 'Co', zh: '钴', nameUS: 'Cobalt',    nameUK: 'Cobalt',    massDecimal: '58.93', massRounded: '59', faceId: 'K-Co', row: 2, col: 2, isCenter: false },

  // Face 4: Ni-Kr (Z 28..36) — Emerald Green Nebula
  { id: 'Ni', z: 28, symbol: 'Ni', zh: '镍', nameUS: 'Nickel',    nameUK: 'Nickel',    massDecimal: '58.69', massRounded: '59', faceId: 'Ni-Kr', row: 0, col: 0, isCenter: false },
  { id: 'Cu', z: 29, symbol: 'Cu', zh: '铜', nameUS: 'Copper',    nameUK: 'Copper',    massDecimal: '63.55', massRounded: '64', faceId: 'Ni-Kr', row: 0, col: 1, isCenter: false },
  { id: 'Zn', z: 30, symbol: 'Zn', zh: '锌', nameUS: 'Zinc',      nameUK: 'Zinc',      massDecimal: '65.39', massRounded: '65', faceId: 'Ni-Kr', row: 0, col: 2, isCenter: false },
  { id: 'Ga', z: 31, symbol: 'Ga', zh: '镓', nameUS: 'Gallium',   nameUK: 'Gallium',   massDecimal: '69.72', massRounded: '70', faceId: 'Ni-Kr', row: 1, col: 0, isCenter: false },
  { id: 'Ge', z: 32, symbol: 'Ge', zh: '锗', nameUS: 'Germanium', nameUK: 'Germanium', massDecimal: '72.64', massRounded: '73', faceId: 'Ni-Kr', row: 1, col: 1, isCenter: true },
  { id: 'As', z: 33, symbol: 'As', zh: '砷', nameUS: 'Arsenic',   nameUK: 'Arsenic',   massDecimal: '74.92', massRounded: '75', faceId: 'Ni-Kr', row: 1, col: 2, isCenter: false },
  { id: 'Se', z: 34, symbol: 'Se', zh: '硒', nameUS: 'Selenium',  nameUK: 'Selenium',  massDecimal: '78.96', massRounded: '79', faceId: 'Ni-Kr', row: 2, col: 0, isCenter: false },
  { id: 'Br', z: 35, symbol: 'Br', zh: '溴', nameUS: 'Bromine',   nameUK: 'Bromine',   massDecimal: '79.90', massRounded: '80', faceId: 'Ni-Kr', row: 2, col: 1, isCenter: false },
  { id: 'Kr', z: 36, symbol: 'Kr', zh: '氪', nameUS: 'Krypton',   nameUK: 'Krypton',   massDecimal: '83.80', massRounded: '84', faceId: 'Ni-Kr', row: 2, col: 2, isCenter: false },

  // Face 5: Ag-Pb (Curated heavy elements) — Purple / Violet Nebula
  { id: 'Ag', z: 47, symbol: 'Ag', zh: '银', nameUS: 'Silver',   nameUK: 'Silver',   massDecimal: '107.9', massRounded: '108', faceId: 'Ag-Pb', row: 0, col: 0, isCenter: false },
  { id: 'Sn', z: 50, symbol: 'Sn', zh: '锡', nameUS: 'Tin',      nameUK: 'Tin',      massDecimal: '118.7', massRounded: '119', faceId: 'Ag-Pb', row: 0, col: 1, isCenter: false },
  { id: 'I',  z: 53, symbol: 'I',  zh: '碘', nameUS: 'Iodine',   nameUK: 'Iodine',   massDecimal: '126.9', massRounded: '127', faceId: 'Ag-Pb', row: 0, col: 2, isCenter: false },
  { id: 'Ba', z: 56, symbol: 'Ba', zh: '钡', nameUS: 'Barium',   nameUK: 'Barium',   massDecimal: '137.3', massRounded: '137', faceId: 'Ag-Pb', row: 1, col: 0, isCenter: false },
  { id: 'W',  z: 74, symbol: 'W',  zh: '钨', nameUS: 'Tungsten', nameUK: 'Tungsten', massDecimal: '183.8', massRounded: '184', faceId: 'Ag-Pb', row: 1, col: 1, isCenter: true },
  { id: 'Pt', z: 78, symbol: 'Pt', zh: '铂', nameUS: 'Platinum', nameUK: 'Platinum', massDecimal: '195.1', massRounded: '195', faceId: 'Ag-Pb', row: 1, col: 2, isCenter: false },
  { id: 'Au', z: 79, symbol: 'Au', zh: '金', nameUS: 'Gold',     nameUK: 'Gold',     massDecimal: '197.0', massRounded: '197', faceId: 'Ag-Pb', row: 2, col: 0, isCenter: false },
  { id: 'Hg', z: 80, symbol: 'Hg', zh: '汞', nameUS: 'Mercury',  nameUK: 'Mercury',  massDecimal: '200.6', massRounded: '201', faceId: 'Ag-Pb', row: 2, col: 1, isCenter: false },
  { id: 'Pb', z: 82, symbol: 'Pb', zh: '铅', nameUS: 'Lead',     nameUK: 'Lead',     massDecimal: '207.2', massRounded: '207', faceId: 'Ag-Pb', row: 2, col: 2, isCenter: false },

  // Face 6: Po-U (Radioactive, replaces 85 At with radiation trefoil ☢) — Dark Slate Starry
  { id: 'Po',  z: 84, symbol: 'Po', zh: '钋', nameUS: 'Polonium',     nameUK: 'Polonium',     massDecimal: '209', massRounded: '209', faceId: 'Po-U', row: 0, col: 0, isCenter: false },
  { id: 'Rn',  z: 86, symbol: 'Rn', zh: '氡', nameUS: 'Radon',        nameUK: 'Radon',        massDecimal: '222', massRounded: '222', faceId: 'Po-U', row: 0, col: 1, isCenter: false },
  { id: 'Fr',  z: 87, symbol: 'Fr', zh: '钫', nameUS: 'Francium',     nameUK: 'Francium',     massDecimal: '223', massRounded: '223', faceId: 'Po-U', row: 0, col: 2, isCenter: false },
  { id: 'Ra',  z: 88, symbol: 'Ra', zh: '镭', nameUS: 'Radium',       nameUK: 'Radium',       massDecimal: '226', massRounded: '226', faceId: 'Po-U', row: 1, col: 0, isCenter: false },
  { id: 'RAD', z: 85, symbol: '☢',  zh: '',   nameUS: 'Radioactive',  nameUK: 'Radioactive',  massDecimal: '',    massRounded: '',    faceId: 'Po-U', row: 1, col: 1, isCenter: true, isRadiation: true },
  { id: 'Ac',  z: 89, symbol: 'Ac', zh: '锕', nameUS: 'Actinium',     nameUK: 'Actinium',     massDecimal: '227', massRounded: '227', faceId: 'Po-U', row: 1, col: 2, isCenter: false },
  { id: 'Th',  z: 90, symbol: 'Th', zh: '钍', nameUS: 'Thorium',      nameUK: 'Thorium',      massDecimal: '232', massRounded: '232', faceId: 'Po-U', row: 2, col: 0, isCenter: false },
  { id: 'Pa',  z: 91, symbol: 'Pa', zh: '镤', nameUS: 'Protactinium', nameUK: 'Protactinium', massDecimal: '231', massRounded: '231', faceId: 'Po-U', row: 2, col: 1, isCenter: false },
  { id: 'U',   z: 92, symbol: 'U',  zh: '铀', nameUS: 'Uranium',      nameUK: 'Uranium',      massDecimal: '238', massRounded: '238', faceId: 'Po-U', row: 2, col: 2, isCenter: false },
];

export const ELEMENT_BY_ID: Record<string, ElementTile> = Object.fromEntries(
  ELEMENTS.map((el) => [el.id, el])
);

export const ELEMENTS_BY_FACE: Record<ElementFaceId, ElementTile[]> = FACE_ORDER.reduce(
  (acc, faceId) => {
    acc[faceId] = ELEMENTS.filter((e) => e.faceId === faceId).sort(
      (a, b) => a.row * 3 + a.col - (b.row * 3 + b.col)
    );
    return acc;
  },
  {} as Record<ElementFaceId, ElementTile[]>
);

export const CENTER_ELEMENT_BY_FACE: Record<ElementFaceId, ElementTile> = FACE_ORDER.reduce(
  (acc, faceId) => {
    const center = ELEMENTS.find((e) => e.faceId === faceId && e.isCenter)!;
    acc[faceId] = center;
    return acc;
  },
  {} as Record<ElementFaceId, ElementTile>
);

export function getElementAt(faceId: ElementFaceId, row: number, col: number): ElementTile {
  return ELEMENTS_BY_FACE[faceId][row * 3 + col];
}

export const FACE_ACCENT_COLOR: Record<ElementFaceId, string> = {
  'H-F': '#ef4444',
  'Ne-Ar': '#3b82f6',
  'K-Co': '#eab308',
  'Ni-Kr': '#10b981',
  'Ag-Pb': '#a855f7',
  'Po-U': '#94a3b8',
};

export const FACE_LABEL: Record<ElementFaceId, string> = {
  'H-F': 'H–F',
  'Ne-Ar': 'Ne–Ar',
  'K-Co': 'K–Co',
  'Ni-Kr': 'Ni–Kr',
  'Ag-Pb': 'Ag–Pb',
  'Po-U': 'Po–U',
};
