// Authentic Blood Brothers 5-Familiar Formations
// Row values: 1 = Front (+20% dealt / +20% taken), 2 = Mid (0%), 3 = Rear (-20% dealt / -20% taken)

export const ROW = {
  FRONT: 1,
  MID: 2,
  REAR: 3,
};

export const ROW_INFO = {
  1: { code: 'F', label: 'Front', mult: 1.2, cls: 'row-front' },
  2: { code: 'M', label: 'Mid', mult: 1.0, cls: 'row-mid' },
  3: { code: 'R', label: 'Rear', mult: 0.8, cls: 'row-rear' },
};

// Universal opening skill proc order from Blood Brothers (Rear left->right, Mid, Front)
export const UNI_PROC_ORDER = {
  3: [1, 2, 3, 4, 5],
  2: [6, 7, 8, 9, 10],
  1: [11, 12, 13, 14, 15],
};

export const FORMATIONS = [
  {
    id: 'skein_5',
    name: '5-Skein',
    rows: [3, 2, 1, 2, 3],
    desc: 'Classic spearhead: 1 vanguard tank in Front, 2 Mid flanks, 2 Rear mages.',
    unlockRealm: 0,
  },
  {
    id: 'valley_5',
    name: '5-Valley',
    rows: [1, 2, 3, 2, 1],
    desc: 'Twin Front flanks shielding a protected Rear commander in the center.',
    unlockRealm: 0,
  },
  {
    id: 'tooth_5',
    name: '5-Tooth',
    rows: [1, 3, 1, 3, 1],
    desc: 'Aggressive sawtooth line: 3 Front bruisers paired with 2 Rear casters.',
    unlockRealm: 0,
  },
  {
    id: 'shield_5',
    name: '5-Shield',
    rows: [1, 1, 3, 1, 1],
    desc: 'Four Frontline warriors guarding a single crucial Rear buffer or healer.',
    unlockRealm: 0,
  },
  {
    id: 'wave_5',
    name: '5-Wave',
    rows: [3, 1, 2, 1, 3],
    desc: 'Balanced wave with twin Front strikers and protected outer Rear wings.',
    unlockRealm: 1,
  },
  {
    id: 'front_5',
    name: '5-Front',
    rows: [1, 1, 1, 1, 1],
    desc: 'All-out berserker charge: +20% physical damage dealt and received across all slots.',
    unlockRealm: 2,
  },
  {
    id: 'mid_5',
    name: '5-Mid',
    rows: [2, 2, 2, 2, 2],
    desc: 'Disciplined neutral phalanx with no positional penalties.',
    unlockRealm: 2,
  },
  {
    id: 'rear_5',
    name: '5-Rear',
    rows: [3, 3, 3, 3, 3],
    desc: 'Fortress mage wall: -20% physical damage taken; ideal for WIS & position-independent teams.',
    unlockRealm: 2,
  },
  {
    id: 'pike_5',
    name: '5-Pike',
    rows: [3, 3, 1, 3, 3],
    desc: 'Single Frontline protector (Cloak & Dagger / Payback) shielding 4 Rear artillery.',
    unlockRealm: 3,
  },
  {
    id: 'pincer_5',
    name: '5-Pincer',
    rows: [3, 1, 3, 1, 3],
    desc: 'Twin Front disruptors backed by three Rear specialists.',
    unlockRealm: 4,
  },
  {
    id: 'saw_5',
    name: '5-Saw',
    rows: [1, 3, 2, 3, 1],
    desc: 'Outer Front attackers with a balanced Mid anchor and recessed flanks.',
    unlockRealm: 4,
  },
  {
    id: 'hydra_5',
    name: '5-Hydra',
    rows: [3, 3, 1, 1, 1],
    desc: 'Asymmetric assault: 2 Rear casters on the left, 3 Front crushers on the right.',
    unlockRealm: 4,
  },
];

export const FORMATIONS_BY_ID = Object.fromEntries(FORMATIONS.map((f) => [f.id, f]));

export function getPositionMultiplier(row) {
  return ROW_INFO[row]?.mult ?? 1.0;
}
