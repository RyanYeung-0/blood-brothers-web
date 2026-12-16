// Persistent RPG State, Familiar Growth/PE Evolution Math, Blood Brothers Rituals, Pacts, Dungeons & Raids

import { TEMPLATE_BY_ID, FAMILIARS, WARLORDS, RARITY_META, RARITY_ORDER } from '../data/roster.js';
import { REALMS, RAID_BOSSES } from '../data/campaign.js';
import { getLeagueForTrophies } from '../data/coliseum.js';
import { FORMATIONS } from '../data/formations.js';

const SAVE_KEY = 'blood_brothers_web_revival_v1';

let uidCounter = Date.now();
function nextUid(prefix = 'fam') {
  uidCounter += 1;
  return `${prefix}_${uidCounter.toString(36)}`;
}

// Authentic Blood Brothers growth curve interpolation
function growthFactor(level, maxLevel, growth = 'normal') {
  if (maxLevel <= 1) return 1;
  const t = Math.max(0, Math.min(1, (level - 1) / (maxLevel - 1)));
  if (growth === 'fast') return Math.pow(t, 0.72);
  if (growth === 'late') return Math.pow(t, 1.32);
  return t;
}

export function getEffectiveRarity(template, stars) {
  if (template.isWarlord) return 'warlord';
  const idx = RARITY_ORDER.indexOf(template.rarity);
  // Evolving 4-star lines to 3*+ promotes rarity tier (e.g. Common -> Uncommon, Rare -> Epic)
  if (template.maxStars === 4 && stars >= 3 && idx >= 0 && idx <= 2) {
    return RARITY_ORDER[idx + 1];
  }
  return template.rarity;
}

export function getMaxLevelForInstance(inst) {
  const tpl = TEMPLATE_BY_ID[inst.templateId];
  if (!tpl) return 30;
  if (tpl.isWarlord) return 99;
  const effRar = getEffectiveRarity(tpl, inst.stars);
  return RARITY_META[effRar]?.maxLv ?? tpl.maxLevel;
}

export function getDisplayName(inst) {
  const tpl = TEMPLATE_BY_ID[inst.templateId];
  if (!tpl) return 'Unknown';
  if (tpl.isWarlord) return tpl.name;
  const suffix = ['', '', ' II', ' Ascended', ' Sovereign'][inst.stars] || '';
  return `${tpl.name}${suffix}`;
}

export function getInstanceSkills(inst) {
  const tpl = TEMPLATE_BY_ID[inst.templateId];
  if (!tpl) return [];
  if (tpl.isWarlord) return inst.customSkills || tpl.defaultSkills;
  // Unlock second skill upon evolving to 3* (or 2* for Legendary/Mythic)
  const evolvedThreshold = tpl.maxStars === 2 ? 2 : 3;
  if (inst.stars >= evolvedThreshold && tpl.evolvedSkills) {
    return tpl.evolvedSkills;
  }
  return tpl.skills;
}

export function computeFamiliarStats(inst) {
  const tpl = TEMPLATE_BY_ID[inst.templateId];
  if (!tpl) return { hp: 1000, atk: 1000, def: 1000, wis: 1000, agi: 1000 };
  const maxLv = getMaxLevelForInstance(inst);
  const gf = growthFactor(inst.level, maxLv, tpl.growth || 'normal');
  // Star evolution multiplier (1* = 1.0, 2* = 1.14, 3* = 1.28, 4* = 1.44)
  const starMult = tpl.isWarlord ? 1.0 : 1 + (inst.stars - 1) * (tpl.maxStars === 2 ? 0.22 : 0.145);

  const stats = {};
  for (const k of ['hp', 'atk', 'def', 'wis', 'agi']) {
    const baseAtLv = (tpl.baseStats[k] + (tpl.maxStats[k] - tpl.baseStats[k]) * gf) * starMult;
    const seedBonus = inst.seedBonus?.[k] || 0;
    const crystalBonus = (inst.crystals?.[k] || 0) * 10;
    stats[k] = Math.round(baseAtLv + seedBonus + crystalBonus);
  }
  return stats;
}

export function computePower(inst) {
  const s = computeFamiliarStats(inst);
  return s.hp + s.atk + s.def + s.wis + s.agi;
}

