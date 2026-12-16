// Authentic Blood Brothers Turn-Based Battle Engine
// Models: Opening phase (Universal Proc Order), AGI Turn Order, Front/Mid/Rear multipliers,
// Physical (0.4*DEF) & Magical (0.2*(DEF+WIS)) mitigation, Buffs/Debuffs, Wards,
// Reactive Skills (Payback, Cloak & Dagger, Shield & Dagger, Grin & Bear It, Syphon, Curse Foil),
// Afflictions (Paralyze, Poison), Raid Bosses, and Instant Monte Carlo Simulation.

import { FORMATIONS_BY_ID, ROW, UNI_PROC_ORDER, getPositionMultiplier } from '../data/formations.js';
import { SKILLS, getEffectiveProcRate, getEffectiveSkillMod } from '../data/skills.js';

function randRange(min, max) {
  return min + Math.random() * (max - min);
}

function pickRandomN(arr, n) {
  const copy = [...arr];
  const out = [];
  while (copy.length > 0 && out.length < n) {
    const idx = Math.floor(Math.random() * copy.length);
    out.push(copy.splice(idx, 1)[0]);
  }
  return out;
}

// Authentic Fork target selection (4-2-1-3-5 around center slot)
function selectTargets(caster, enemies, allies, range) {
  const aliveEnemies = enemies.filter((u) => u && u.hp > 0);
  const aliveAllies = allies.filter((u) => u && u.hp > 0);
  if (range === 'all_allies') return aliveAllies;
  if (range === 'self_adj') {
    return aliveAllies.filter((u) => Math.abs(u.slot - caster.slot) <= 1);
  }
  if (range === 'all_enemies') return aliveEnemies;
  if (aliveEnemies.length === 0) return [];

  if (range === 'single') {
    // Prefer enemy directly opposite or closest slot
    const sorted = [...aliveEnemies].sort(
      (a, b) => Math.abs(a.slot - caster.slot) - Math.abs(b.slot - caster.slot) || Math.random() - 0.5
    );
    return [sorted[0]];
  }
  if (range === 'two_enemies') return pickRandomN(aliveEnemies, 2);
  if (range === 'three_enemies') return pickRandomN(aliveEnemies, 3);
  if (range === 'fork_3') {
    const center = aliveEnemies.reduce((best, cur) =>
      Math.abs(cur.slot - caster.slot) < Math.abs(best.slot - caster.slot) ? cur : best
    );
    const fork = aliveEnemies.filter((u) => Math.abs(u.slot - center.slot) <= 1);
    return fork.slice(0, 3);
  }
  if (range === 'random_multi') {
    return [aliveEnemies[Math.floor(Math.random() * aliveEnemies.length)]];
  }
  return [aliveEnemies[0]];
}

function makeCombatant(unitData, side, slot, row, isRaidBoss = false, statMult = 1.0) {
  const base = unitData.computedStats;
  const maxHp = Math.round(unitData.overrideMaxHp ?? base.hp * statMult);
  const startHp = Math.min(maxHp, Math.round(unitData.currentHp ?? maxHp));
  return {
    uid: `${side}_${slot}_${unitData.uid || unitData.templateId}`,
    sourceUid: unitData.uid || null,
    templateId: unitData.templateId,
    name: unitData.name,
    shortName: unitData.shortName || unitData.name,
    img: unitData.img,
    rarity: unitData.rarity,
    stars: unitData.stars || 1,
    level: unitData.level || 1,
    skillLevel: unitData.skillLevel || 1,
    isWarlord: !!unitData.isWarlord,
    isRaidBoss,
    side, // 'player' | 'enemy'
    slot, // 0..4
    row,  // 1 Front, 2 Mid, 3 Rear
    maxHp,
    hp: startHp,
    base: {
      atk: Math.round(base.atk * statMult),
      def: Math.round(base.def), // DEF does not scale with title/all-out in classic BB
      wis: Math.round(base.wis * statMult),
      agi: Math.round(base.agi * statMult),
    },
    mod: { atk: 0, def: 0, wis: 0, agi: 0 },
    wards: { physical: 0, magical: 0 },
    afflictions: { paralyze: false, poison: 0 },
    skills: (unitData.skills || []).map((id) => SKILLS[id]).filter(Boolean),
    survivedUsed: false,
  };
}

function getStat(u, stat) {
  return Math.max(100, Math.round(u.base[stat] + u.mod[stat]));
}

