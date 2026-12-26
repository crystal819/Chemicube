export type TutorialTrackId = 'cfop' | 'lbl' | 'centers';

export interface TutorialAlgorithm {
  name: string;
  moves: string[];
  description: string;
}

export interface TutorialStep {
  id: string;
  title: string;
  subtitle: string;
  summary: string;
  chemicubeTip: string;
  /** Optional demo moves to animate forward on the solved preview cube */
  demoMoves: string[];
  /** If true, start the preview by applying the inverse of demoMoves so running demoMoves SOLVES it! */
  setupInverse?: boolean;
  /** Optional custom center-only offsets to illustrate twisted centers directly */
  centerTwistDemo?: { U?: 0 | 1 | 2 | 3; R?: 0 | 1 | 2 | 3; F?: 0 | 1 | 2 | 3; D?: 0 | 1 | 2 | 3; L?: 0 | 1 | 2 | 3; B?: 0 | 1 | 2 | 3 };
  algorithms: TutorialAlgorithm[];
}

export interface TutorialTrack {
  id: TutorialTrackId;
  title: string;
  badge: string;
  description: string;
  steps: TutorialStep[];
}

export const TUTORIAL_TRACKS: TutorialTrack[] = [
  {
    id: 'cfop',
    title: 'CFOP (Fridrich)',
    badge: 'Speed Method',
    description:
      'The most popular speedcubing method — solve faster by building the first two layers together, then orienting and permuting the last layer.',
    steps: [
      {
        id: 'cfop-cross',
        title: '1. Cross (Pick Your Base)',
        subtitle: 'Solve 4 edge pieces around your bottom center',
        summary:
          'Choose a consistent base face (e.g., Red H–F or Green Ni–Kr) and keep it on D throughout the solve. Form a plus (+) of its 4 matching edge pieces, aligning each edge’s side element with the adjacent center.',
        chemicubeTip:
          'In Free Play, select your CFOP base face! U/D lock to your base and F/L/R/B automatically follow the camera angle. Bonus: align your base center upright BEFORE finishing the cross to save moves later.',
        demoMoves: ["F", "R'", "D'", "R", "F2"],
        setupInverse: true,
        algorithms: [
          {
            name: 'Flip Bad Edge into D',
            moves: ["F'", "U'", "R", "U"],
            description: 'Inserts a front-top edge cleanly into the bottom cross.',
          },
          {
            name: 'Kick Misplaced Cross Edge',
            moves: ['D', "R'", "D'"],
            description: 'Shifts D layer to slot a cross edge in the right neighbor position.',
          },
        ],
      },
      {
        id: 'cfop-f2l',
        title: '2. F2L (First Two Layers)',
        subtitle: 'Pair a bottom corner with its middle edge',
        summary:
          'Instead of solving corners and middle edges separately, pair each corner from your base face with its matching middle-layer edge in the U layer, then insert the pair into its slot.',
        chemicubeTip:
          'Use the nebula glow AND element grouping to spot pairs fast—for example, edges belonging to Ni–Kr (59–84) never mix with H–F (1–19). Ignore text upside-downness during pairing; F2L pieces only have one legal physical orientation.',
        demoMoves: ['R', 'U', "R'"],
        setupInverse: true,
        algorithms: [
          {
            name: 'Basic Right Insert',
            moves: ['R', 'U', "R'"],
            description: 'Inserts a joined front-right F2L pair cleanly into the FR slot.',
          },
          {
            name: 'Basic Left Insert',
            moves: ["L'", "U'", 'L'],
            description: 'Mirror insert for the front-left FL slot.',
          },
          {
            name: 'Separate & Pair (Sexy Move)',
            moves: ['R', 'U', "R'", "U'"],
            description: 'Universal trigger to pop out or orient a stubborn corner-edge pair.',
          },
        ],
      },
      {
        id: 'cfop-oll',
        title: '3. OLL (Orient Last Layer)',
        subtitle: 'Bring the entire top face color upward',
        summary:
          'Use 2-Look OLL to start: first make the top cross (dot, L-shape, or line), then orient the 4 top corners using Sune or Antisune until every sticker on the U face shares the same nebula color.',
        chemicubeTip:
          'Enable "Face Borders" in the left rail if dark blue (Ne–Ar) and dark slate (Po–U) look similar under warm lighting—the outer border color makes OLL pattern recognition instant.',
        demoMoves: ['R', 'U', "R'", 'U', 'R', 'U2', "R'"],
        setupInverse: true,
        algorithms: [
          {
            name: 'Line → Cross',
            moves: ['F', 'R', 'U', "R'", "U'", "F'"],
            description: 'Solves top-layer edge orientation from a horizontal bar.',
          },
          {
            name: 'Sune (Corner Orientation)',
            moves: ['R', 'U', "R'", 'U', 'R', 'U2', "R'"],
            description: 'Core 2-Look OLL trigger when 1 corner is oriented on the front-left.',
          },
          {
            name: 'Antisune',
            moves: ['R', 'U2', "R'", "U'", 'R', "U'", "R'"],
            description: 'Inverse of Sune for the opposite last-layer corner case.',
          },
        ],
      },
      {
        id: 'cfop-pll',
        title: '4. PLL (Permute Last Layer)',
        subtitle: 'Move the top pieces into their exact element slots',
        summary:
          'Finish the standard 3×3 solve by swapping corners first (T-Perm or Y-Perm), then cycling the last 3 edges (Ua/Ub-Perm). After PLL, all 54 elements sit in the right slots—only centers may still be rotated!',
        chemicubeTip:
          'Be careful with rounded mass collisions on the TikTok print: Ca and Ar both show 40, and Ni and Co both show 59! Always verify the symbol, not just the mass number.',
        demoMoves: ['R', 'U', "R'", "U'", "R'", 'F', 'R2', "U'", "R'", "U'", 'R', 'U', "R'", "F'"],
        setupInverse: true,
        algorithms: [
          {
            name: 'T-Perm (Swap 2 Adj. Corners + 2 Edges)',
            moves: ['R', 'U', "R'", "U'", "R'", 'F', 'R2', "U'", "R'", "U'", 'R', 'U', "R'", "F'"],
            description: 'Classic fast PLL swap for adjacent corners on the right side.',
          },
          {
            name: 'Ua-Perm (Cycle 3 Edges CCW)',
            moves: ['M2', 'U', 'M', 'U2', "M'", 'U', 'M2'],
            description: 'Fast MU edge cycle—note that M slice turns affect center orientation too!',
          },
        ],
      },
    ],
  },
  {
    id: 'lbl',
    title: 'Beginner (Layer-by-Layer)',
    badge: 'Easiest Start',
    description:
      'A gentle, low-memorization method using only a few repeatable triggers. Ideal for your very first solve on the Chemicube.',
    steps: [
      {
        id: 'lbl-cross',
        title: '1. Daisy & First Cross',
        subtitle: 'Match 4 edges around the starting center',
        summary:
          'Place the 4 edges of your starting face on the opposite U layer (around the opposite center) to form a "daisy", align each edge’s side symbol with its matching center, and spin it down 180°.',
        chemicubeTip:
          'For example, if solving from Red (H–F), look for H/He/Li/Be/C/N/O/F edge pieces: He, Be, C, and O are the 4 cross edges (each has a single letter or He).',
        demoMoves: ['F2', 'R2', 'B2', 'L2'],
        setupInverse: true,
        algorithms: [
          {
            name: 'Drop Aligned Edge',
            moves: ['F2'],
            description: 'Once an edge’s side matches the Front center, spin F twice to seat it.',
          },
        ],
      },
      {
        id: 'lbl-corners',
        title: '2. First-Layer Corners',
        subtitle: 'Repeat one 4-move trigger until seated',
        summary:
          'Hold the solved cross on the bottom (D). Place a bottom-layer corner directly above its destination slot in the U layer, then repeat the Right Trigger (R U R\' U\') 1, 3, or 5 times until it locks in correctly.',
        chemicubeTip:
          'Turn on "Text Ticks" in the left rail so you can immediately verify whether each seated piece’s printed text points cleanly toward the matching face.',
        demoMoves: ['R', 'U', "R'", "U'"],
        setupInverse: true,
        algorithms: [
          {
            name: 'Right Trigger (Sexy Move)',
            moves: ['R', 'U', "R'", "U'"],
            description: 'Repeat 1–5× to drop the front-right corner into the bottom layer.',
          },
          {
            name: 'Left Trigger',
            moves: ["L'", "U'", 'L', 'U'],
            description: 'Mirror trigger for inserting into the front-left corner slot.',
          },
        ],
      },
      {
        id: 'lbl-middle',
        title: '3. Middle-Layer Edges',
        subtitle: 'Slide the 4 side edges into the equator',
        summary:
          'Find an edge in the top layer that does NOT belong to the top face. Line up its front sticker with the matching center, push it away from its target side, run the target side’s trigger, and re-insert the corner.',
        chemicubeTip:
          'If an edge is stuck backwards inside a middle slot, simply insert any U-layer edge into that slot to pop it out, then re-insert properly.',
        demoMoves: ['U', 'R', "U'", "R'", "U'", "F'", 'U', 'F'],
        setupInverse: true,
        algorithms: [
          {
            name: 'Insert Edge to Right',
            moves: ['U', 'R', "U'", "R'", "U'", "F'", 'U', 'F'],
            description: 'Moves the matched UF edge cleanly into the FR middle slot.',
          },
          {
            name: 'Insert Edge to Left',
            moves: ["U'", "L'", 'U', 'L', 'U', 'F', "U'", "F'"],
            description: 'Moves the matched UF edge cleanly into the FL middle slot.',
          },
        ],
      },
      {
        id: 'lbl-last',
        title: '4. Last Layer & Finish',
        subtitle: 'Top cross, swap corners, twist yellow/top down',
        summary:
          'Form the top cross with F (R U R\' U\') F\', line up top edges with Sune, place corners with U R U\' L\' U R\' U\' L, then flip the cube and finish each corner orientation with R U R\' U\'.',
        chemicubeTip:
          'Remember: after solving the last corner, your outer cube is solved—head straight to the Center Orientation track to fix any sideways or upside-down center symbols!',
        demoMoves: ['U', 'R', "U'", "L'", 'U', "R'", "U'", 'L'],
        setupInverse: true,
        algorithms: [
          {
            name: 'Niklas (Cycle 3 Top Corners)',
            moves: ['U', 'R', "U'", "L'", 'U', "R'", "U'", 'L'],
            description: 'Keeps the front-right corner fixed and cycles the other 3 corners.',
          },
          {
            name: 'Twist Corner (Repeat 2× or 4×)',
            moves: ['R', 'U', "R'", "U'"],
            description: 'Rotate ONLY the D layer between corners—never rotate the whole cube.',
          },
        ],
      },
    ],
  },
  {
    id: 'centers',
    title: 'Center Orientation',
    badge: 'Chemicube Essential',
    description:
      'Regular 3×3 solvers ignore center rotations. Master these 3 pure algorithms to fix every misaligned chemical center cap (and the ☢ trefoil!).',
    steps: [
      {
        id: 'center-why',
        title: '1. Why Centers Twist & Parity',
        subtitle: 'Supercube rule: total quarter-turns must be even',
        summary:
          'Every 90° face turn rotates that face’s center by 90°. Once corners and edges are solved, the sum of all 6 center offsets (in 90° steps) MUST be even. A single 90° twisted center is physically impossible unless a cap was popped off.',
        chemicubeTip:
          'Even the radioactive trefoil (☢) on Po–U has 3-fold symmetry (120°), which does NOT divide 90° turns—so 90°, 180°, and 270° all look distinct! Only at 0° does the top wedge point straight up.',
        demoMoves: ['M', 'E', "M'", 'U', 'M', "E'", "M'", "U'"],
        centerTwistDemo: { U: 1, L: 3 },
        algorithms: [
          {
            name: 'Valid Center States (Even Σ)',
            moves: [],
            description: 'One center 180° (Σ=2), two centers ±90° (Σ=0), two centers 180° (Σ=4), or four 90° (Σ=4).',
          },
          {
            name: 'Impossible State (Odd Σ)',
            moves: [],
            description: 'Single center 90° (Σ=1) or one 180° + one 90° (Σ=3) means a popped cap or typo.',
          },
        ],
      },
      {
        id: 'center-180',
        title: '2. Single Center 180°',
        subtitle: 'Flip ONLY the top (U) center upside down',
        summary:
          'Hold the single upside-down center on the U face and run the 12-move sequence (R L U2 R\' L\' U) twice. All 8 corners, 12 edges, and the other 5 centers remain untouched.',
        chemicubeTip:
          'Need a super easy version to memorize under pressure? (R U R\' U) × 5 does the exact same 180° twist on U—it’s 20 moves, just repeating the Right Trigger five times!',
        demoMoves: ['R', 'L', 'U2', "R'", "L'", 'U', 'R', 'L', 'U2', "R'", "L'", 'U'],
        centerTwistDemo: { U: 2 },
        algorithms: [
          {
            name: 'Short 180° Twist (12 moves)',
            moves: ['R', 'L', 'U2', "R'", "L'", 'U', 'R', 'L', 'U2', "R'", "L'", 'U'],
            description: 'Rotates U center 180°. All other pieces stay solved.',
          },
          {
            name: 'Intuitive Alternative (20 moves)',
            moves: ['R', 'U', "R'", 'U', 'R', 'U', "R'", 'U', 'R', 'U', "R'", 'U', 'R', 'U', "R'", 'U', 'R', 'U', "R'", 'U'],
            description: 'Literally (R U R\' U) × 5—great for memory if you forget the 12-move alg.',
          },
        ],
      },
      {
        id: 'center-adj-90',
        title: '3. Two Adjacent Centers ±90°',
        subtitle: 'The pure 8-move slice commutator',
        summary:
          'Hold one twisted center on L (needs +90° CW) and the other on U (needs −90° CCW). Run M E M\' U M E\' M\' U\'. Reverse it to flip the directions (U CW, L CCW).',
        chemicubeTip:
          'Remember slice directions: M follows L (down in front), E follows D (left-to-right in front). Keep the amber twist rings turned ON while practicing!',
        demoMoves: ['M', 'E', "M'", 'U', 'M', "E'", "M'", "U'"],
        centerTwistDemo: { U: 1, L: 3 },
        algorithms: [
          {
            name: 'L CW · U CCW (8 moves)',
            moves: ['M', 'E', "M'", 'U', 'M', "E'", "M'", "U'"],
            description: 'Turns L center +90° clockwise and U center 90° counter-clockwise.',
          },
          {
            name: 'U CW · L CCW (8 moves)',
            moves: ['U', 'M', 'E', "M'", "U'", 'M', "E'", "M'"],
            description: 'Turns U center +90° clockwise and L center 90° counter-clockwise.',
          },
        ],
      },
      {
        id: 'center-adj-180',
        title: '4. Two Adjacent Centers 180°',
        subtitle: 'Half-turn commutator saves 16 moves!',
        summary:
          'Instead of running the single-center 180° algorithm twice (24 moves), swap U/U\' for U2 in the slice commutator to flip BOTH adjacent centers 180° in just 8 moves.',
        chemicubeTip:
          'You can even use the Optimal Solver mode in the Solve tab—it tests 19 diverse Kociemba paths and picks whichever leaves the fewest twisted centers automatically!',
        demoMoves: ['M', 'E', "M'", 'U2', 'M', "E'", "M'", 'U2'],
        centerTwistDemo: { U: 2, L: 2 },
        algorithms: [
          {
            name: 'L 180° · U 180° (8 moves)',
            moves: ['M', 'E', "M'", 'U2', 'M', "E'", "M'", 'U2'],
            description: 'Flips both L and U centers upside down simultaneously.',
          },
        ],
      },
    ],
  },
];