export function createFamiliarInstance(templateId, opts = {}) {
  const tpl = TEMPLATE_BY_ID[templateId];
  if (!tpl) throw new Error(`Unknown templateId: ${templateId}`);
  const inst = {
    uid: nextUid(tpl.isWarlord ? 'wl' : 'fam'),
    templateId,
    level: opts.level ?? 1,
    xp: 0,
    stars: opts.stars ?? 1,
    skillLevel: opts.skillLevel ?? 1,
    skillXp: 0,
    seedBonus: { hp: 0, atk: 0, def: 0, wis: 0, agi: 0, ...(opts.seedBonus || {}) },
    crystals: { hp: 0, atk: 0, def: 0, wis: 0, agi: 0, ...(opts.crystals || {}) },
    isPE: opts.isPE ?? null, // null = Pact/Base, true = PE, false = NPE
    customSkills: tpl.isWarlord ? [...(opts.customSkills || tpl.defaultSkills)] : null,
    currentHp: null, // null = full HP
  };
  return inst;
}

export function toBattleUnit(inst, overrideMaxHp = null) {
  const tpl = TEMPLATE_BY_ID[inst.templateId];
  const stats = computeFamiliarStats(inst);
  const effRar = getEffectiveRarity(tpl, inst.stars);
  return {
    uid: inst.uid,
    templateId: inst.templateId,
    name: getDisplayName(inst),
    shortName: tpl.shortName,
    img: tpl.img,
    rarity: effRar,
    stars: inst.stars,
    level: inst.level,
    skillLevel: inst.skillLevel,
    isWarlord: !!tpl.isWarlord,
    skills: getInstanceSkills(inst),
    computedStats: stats,
    currentHp: inst.currentHp ?? stats.hp,
    overrideMaxHp,
  };
}

export function xpNeededForLevel(level) {
  return Math.round(110 + level * level * 14);
}

export function skillXpNeededForLevel(skLv) {
  return Math.round(45 + skLv * skLv * 18);
}

export function createNewGame(warlordId) {
  const wl = createFamiliarInstance(warlordId, { level: 12, skillLevel: 3 });
  // Starter squad: 4 classic early familiars so player starts with a full 5-unit brigade!
  const starterIds = [
    'sigiled_skeleton_axeman_ii',
    'goblin_king_ii',
    'wicker_man_ii',
    'infested_minotaur_ii',
  ];
  const starters = starterIds.map((id) => createFamiliarInstance(id, { level: 8, skillLevel: 1 }));
  // Give 2 duplicate Skeletons in vault so player can immediately try Evolution or Blood Brothers!
  const vaultExtras = [
    createFamiliarInstance('sigiled_skeleton_axeman_ii', { level: 30, skillLevel: 1 }),
    createFamiliarInstance('beheading_scarecrow_ii', { level: 5, skillLevel: 1 }),
    createFamiliarInstance('gargoyle_gatekeeper_ii', { level: 6, skillLevel: 1 }),
  ];

  const roster = [wl, ...starters, ...vaultExtras];
  // Put Warlord in center slot (index 2)
  const brigade = [starters[0].uid, starters[1].uid, wl.uid, starters[2].uid, starters[3].uid];

  const raids = {};
  for (const r of RAID_BOSSES) {
    raids[r.id] = { currentHp: r.maxHp, clears: 0, totalDamage: 0 };
  }

  return {
    version: 1,
    warlordUid: wl.uid,
    warlordId,
    gold: 4200,
    bloodCoins: 40,
    pactMarks: 6,
    energy: 30,
    maxEnergy: 30,
    horns: 5,
    goldenHorns: 2,
    shades: 4,
    sanguineShades: 2,
    mandrakes: 3,
    crystals: { hp: 8, atk: 8, def: 8, wis: 8, agi: 8 },
    formationId: 'skein_5',
    unlockedFormations: ['skein_5', 'valley_5', 'tooth_5', 'shield_5'],
    roster,
    brigade,
    clearedZones: [],
    activeRealmIdx: 0,
    activeZoneIdx: 0,
    zoneStep: 0,
    zoneNodeId: 0,
    clearedNodeIds: [0],
    woodChests: 0,
    goldChests: 0,
    morale: 3,
    maxMorale: 3,
    raids,
    pvpRankIdx: 0,
    pvpWins: 0,
    trophies: 80,
    claimedLeagueChests: [],
    raidEventPoints: 0,
    claimedRaidMilestones: [],
    freePactDraws: 2,
    seenStories: [],
    battlesWon: 0,
    evolutionsDone: 0,
    ritualsDone: 0,
  };
}