function calcDamage(attacker, target, skill, skillMod) {
  const calc = skill ? skill.calc : 'atk';
  let atkVal = getStat(attacker, 'atk');
  if (calc === 'wis') atkVal = getStat(attacker, 'wis');
  else if (calc === 'agi') atkVal = getStat(attacker, 'agi');

  let mitigation;
  if (calc === 'wis') {
    mitigation = 0.2 * (getStat(target, 'def') + getStat(target, 'wis'));
  } else {
    mitigation = 0.4 * getStat(target, 'def');
  }

  let raw = atkVal * skillMod - mitigation;
  const minFloor = Math.max(85, atkVal * skillMod * 0.14);
  raw = Math.max(minFloor, raw);

  // Position multipliers apply unless skill is WIS or position-independent
  const posIndep = calc === 'wis' || (skill && skill.posIndependent);
  let posMult = 1.0;
  if (!posIndep) {
    const atkPos = getPositionMultiplier(attacker.row);
    const defPos = target.isRaidBoss ? 1.2 : getPositionMultiplier(target.row);
    posMult = atkPos * defPos;
  }

  const wardType = skill?.wardType || (calc === 'wis' ? 'magical' : 'physical');
  const wardPct = target.wards[wardType] || 0;
  const wardMult = Math.max(0.2, 1 - wardPct);

  const variance = randRange(0.9, 1.1);
  return {
    damage: Math.max(1, Math.round(raw * posMult * wardMult * variance)),
    warded: wardPct > 0,
    wardType,
  };
}