export function saveGame(state) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.roster || !parsed.warlordUid) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearSave() {
  localStorage.removeItem(SAVE_KEY);
}

export function getBrigadeInstances(state) {
  return state.brigade.map((uid) => state.roster.find((f) => f.uid === uid) || null);
}

export function getTitleBonus(state) {
  return getLeagueForTrophies(state.trophies || 0).titleBonus;
}

export function claimRewardBundle(state, rewards = {}) {
  const parts = [];
  if (rewards.gold) {
    state.gold = (state.gold || 0) + rewards.gold;
    parts.push(`+${rewards.gold.toLocaleString()} Gold`);
  }
  if (rewards.bloodCoins) {
    state.bloodCoins = (state.bloodCoins || 0) + rewards.bloodCoins;
    parts.push(`+${rewards.bloodCoins} Blood Coins`);
  }
  if (rewards.pactMarks) {
    state.pactMarks = (state.pactMarks || 0) + rewards.pactMarks;
    parts.push(`+${rewards.pactMarks} Pact Marks`);
  }
  if (rewards.horns) {
    state.horns = (state.horns || 0) + rewards.horns;
    parts.push(`+${rewards.horns} Horns`);
  }
  if (rewards.goldenHorns) {
    state.goldenHorns = (state.goldenHorns || 0) + rewards.goldenHorns;
    parts.push(`+${rewards.goldenHorns} Gold Horns`);
  }
  if (rewards.shades) {
    state.shades = (state.shades || 0) + rewards.shades;
    parts.push(`+${rewards.shades} Shades`);
  }
  if (rewards.sanguineShades) {
    state.sanguineShades = (state.sanguineShades || 0) + rewards.sanguineShades;
    parts.push(`+${rewards.sanguineShades} Sanguine Shades`);
  }
  if (rewards.mandrakes) {
    state.mandrakes = (state.mandrakes || 0) + rewards.mandrakes;
    parts.push(`+${rewards.mandrakes} Mandrakes`);
  }
  if (rewards.crystals) {
    const statKeys = ['hp', 'atk', 'def', 'wis', 'agi'];
    if (!state.crystals) state.crystals = { hp: 0, atk: 0, def: 0, wis: 0, agi: 0 };
    const base = Math.floor(rewards.crystals / 5);
    const rem = rewards.crystals % 5;
    statKeys.forEach((k, idx) => {
      state.crystals[k] = (state.crystals[k] || 0) + base + (idx < rem ? 1 : 0);
    });
    parts.push(`+${rewards.crystals} Crystals`);
  }
  let familiar = null;
  if (rewards.rewardFamiliar && TEMPLATE_BY_ID[rewards.rewardFamiliar]) {
    familiar = createFamiliarInstance(rewards.rewardFamiliar, { level: 1, stars: 1, skillLevel: 1 });
    state.roster.push(familiar);
    parts.push(`Bound ${getDisplayName(familiar)}!`);
  }
  saveGame(state);
  return { familiar, summary: parts.join(' · ') };
}

export function healAllFamiliars(state) {
  for (const f of state.roster) {
    f.currentHp = null;
  }
}

export function healReserveStep(state) {
  // Authentic BB: Reserve familiars regain 5% Max HP on every dungeon step!
  const activeSet = new Set(state.brigade);
  for (const f of state.roster) {
    if (!activeSet.has(f.uid) && f.currentHp !== null) {
      const maxHp = computeFamiliarStats(f).hp;
      f.currentHp = Math.min(maxHp, f.currentHp + Math.round(maxHp * 0.05));
      if (f.currentHp >= maxHp) f.currentHp = null;
    }
  }
}

export function grantPartyXp(state, xpAmount) {
  const levelUps = [];
  const active = getBrigadeInstances(state).filter(Boolean);
  for (const f of active) {
    const maxLv = getMaxLevelForInstance(f);
    if (f.level >= maxLv) continue;
    f.xp += xpAmount;
    while (f.level < maxLv && f.xp >= xpNeededForLevel(f.level)) {
      f.xp -= xpNeededForLevel(f.level);
      f.level += 1;
      f.currentHp = null; // Authentic BB: leveling up restores full HP!
      levelUps.push({ name: getDisplayName(f), level: f.level, isWarlord: f.uid === state.warlordUid });
      if (f.uid === state.warlordUid) {
        state.energy = state.maxEnergy; // Warlord level-up refills energy!
      }
    }
  }
  return levelUps;
}

// === EVOLUTION RITUAL (Authentic Spawn + Seed with 10% PE / 5% NPE Inheritance) ===
export function previewEvolution(spawn, seed) {
  if (!spawn || !seed || spawn.uid === seed.uid) return null;
  const tpl = TEMPLATE_BY_ID[spawn.templateId];
  if (!tpl || tpl.isWarlord) return null;
  if (spawn.templateId !== seed.templateId) return null;
  if (spawn.stars >= tpl.maxStars) return null;

  const seedMaxLv = getMaxLevelForInstance(seed);
  const isMaxSeed = seed.level >= seedMaxLv;
  const inheritRate = isMaxSeed ? 0.10 : 0.05;
  const seedStats = computeFamiliarStats(seed);

  const nextSeedBonus = {};
  for (const k of ['hp', 'atk', 'def', 'wis', 'agi']) {
    nextSeedBonus[k] = (spawn.seedBonus?.[k] || 0) + Math.round(seedStats[k] * inheritRate);
  }

  const nextStars = Math.min(tpl.maxStars, spawn.stars + 1);
  const previewInst = {
    ...spawn,
    stars: nextStars,
    seedBonus: nextSeedBonus,
    isPE: isMaxSeed && spawn.isPE !== false,
  };
  const cost = 600 * nextStars;
  return {
    previewInst,
    nextStats: computeFamiliarStats(previewInst),
    beforeStats: computeFamiliarStats(spawn),
    isMaxSeed,
    inheritRate,
    cost,
    nextRarity: getEffectiveRarity(tpl, nextStars),
    nextMaxLv: getMaxLevelForInstance(previewInst),
    unlockedNewSkill: getInstanceSkills(previewInst).length > getInstanceSkills(spawn).length,
  };
}

export function performEvolution(state, spawnUid, seedUid) {
  const spawn = state.roster.find((f) => f.uid === spawnUid);
  const seed = state.roster.find((f) => f.uid === seedUid);
  if (state.brigade.includes(seedUid)) {
    return { ok: false, error: 'Remove the Seed familiar from your active Brigade first.' };
  }
  const prev = previewEvolution(spawn, seed);
  if (!prev) return { ok: false, error: 'Invalid Evolution pair. Choose two of the same familiar.' };
  if (state.gold < prev.cost) return { ok: false, error: `Requires ${prev.cost.toLocaleString()} Gold.` };

  state.gold -= prev.cost;
  spawn.stars = prev.previewInst.stars;
  spawn.seedBonus = prev.previewInst.seedBonus;
  spawn.isPE = prev.previewInst.isPE;
  spawn.currentHp = null;
  // Remove seed from roster
  state.roster = state.roster.filter((f) => f.uid !== seedUid);
  state.evolutionsDone += 1;
  saveGame(state);
  return { ok: true, result: spawn, preview: prev };
}

// === BLOOD BROTHERS RITUAL (Skill Leveling Lv.1 -> Lv.20) ===
export function performBloodBrothersRitual(state, masterUid, { sacrificeUids = [], shades = 0, sanguineShades = 0 }) {
  const master = state.roster.find((f) => f.uid === masterUid);
  if (!master) return { ok: false, error: 'Select a Master familiar.' };
  if (master.skillLevel >= 20) return { ok: false, error: 'Skill is already at maximum Lv. 20.' };

  let gainXp = shades * 100 + sanguineShades * 300;
  const sacList = [];
  for (const uid of sacrificeUids) {
    if (uid === masterUid || state.brigade.includes(uid) || uid === state.warlordUid) continue;
    const f = state.roster.find((x) => x.uid === uid);
    if (!f) continue;
    const tpl = TEMPLATE_BY_ID[f.templateId];
    const effRar = getEffectiveRarity(tpl, f.stars);
    let xp = RARITY_META[effRar]?.skillXp ?? 9;
    if (f.templateId === master.templateId) xp += 150; // Same familiar bonus
    gainXp += xp;
    sacList.push(uid);
  }

  if (gainXp <= 0) return { ok: false, error: 'Select at least one familiar or Shade offering.' };
  if (shades > state.shades || sanguineShades > state.sanguineShades) {
    return { ok: false, error: 'Not enough Shade offerings.' };
  }

  const goldCost = 150 + sacList.length * 100 + (shades + sanguineShades) * 80;
  if (state.gold < goldCost) return { ok: false, error: `Requires ${goldCost.toLocaleString()} Gold.` };

  state.gold -= goldCost;
  state.shades -= shades;
  state.sanguineShades -= sanguineShades;
  const sacSet = new Set(sacList);
  state.roster = state.roster.filter((f) => !sacSet.has(f.uid));

  const oldLv = master.skillLevel;
  master.skillXp += gainXp;
  while (master.skillLevel < 20 && master.skillXp >= skillXpNeededForLevel(master.skillLevel)) {
    master.skillXp -= skillXpNeededForLevel(master.skillLevel);
    master.skillLevel += 1;
  }
  if (master.skillLevel >= 20) master.skillXp = 0;

  state.ritualsDone += 1;
  saveGame(state);
  return { ok: true, gainXp, oldLv, newLv: master.skillLevel, master };
}