export function runBattle({
  playerUnits,
  playerFormationId = 'skein_5',
  enemyUnits,
  enemyFormationId = 'skein_5',
  bg = './art/bg/ruins01.webp',
  title = 'Skirmish',
  isRaid = false,
  allOut = false,
  titleBonus = 1.0,
  maxRounds = 10,
}) {
  const pForm = FORMATIONS_BY_ID[playerFormationId] || FORMATIONS_BY_ID.skein_5;
  const eForm = FORMATIONS_BY_ID[enemyFormationId] || FORMATIONS_BY_ID.skein_5;

  const playerMult = titleBonus * (allOut ? 1.5 : 1.0);

  const players = [];
  for (let i = 0; i < 5; i++) {
    const u = playerUnits[i];
    if (u) {
      players.push(makeCombatant(u, 'player', i, pForm.rows[i], false, playerMult));
    } else {
      players.push(null);
    }
  }

  const enemies = [];
  for (let i = 0; i < 5; i++) {
    const u = enemyUnits[i];
    if (u) {
      const row = isRaid ? ROW.FRONT : eForm.rows[i];
      enemies.push(makeCombatant(u, 'enemy', i, row, isRaid, 1.0));
    } else {
      enemies.push(null);
    }
  }

  const initialSnapshot = {
    bg,
    title,
    isRaid,
    allOut,
    playerFormation: pForm,
    enemyFormation: eForm,
    players: players.map((u) => (u ? snapshotUnit(u) : null)),
    enemies: enemies.map((u) => (u ? snapshotUnit(u) : null)),
  };

  const events = [];
  const allUnits = () => [...players, ...enemies].filter(Boolean);
  const aliveSide = (side) => (side === 'player' ? players : enemies).filter((u) => u && u.hp > 0);
  const getSide = (side) => (side === 'player' ? players : enemies);
  const getOppSide = (side) => (side === 'player' ? enemies : players);

  let totalPlayerDamage = 0;

  function applyDamageWithReactives(attacker, initialTarget, skill, skillMod, isCounter = false) {
    if (!initialTarget || initialTarget.hp <= 0) return;

    let target = initialTarget;
    let dmgMult = 1.0;
    let interceptor = null;
    let interceptSkill = null;

    // 1. Check ally Protect / Intercept reactive skills (Cloak & Dagger, Shield & Dagger)
    if (!isCounter && (!skill || skill.range === 'single' || skill.range === 'two_enemies' || skill.range === 'random_multi')) {
      const targetAllies = aliveSide(target.side).filter((u) => u.uid !== target.uid && !u.afflictions.paralyze);
      for (const ally of targetAllies) {
        const prot = ally.skills.find((s) => s.category === 'reactive' && s.calc === 'protect_counter');
        if (prot && Math.random() * 100 < getEffectiveProcRate(prot, ally.skillLevel)) {
          interceptor = ally;
          interceptSkill = prot;
          target = ally;
          dmgMult = 1 - (prot.dmgReduction || 0.25);
          events.push({
            type: 'intercept',
            protectorUid: ally.uid,
            originalTargetUid: initialTarget.uid,
            skillName: prot.name,
            text: `${ally.shortName} intercepts with ${prot.name}!`,
          });
          break;
        }
      }
    }

    // 2. Check Curse Foil magic reflect
    let reflected = false;
    let reflectSkill = null;
    if (!isCounter && skill && skill.calc === 'wis' && !target.afflictions.paralyze) {
      const refl = target.skills.find((s) => s.category === 'reactive' && s.calc === 'reflect');
      if (refl && Math.random() * 100 < getEffectiveProcRate(refl, target.skillLevel)) {
        reflected = true;
        reflectSkill = refl;
        dmgMult *= 1 - (refl.dmgReduction || 0.4);
      }
    }

    // 3. Calculate damage
    const { damage: rawDmg, warded, wardType } = calcDamage(attacker, target, skill, skillMod);
    let finalDmg = Math.max(1, Math.round(rawDmg * dmgMult));

    // 4. Instant-death chance (Reaper's Scythe on wounded foes)
    let instakill = false;
    if (skill?.killChance && !target.isRaidBoss && target.hp / target.maxHp < 0.65 && Math.random() < skill.killChance) {
      finalDmg = target.hp;
      instakill = true;
    }

    // 5. Check Grin and Bear It (Survive fatal blow)
    let survived = false;
    if (finalDmg >= target.hp && !target.survivedUsed && target.hp / target.maxHp >= 0.15) {
      const surv = target.skills.find((s) => s.category === 'reactive' && s.calc === 'survive');
      if (surv && Math.random() * 100 < getEffectiveProcRate(surv, target.skillLevel)) {
        finalDmg = Math.max(0, target.hp - 1);
        target.survivedUsed = true;
        survived = true;
      }
    }

    target.hp = Math.max(0, target.hp - finalDmg);
    if (attacker.side === 'player') totalPlayerDamage += finalDmg;

    events.push({
      type: 'damage',
      attackerUid: attacker.uid,
      targetUid: target.uid,
      amount: finalDmg,
      hpAfter: target.hp,
      maxHp: target.maxHp,
      warded,
      wardType,
      instakill,
      survived,
      vfx: skill ? skill.vfx : 'slash',
      isCounter,
    });

    if (survived) {
      events.push({
        type: 'survive',
        unitUid: target.uid,
        text: `${target.shortName} endures with Grin and Bear It (1 HP)!`,
      });
    }

    // Drain HP healing
    if (skill?.drainRatio && attacker.hp > 0 && finalDmg > 0) {
      const healAmt = Math.max(1, Math.round(finalDmg * skill.drainRatio));
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + healAmt);
      events.push({
        type: 'heal',
        casterUid: attacker.uid,
        targetUid: attacker.uid,
        amount: healAmt,
        hpAfter: attacker.hp,
        maxHp: attacker.maxHp,
        text: `${attacker.shortName} drains +${healAmt.toLocaleString()} HP`,
      });
    }

    // Afflictions
    if (target.hp > 0 && skill?.afflict && !target.isRaidBoss && Math.random() < skill.afflict.chance) {
      if (skill.afflict.type === 'paralyze') {
        target.afflictions.paralyze = true;
        events.push({
          type: 'afflict',
          targetUid: target.uid,
          afflictType: 'paralyze',
          text: `${target.shortName} is Paralyzed!`,
        });
      } else if (skill.afflict.type === 'poison') {
        target.afflictions.poison = 2;
        events.push({
          type: 'afflict',
          targetUid: target.uid,
          afflictType: 'poison',
          text: `${target.shortName} is Poisoned!`,
        });
      }
    }

    // Check death
    if (target.hp <= 0) {
      events.push({
        type: 'death',
        unitUid: target.uid,
        text: `${target.shortName} has fallen!`,
      });
      return;
    }

    // 6. Reactive Counter-attacks / Reflect / Syphon (if target survived and isn't paralyzed)
    if (!isCounter && !target.afflictions.paralyze && attacker.hp > 0) {
      if (interceptor && interceptSkill) {
        const cMod = getEffectiveSkillMod(interceptSkill, target.skillLevel);
        events.push({
          type: 'skill',
          casterUid: target.uid,
          skillName: `${interceptSkill.name} Counter`,
          category: 'reactive',
          vfx: interceptSkill.vfx,
          text: `${target.shortName} ripostes against ${attacker.shortName}!`,
        });
        applyDamageWithReactives(target, attacker, { calc: 'atk', posIndependent: true, wardType: 'physical', vfx: 'counter_slash' }, cMod, true);
      } else if (reflected && reflectSkill) {
        const reflDmg = Math.max(1, Math.round(rawDmg * getEffectiveSkillMod(reflectSkill, target.skillLevel)));
        attacker.hp = Math.max(0, attacker.hp - reflDmg);
        if (target.side === 'player') totalPlayerDamage += reflDmg;
        events.push({
          type: 'skill',
          casterUid: target.uid,
          skillName: reflectSkill.name,
          category: 'reactive',
          vfx: 'ward_magical',
          text: `${target.shortName} reflects ${reflDmg.toLocaleString()} magic damage back!`,
        });
        events.push({
          type: 'damage',
          attackerUid: target.uid,
          targetUid: attacker.uid,
          amount: reflDmg,
          hpAfter: attacker.hp,
          maxHp: attacker.maxHp,
          vfx: 'ward_magical',
          isCounter: true,
        });
        if (attacker.hp <= 0) {
          events.push({ type: 'death', unitUid: attacker.uid, text: `${attacker.shortName} fell to reflected magic!` });
        }
      } else {
        // Check Payback counter
        const pb = target.skills.find((s) => s.category === 'reactive' && s.calc === 'counter');
        if (pb && (!skill || skill.calc !== 'wis') && Math.random() * 100 < getEffectiveProcRate(pb, target.skillLevel)) {
          const cMod = getEffectiveSkillMod(pb, target.skillLevel);
          events.push({
            type: 'skill',
            casterUid: target.uid,
            skillName: pb.name,
            category: 'reactive',
            vfx: 'counter_slash',
            text: `${target.shortName} triggers ${pb.name}!`,
          });
          applyDamageWithReactives(target, attacker, { calc: 'atk', posIndependent: true, wardType: 'physical', vfx: 'counter_slash' }, cMod, true);
        }

        // Check Syphon reactive heal
        const syph = target.skills.find((s) => s.category === 'reactive' && s.calc === 'reactive_heal');
        if (syph && Math.random() * 100 < getEffectiveProcRate(syph, target.skillLevel)) {
          const adjAllies = aliveSide(target.side).filter((u) => Math.abs(u.slot - target.slot) <= 1);
          const healAmt = Math.max(250, Math.round(getStat(target, 'wis') * getEffectiveSkillMod(syph, target.skillLevel)));
          events.push({
            type: 'skill',
            casterUid: target.uid,
            skillName: syph.name,
            category: 'reactive',
            vfx: 'heal',
            text: `${target.shortName} triggers ${syph.name}, mending nearby allies!`,
          });
          for (const ally of adjAllies) {
            ally.hp = Math.min(ally.maxHp, ally.hp + healAmt);
            events.push({
              type: 'heal',
              casterUid: target.uid,
              targetUid: ally.uid,
              amount: healAmt,
              hpAfter: ally.hp,
              maxHp: ally.maxHp,
            });
          }
        }
      }
    }
  }

  // === PHASE 1: OPENING SKILLS (Universal Proc Order) ===
  const openingOrder = allUnits()
    .filter((u) => u.hp > 0)
    .sort((a, b) => {
      const pa = UNI_PROC_ORDER[a.row][a.slot];
      const pb = UNI_PROC_ORDER[b.row][b.slot];
      if (a.side !== b.side) return a.side === 'player' ? -1 : 1;
      return pa - pb;
    });

  for (const unit of openingOrder) {
    const openings = unit.skills.filter((s) => s.category === 'opening');
    for (const sk of openings) {
      if (Math.random() * 100 >= getEffectiveProcRate(sk, unit.skillLevel)) continue;
      const mod = getEffectiveSkillMod(sk, unit.skillLevel);
      const allies = getSide(unit.side);
      const opps = getOppSide(unit.side);
      const targets = selectTargets(unit, opps, allies, sk.range);
      if (targets.length === 0) continue;

      events.push({
        type: 'skill',
        casterUid: unit.uid,
        skillName: sk.name,
        category: 'opening',
        vfx: sk.vfx,
        targetUids: targets.map((t) => t.uid),
        text: `${unit.shortName} opens with ${sk.name}!`,
      });

      const casterWis = getStat(unit, 'wis');
      if (sk.calc === 'buff') {
        const delta = Math.round(casterWis * mod);
        for (const t of targets) {
          for (const st of sk.stats) t.mod[st] += delta;
        }
        events.push({
          type: 'buff',
          casterUid: unit.uid,
          targetUids: targets.map((t) => t.uid),
          stats: sk.stats,
          amount: delta,
          vfx: sk.vfx,
          text: `+${delta.toLocaleString()} ${sk.stats.map((s) => s.toUpperCase()).join('/')} to ${targets.length} allies`,
        });
      } else if (sk.calc === 'ward') {
        for (const t of targets) {
          t.wards[sk.wardType] = Math.max(t.wards[sk.wardType], sk.mod);
        }
        events.push({
          type: 'ward',
          casterUid: unit.uid,
          targetUids: targets.map((t) => t.uid),
          wardType: sk.wardType,
          percent: Math.round(sk.mod * 100),
          vfx: sk.vfx,
          text: `${sk.wardType === 'physical' ? 'Physical' : 'Magic'} Ward (${Math.round(sk.mod * 100)}%) raised!`,
        });
      } else if (sk.calc === 'debuff') {
        for (const t of targets) {
          const defWis = getStat(t, 'wis');
          const effWis = Math.max(casterWis * 0.15, casterWis - defWis * 0.55);
          const delta = Math.round(effWis * mod);
          for (const st of sk.stats) t.mod[st] -= delta;
        }
        events.push({
          type: 'debuff',
          casterUid: unit.uid,
          targetUids: targets.map((t) => t.uid),
          stats: sk.stats,
          vfx: sk.vfx,
          text: `Lowered ${sk.stats.map((s) => s.toUpperCase()).join('/')} on ${targets.length} foes!`,
        });
      }
    }
  }

  // === PHASE 2: AGI-ORDERED COMBAT ROUNDS ===
  let round = 1;
  while (round <= maxRounds && aliveSide('player').length > 0 && aliveSide('enemy').length > 0) {
    const turnOrder = allUnits()
      .filter((u) => u.hp > 0)
      .sort((a, b) => getStat(b, 'agi') - getStat(a, 'agi') || Math.random() - 0.5);

    events.push({
      type: 'round',
      round,
      order: turnOrder.map((u) => ({ uid: u.uid, shortName: u.shortName, img: u.img, side: u.side, agi: getStat(u, 'agi') })),
    });

    for (const unit of turnOrder) {
      if (unit.hp <= 0) continue;
      if (aliveSide('player').length === 0 || aliveSide('enemy').length === 0) break;

      // Poison tick at start of turn
      if (unit.afflictions.poison > 0) {
        const pDmg = Math.max(120, Math.round(unit.maxHp * 0.10));
        unit.hp = Math.max(0, unit.hp - pDmg);
        unit.afflictions.poison -= 1;
        events.push({
          type: 'poison_tick',
          targetUid: unit.uid,
          amount: pDmg,
          hpAfter: unit.hp,
          maxHp: unit.maxHp,
          text: `${unit.shortName} suffers ${pDmg.toLocaleString()} Poison damage!`,
        });
        if (unit.hp <= 0) {
          events.push({ type: 'death', unitUid: unit.uid, text: `${unit.shortName} succumbed to Poison!` });
          continue;
        }
      }

      // Paralyze check
      if (unit.afflictions.paralyze) {
        unit.afflictions.paralyze = false;
        events.push({
          type: 'paralyzed',
          unitUid: unit.uid,
          text: `${unit.shortName} is Paralyzed and loses their turn!`,
        });
        continue;
      }

      // Roll for Active skill proc
      const actives = unit.skills.filter((s) => s.category === 'active');
      let chosenSkill = null;
      for (const sk of actives) {
        if (Math.random() * 100 < getEffectiveProcRate(sk, unit.skillLevel)) {
          chosenSkill = sk;
          break;
        }
      }

      const allies = getSide(unit.side);
      const opps = getOppSide(unit.side);

      if (chosenSkill) {
        const mod = getEffectiveSkillMod(chosenSkill, unit.skillLevel);
        if (chosenSkill.calc === 'heal') {
          const targets = selectTargets(unit, opps, allies, chosenSkill.range);
          const healAmt = Math.max(300, Math.round(getStat(unit, 'wis') * mod));
          events.push({
            type: 'skill',
            casterUid: unit.uid,
            skillName: chosenSkill.name,
            category: 'active',
            vfx: chosenSkill.vfx,
            targetUids: targets.map((t) => t.uid),
            text: `${unit.shortName} casts ${chosenSkill.name}!`,
          });
          for (const t of targets) {
            t.hp = Math.min(t.maxHp, t.hp + healAmt);
            events.push({
              type: 'heal',
              casterUid: unit.uid,
              targetUid: t.uid,
              amount: healAmt,
              hpAfter: t.hp,
              maxHp: t.maxHp,
            });
          }
        } else if (chosenSkill.range === 'random_multi') {
          const hits = chosenSkill.hits || 3;
          events.push({
            type: 'skill',
            casterUid: unit.uid,
            skillName: chosenSkill.name,
            category: 'active',
            vfx: chosenSkill.vfx,
            text: `${unit.shortName} unleashes ${chosenSkill.name} (${hits}x)!`,
          });
          for (let h = 0; h < hits; h++) {
            const tList = selectTargets(unit, opps, allies, 'random_multi');
            if (tList.length === 0 || unit.hp <= 0) break;
            applyDamageWithReactives(unit, tList[0], chosenSkill, mod);
          }
        } else {
          const targets = selectTargets(unit, opps, allies, chosenSkill.range);
          events.push({
            type: 'skill',
            casterUid: unit.uid,
            skillName: chosenSkill.name,
            category: 'active',
            vfx: chosenSkill.vfx,
            targetUids: targets.map((t) => t.uid),
            text: `${unit.shortName} unleashes ${chosenSkill.name}!`,
          });
          for (const t of targets) {
            if (unit.hp <= 0) break;
            applyDamageWithReactives(unit, t, chosenSkill, mod);
          }
        }
      } else {
        // Standard Auto-Attack
        const targets = selectTargets(unit, opps, allies, 'single');
        if (targets.length > 0) {
          events.push({
            type: 'attack',
            attackerUid: unit.uid,
            targetUid: targets[0].uid,
            text: `${unit.shortName} strikes ${targets[0].shortName}.`,
          });
          applyDamageWithReactives(unit, targets[0], null, 1.0);
        }
      }
    }

    round++;
  }

  const pAlive = aliveSide('player').length;
  const eAlive = aliveSide('enemy').length;
  let winner = 'draw';
  if (eAlive === 0 && pAlive > 0) winner = 'player';
  else if (pAlive === 0 && eAlive > 0) winner = 'enemy';
  else {
    const pRatio = players.reduce((s, u) => s + (u ? u.hp / u.maxHp : 0), 0);
    const eRatio = enemies.reduce((s, u) => s + (u ? u.hp / u.maxHp : 0), 0);
    winner = pRatio >= eRatio ? 'player' : 'enemy';
  }

  events.push({
    type: 'result',
    winner,
    rounds: round - 1,
    totalPlayerDamage,
  });

  return {
    initial: initialSnapshot,
    events,
    winner,
    rounds: round - 1,
    totalPlayerDamage,
    finalPlayers: players.map((u) => (u ? { uid: u.sourceUid, hp: u.hp, maxHp: u.maxHp } : null)),
    finalEnemies: enemies.map((u) => (u ? { templateId: u.templateId, hp: u.hp, maxHp: u.maxHp } : null)),
  };
}

export function runMonteCarloSim(config, runs = 100) {
  let pWins = 0;
  let eWins = 0;
  let totalRounds = 0;
  for (let i = 0; i < runs; i++) {
    const res = runBattle(config);
    if (res.winner === 'player') pWins++;
    else eWins++;
    totalRounds += res.rounds;
  }
  return {
    runs,
    playerWins: pWins,
    enemyWins: eWins,
    playerWinRate: Math.round((pWins / runs) * 1000) / 10,
    avgRounds: Math.round((totalRounds / runs) * 10) / 10,
  };
}

function snapshotUnit(u) {
  return {
    uid: u.uid,
    name: u.name,
    shortName: u.shortName,
    img: u.img,
    rarity: u.rarity,
    stars: u.stars,
    level: u.level,
    skillLevel: u.skillLevel,
    isWarlord: u.isWarlord,
    isRaidBoss: u.isRaidBoss,
    side: u.side,
    slot: u.slot,
    row: u.row,
    maxHp: u.maxHp,
    hp: u.hp,
  };
}