// === EMPOWER (Stat Crystals, up to 100 per stat) ===
export function empowerFamiliar(state, famUid, statKey, count = 1) {
  const fam = state.roster.find((f) => f.uid === famUid);
  if (!fam) return { ok: false, error: 'Familiar not found.' };
  const avail = state.crystals[statKey] || 0;
  const current = fam.crystals[statKey] || 0;
  const toApply = Math.min(count, avail, 100 - current);
  if (toApply <= 0) return { ok: false, error: current >= 100 ? 'Stat already max empowered (+1000).' : 'No crystals available.' };
  state.crystals[statKey] -= toApply;
  fam.crystals[statKey] = current + toApply;
  fam.currentHp = null;
  saveGame(state);
  return { ok: true, applied: toApply, fam };
}

// === QUICK TRAIN / MERGE XP (Spend Gold to level familiar up for PE Evolution) ===
export function trainFamiliarToNextOrMax(state, famUid, toMax = false) {
  const fam = state.roster.find((f) => f.uid === famUid);
  if (!fam) return { ok: false, error: 'Familiar not found.' };
  const maxLv = getMaxLevelForInstance(fam);
  if (fam.level >= maxLv) return { ok: false, error: 'Already at Max Level.' };
  const levelsToGain = toMax ? maxLv - fam.level : Math.min(5, maxLv - fam.level);
  const cost = levelsToGain * 75;
  if (state.gold < cost) return { ok: false, error: `Requires ${cost.toLocaleString()} Gold.` };
  state.gold -= cost;
  fam.level += levelsToGain;
  fam.xp = 0;
  fam.currentHp = null;
  saveGame(state);
  return { ok: true, levelsGained: levelsToGain, newLevel: fam.level };
}

// === PACTS (Summoning Shrine) ===
export function drawPact(state, tier, count = 1, useFree = false) {
  const pools = {
    silver: {
      currency: 'gold',
      cost: 700 * count,
      weights: [
        ['common', 54],
        ['uncommon', 31],
        ['rare', 13],
        ['epic', 2],
      ],
    },
    gold: {
      currency: 'pactMarks',
      cost: 1 * count,
      weights: [
        ['uncommon', 26],
        ['rare', 44],
        ['epic', 24],
        ['legendary', 6],
      ],
    },
    blood: {
      currency: 'bloodCoins',
      cost: 15 * count,
      weights: [
        ['epic', 58],
        ['legendary', 32],
        ['mythic', 10],
      ],
    },
  };

  let cfg = pools[tier];
  if (useFree) {
    if ((state.freePactDraws || 0) < count) {
      return { ok: false, error: 'No Free Blood Pact draws remaining.' };
    }
    cfg = pools.blood;
    state.freePactDraws -= count;
  } else {
    if (!cfg) return { ok: false, error: 'Unknown Pact tier.' };
    if (state[cfg.currency] < cfg.cost) {
      const label = cfg.currency === 'gold' ? 'Gold' : cfg.currency === 'pactMarks' ? 'Pact Marks' : 'Blood Coins';
      return { ok: false, error: `Need ${cfg.cost.toLocaleString()} ${label}.` };
    }
    state[cfg.currency] -= cfg.cost;
  }

  const drawn = [];
  for (let i = 0; i < count; i++) {
    let r = Math.random() * 100;
    let chosenRar = cfg.weights[0][0];
    for (const [rar, w] of cfg.weights) {
      r -= w;
      if (r <= 0) {
        chosenRar = rar;
        break;
      }
    }
    const candidates = FAMILIARS.filter((f) => f.rarity === chosenRar);
    const tpl = candidates[Math.floor(Math.random() * candidates.length)];
    const inst = createFamiliarInstance(tpl.id, { level: 1, stars: 1, skillLevel: 1 });
    state.roster.push(inst);
    drawn.push(inst);
  }
  saveGame(state);
  return { ok: true, drawn };
}

// === ENEMY BRIGADE BUILDER FOR DUNGEONS / BOSSES (Uses Area's Wiki Encounter Table!) ===
export function buildDungeonEncounter(realmIdx, zoneIdx, isBoss = false, leadMonsterId = null) {
  const realm = REALMS[realmIdx];
  const zone = realm.zones[zoneIdx];
  const tableIds = zone.encounterTable && zone.encounterTable.length > 0 ? zone.encounterTable : FAMILIARS.filter((f) => f.realm === realmIdx).map((f) => f.id);
  const units = [];
  for (let i = 0; i < 5; i++) {
    if (isBoss && i === 2) {
      const bossInst = createFamiliarInstance(zone.boss, {
        level: Math.min(99, zone.enemyLevel + 5),
        stars: zone.enemyStars,
        skillLevel: Math.min(18, 2 + realmIdx * 3),
      });
      units.push(toBattleUnit(bossInst));
    } else if (!isBoss && i === 2 && leadMonsterId && TEMPLATE_BY_ID[leadMonsterId]) {
      const leadInst = createFamiliarInstance(leadMonsterId, {
        level: zone.enemyLevel,
        stars: Math.min(TEMPLATE_BY_ID[leadMonsterId].maxStars, zone.enemyStars),
        skillLevel: Math.min(14, 1 + realmIdx * 2),
      });
      units.push(toBattleUnit(leadInst));
    } else {
      const pickId = tableIds[Math.floor(Math.random() * tableIds.length)];
      const tpl = TEMPLATE_BY_ID[pickId] || FAMILIARS[0];
      const inst = createFamiliarInstance(tpl.id, {
        level: Math.max(1, zone.enemyLevel - (isBoss ? 0 : 2)),
        stars: Math.min(tpl.maxStars, Math.max(1, zone.enemyStars - (isBoss ? 0 : 1))),
        skillLevel: Math.min(14, 1 + realmIdx * 2),
      });
      units.push(toBattleUnit(inst));
    }
  }
  return {
    units,
    formationId: zone.formation,
    bg: realm.bg,
    title: isBoss ? `Zone Boss — ${zone.name}` : `Ambush — ${zone.name}`,
    capturableTemplateId: isBoss ? zone.boss : leadMonsterId || units[2].templateId,
  };
}

export function buildRaidBossUnit(raidDef, currentHp) {
  const tpl = TEMPLATE_BY_ID[raidDef.templateId];
  return {
    uid: raidDef.id,
    templateId: raidDef.templateId,
    name: raidDef.name,
    shortName: tpl.shortName,
    img: tpl.img,
    rarity: 'mythic',
    stars: 2,
    level: 99,
    skillLevel: 12,
    isWarlord: false,
    skills: raidDef.skills,
    computedStats: { hp: raidDef.maxHp, ...raidDef.stats },
    currentHp,
    overrideMaxHp: raidDef.maxHp,
  };
}

export function buildPvpRivalBrigade(rivalDef) {
  const lv = rivalDef.level || 20;
  const starsVal = rivalDef.stars || 1;
  return (rivalDef.squad || []).map((tplId) => {
    const tpl = TEMPLATE_BY_ID[tplId] || FAMILIARS[0];
    const safeStars = tpl.isWarlord ? 1 : Math.min(tpl.maxStars || 1, starsVal);
    const maxLv = getMaxLevelForInstance({ templateId: tpl.id, stars: safeStars });
    const inst = createFamiliarInstance(tpl.id, {
      level: Math.min(maxLv, lv),
      stars: safeStars,
      skillLevel: Math.min(18, 2 + Math.round(lv / 6)),
    });
    return toBattleUnit(inst);
  });
}

export function unlockFormationsForRealm(state, realmIdx) {
  const realm = REALMS[realmIdx];
  const newlyUnlocked = [];
  for (const fid of realm.unlocksFormations || []) {
    if (!state.unlockedFormations.includes(fid)) {
      state.unlockedFormations.push(fid);
      const f = FORMATIONS.find((x) => x.id === fid);
      if (f) newlyUnlocked.push(f.name);
    }
  }
  return newlyUnlocked;
}
