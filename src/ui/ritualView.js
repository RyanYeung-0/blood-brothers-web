// Modern Visual Blood Brothers Rituals View
// Uses authentic Blood Brothers Wiki menu emblems (Evolution, Blood Brothers, Empower, Merge XP),
// tactile pedestal slots, real Crystal icons, and zero HTML <select> boxes!

import { TEMPLATE_BY_ID, RARITY_META } from '../data/roster.js';
import { SKILLS, getEffectiveProcRate } from '../data/skills.js';
import {
  computeFamiliarStats,
  getDisplayName,
  getEffectiveRarity,
  getInstanceSkills,
  getMaxLevelForInstance,
  previewEvolution,
  skillXpNeededForLevel,
} from '../engine/state.js';
import { renderFamiliarTile, renderRarityBadge } from './renderHelpers.js';

export function renderRitualsView(state, uiState) {
  const mode = uiState.ritualMode || 'evolution';
  const navCards = [
    ['evolution', 'Evolution', './art/ui/bbmenu_evolution.webp'],
    ['blood_brothers', 'Blood Brothers', './art/ui/bbmenu_bloodbrothers.webp'],
    ['empower', 'Empower', './art/ui/bbmenu_empower.webp'],
    ['train', 'Merge XP', './art/ui/bbmenu_mergexp.webp'],
  ];

  const subtabs = `
    <div class="ritual-emblem-bar">
      ${navCards
        .map(
          ([id, lbl, img]) => `
          <button class="ritual-emblem-btn ${mode === id ? 'active' : ''}" data-ritual-mode="${id}">
            <img src="${img}" alt="${lbl}" />
          </button>`
        )
        .join('')}
    </div>
  `;

  if (mode === 'evolution') return subtabs + renderEvolutionTab(state, uiState);
  if (mode === 'blood_brothers') return subtabs + renderBloodBrothersTab(state, uiState);
  if (mode === 'empower') return subtabs + renderEmpowerTab(state, uiState);
  return subtabs + renderTrainTab(state);
}

function evoCard(inst, { label, ghost = false, empty = '', clearId = '' } = {}) {
  if (!inst) {
    return `
      <div class="evo-slot">
        <span class="ds-label">${label}</span>
        <div class="ds-card evo-card-empty"><div class="evo-empty-sigil">+</div><div class="ds-card__name">${empty}</div></div>
      </div>`;
  }
  const tpl = TEMPLATE_BY_ID[inst.templateId];
  const rar = getEffectiveRarity(tpl, inst.stars);
  const maxLv = getMaxLevelForInstance(inst);
  const isMax = inst.level >= maxLv;
  return `
    <div class="evo-slot">
      <span class="ds-label">${label}</span>
      <div class="ds-card ds-r-${rar} ${ghost ? 'evo-card-result' : ''}">
        <div class="ds-card__ribbon">${rar.toUpperCase()}</div>
        <div class="ds-card__art"><img src="${tpl.img}" alt="" /></div>
        <div class="ds-card__name">${getDisplayName(inst)}</div>
        <div class="ds-card__stars">${'★'.repeat(inst.stars)}<span style="opacity:.3">${'★'.repeat(Math.max(0, tpl.maxStars - inst.stars))}</span></div>
        <div class="evo-card-lv ${isMax ? 'is-max' : ''}">${isMax ? 'MAX LV' : `LV.${inst.level}/${maxLv}`}</div>
      </div>
      ${clearId ? `<button class="ds-btn ds-btn--iron ds-btn--sm" id="${clearId}">CHANGE</button>` : ''}
    </div>`;
}

function renderEvolutionTab(state, uiState) {
  const spawn = state.roster.find((f) => f.uid === uiState.evoSpawnUid) || null;
  const seed = state.roster.find((f) => f.uid === uiState.evoSeedUid) || null;
  const preview = spawn && seed ? previewEvolution(spawn, seed) : null;

  const counts = {};
  for (const f of state.roster) {
    const tpl = TEMPLATE_BY_ID[f.templateId];
    if (!tpl || tpl.isWarlord) continue;
    counts[f.templateId] = (counts[f.templateId] || 0) + 1;
  }
  const eligibleSpawns = state.roster.filter((f) => {
    const tpl = TEMPLATE_BY_ID[f.templateId];
    return tpl && !tpl.isWarlord && f.stars < tpl.maxStars && counts[f.templateId] >= 2;
  });
  const eligibleSeeds = spawn
    ? state.roster.filter((f) => f.uid !== spawn.uid && f.templateId === spawn.templateId && !state.brigade.includes(f.uid))
    : [];

  const focusTpl = spawn ? TEMPLATE_BY_ID[spawn.templateId] : null;
  const evoThreshold = focusTpl ? (focusTpl.maxStars === 2 ? 2 : 3) : 3;

  // Evolution path 1★ → max★
  const pathHtml = focusTpl
    ? `
      <div class="evo-path">
        ${Array.from({ length: focusTpl.maxStars }, (_, i) => i + 1)
          .map((st) => {
            const rar = getEffectiveRarity(focusTpl, st);
            const state_ = st < spawn.stars ? 'done' : st === spawn.stars ? 'current' : st === spawn.stars + 1 ? 'next' : 'future';
            return `
              <div class="evo-path-node is-${state_} ds-r-${rar}">
                <div class="ds-medallion"><img src="${focusTpl.img}" alt="" /></div>
                <span class="evo-path-stars">${'★'.repeat(st)}</span>
                <span class="evo-path-name">${getDisplayName({ templateId: focusTpl.id, stars: st })}</span>
                ${st === evoThreshold && focusTpl.evolvedSkills ? '<span class="evo-path-skill">NEW SKILL</span>' : ''}
              </div>`;
          })
          .join('<i class="evo-path-link"></i>')}
      </div>`
    : '';

  // Authentic PE tracker: 8 max-level 1★ copies = 100% Perfect Evolution
  const copies = focusTpl ? state.roster.filter((f) => f.templateId === focusTpl.id) : [];
  const maxCopies = copies.filter((f) => f.level >= getMaxLevelForInstance(f)).length;
  const peSlots = Math.min(8, focusTpl ? 2 ** (focusTpl.maxStars - 1) : 8);
  const peHtml = focusTpl
    ? `
      <div class="evo-pe ds-frame">
        <div class="evo-pe-head">
          <span class="ds-label">Perfect Evo Path</span>
          <span class="ds-chip">${Math.min(copies.length, peSlots)} / ${peSlots} copies · ${maxCopies} max lv</span>
        </div>
        <div class="evo-pe-slots">
          ${Array.from({ length: peSlots }, (_, i) => {
            const f = copies[i];
            const cls = !f ? 'empty' : f.level >= getMaxLevelForInstance(f) ? 'max' : 'owned';
            return `<div class="evo-pe-slot is-${cls}">${f ? `<img src="${focusTpl.img}" alt="" />` : ''}</div>`;
          }).join('')}
        </div>
        <p class="evo-pe-tip">Use <b>max-level</b> seeds to pass on <b>10%</b> of their stats (5% otherwise). ${peSlots} max-level 1★ copies give a <b>100% PE</b>.</p>
      </div>`
    : '';

  const statsHtml = preview
    ? `
      <div class="evo-stats ds-frame">
        ${['hp', 'atk', 'def', 'wis', 'agi']
          .map((k) => {
            const a = preview.beforeStats[k];
            const b = preview.nextStats[k];
            const mx = Math.max(b, 1);
            return `
              <div class="evo-stat-row">
                <span class="evo-stat-k">${k.toUpperCase()}</span>
                <div class="evo-stat-bar"><i class="after" style="width:${(b / mx) * 100}%"></i><i class="before" style="width:${(a / mx) * 100}%"></i></div>
                <span class="evo-stat-v">${b.toLocaleString()}</span>
                <span class="evo-stat-d">+${(b - a).toLocaleString()}</span>
              </div>`;
          })
          .join('')}
      </div>`
    : '';

  return `
    <div class="evo-altar">
      <div class="evo-circle" style="background-image:url(./art/ui/circle_blue.webp)"></div>
      <div class="evo-row">
        ${evoCard(spawn, { label: 'Spawn', empty: 'Pick the familiar to evolve', clearId: spawn ? 'btn-clear-spawn' : '' })}
        <div class="evo-op">+</div>
        ${evoCard(seed, { label: 'Seed', empty: spawn ? 'Pick a duplicate' : 'Waiting…', clearId: seed ? 'btn-clear-seed' : '' })}
        <div class="evo-op evo-op--arrow">${preview ? '➜' : '?'}</div>
        ${
          preview
            ? evoCard(preview.previewInst, { label: 'Result', ghost: true })
            : `<div class="evo-slot"><span class="ds-label">Result</span><div class="ds-card evo-card-mystery"><div class="evo-empty-sigil">?</div><div class="ds-card__name">Evolved form</div></div></div>`
        }
      </div>
      <div class="evo-cta">
        ${
          preview
            ? `<span class="evo-seal ${preview.isMaxSeed ? 'is-pe' : 'is-npe'}">${preview.isMaxSeed ? 'MAX SEED · 10% INHERIT' : 'SEED NOT MAX · 5% INHERIT'}</span>
               ${preview.unlockedNewSkill ? '<span class="evo-seal is-skill">NEW SKILL UNLOCKS</span>' : ''}
               <button class="ds-btn ds-btn--blood ds-btn--hero ds-btn--pulse" id="btn-do-evolve" ${state.gold < preview.cost ? 'disabled' : ''}>
                 EVOLVE <span class="evo-cost"><img src="./art/ui/icon_gold.webp" alt="" /> ${preview.cost.toLocaleString()}</span>
               </button>`
            : `<span class="evo-hint">${spawn ? 'Now pick a duplicate as the Seed. It will be consumed.' : 'Combine two copies of the same familiar to evolve it into a stronger form.'}</span>`
        }
      </div>
    </div>

    ${pathHtml}
    <div class="evo-info-grid">${statsHtml}${peHtml}</div>

    <div class="ds-plate evo-list-plate">${spawn ? 'Choose a Seed' : 'Ready to Evolve'}</div>
    <div class="vault-grid">
      ${
        (spawn ? eligibleSeeds : eligibleSpawns).length > 0
          ? (spawn ? eligibleSeeds : eligibleSpawns)
              .map((f) =>
                renderFamiliarTile(f, {
                  selected: f.uid === uiState.evoSpawnUid || f.uid === uiState.evoSeedUid,
                  inBrigade: state.brigade.includes(f.uid),
                  extraTag: `<span class="meta-chip">${spawn ? 'SEED' : `×${counts[f.templateId]}`}</span>`,
                })
              )
              .join('')
          : spawn && state.roster.some((f) => f.uid !== spawn.uid && f.templateId === spawn.templateId && state.brigade.includes(f.uid))
            ? `<div class="ds-parchment empty-game-hint">A matching copy is in your active Brigade. Swap it out in Brigade &amp; Formations to use it as a Seed.</div>`
            : `<div class="ds-parchment empty-game-hint">Capture duplicates on the map or draw Pacts to unlock Evolutions!</div>`
      }
    </div>
  `;
}

function renderBloodBrothersTab(state, uiState) {
  const master = state.roster.find((f) => f.uid === uiState.bbMasterUid) || state.roster[0];
  const sacSet = new Set(uiState.bbSacrificeUids || []);
  const useShades = uiState.bbShades || 0;
  const useSang = uiState.bbSanguineShades || 0;

  let previewXp = useShades * 100 + useSang * 300;
  for (const uid of sacSet) {
    const f = state.roster.find((x) => x.uid === uid);
    if (!f) continue;
    const tpl = TEMPLATE_BY_ID[f.templateId];
    previewXp += (RARITY_META[getEffectiveRarity(tpl, f.stars)]?.skillXp ?? 9) + (f.templateId === master.templateId ? 150 : 0);
  }

  const masterTpl = TEMPLATE_BY_ID[master.templateId];
  const masterSkills = getInstanceSkills(master)
    .map((id) => SKILLS[id])
    .filter(Boolean);
  const needed = skillXpNeededForLevel(master.skillLevel);
  const sacCandidates = state.roster.filter(
    (f) => f.uid !== master.uid && f.uid !== state.warlordUid && !state.brigade.includes(f.uid)
  );

  return `
    <div class="ritual-bb-layout">
      <div class="altar-pedestal filled">
        <span class="game-kicker">MASTER</span>
        <img src="${masterTpl.img}" class="altar-fig" alt="" />
        <div class="altar-name">${getDisplayName(master)}</div>
        <div class="meta-chip is-pe-chip">SKILL LV.${master.skillLevel}/20 (${master.skillXp}/${needed})</div>
        <div style="width:100%;display:grid;gap:4px;margin-top:4px">
          ${masterSkills
            .map((sk) => `<div class="skill-pill-mini"><span>${sk.name}</span><strong>${getEffectiveProcRate(sk, master.skillLevel)}%</strong></div>`)
            .join('')}
        </div>
        <button class="gbtn gbtn-iron gbtn-sm" id="btn-pick-bb-master" style="margin-top:6px">SWAP MASTER</button>
      </div>

      <div class="bb-offerings-panel">
        <div class="game-kicker">BLOOD OFFERINGS</div>
        <div class="offering-row">
          <div class="offering-chip">
            <span>SHADE (+100)</span>
            <strong>${useShades} / ${state.shades}</strong>
            <div style="display:flex;gap:4px">
              <button class="gbtn gbtn-iron gbtn-sm" id="btn-shade-minus">−</button>
              <button class="gbtn gbtn-gold gbtn-sm" id="btn-shade-plus">+</button>
            </div>
          </div>
          <div class="offering-chip crimson">
            <span>SANGUINE (+300)</span>
            <strong>${useSang} / ${state.sanguineShades}</strong>
            <div style="display:flex;gap:4px">
              <button class="gbtn gbtn-iron gbtn-sm" id="btn-sang-minus">−</button>
              <button class="gbtn gbtn-crimson gbtn-sm" id="btn-sang-plus">+</button>
            </div>
          </div>
        </div>

        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-top:10px">
          <span class="hud-badge gold">GAIN: +${previewXp.toLocaleString()} SKILL XP</span>
          <div style="display:flex;gap:8px">
            <button class="gbtn gbtn-iron" id="btn-bb-clear">CLEAR</button>
            <button class="gbtn gbtn-crimson" id="btn-do-bb-ritual" ${previewXp <= 0 ? 'disabled' : ''}>PERFORM RITUAL!</button>
          </div>
        </div>
      </div>
    </div>

    <div class="game-section-label">TAP RESERVE FAMILIARS TO SACRIFICE</div>
    <div class="vault-grid">
      ${
        sacCandidates.length > 0
          ? sacCandidates
              .map((f) => {
                const tpl = TEMPLATE_BY_ID[f.templateId];
                const xp = (RARITY_META[getEffectiveRarity(tpl, f.stars)]?.skillXp ?? 9) + (f.templateId === master.templateId ? 150 : 0);
                return renderFamiliarTile(f, {
                  selected: sacSet.has(f.uid),
                  extraTag: `<span class="meta-chip is-pe-chip">+${xp} XP</span>`,
                });
              })
              .join('')
          : `<div class="empty-game-hint">Use Shades above or summon more familiars in the Pact Shrine!</div>`
      }
    </div>
  `;
}

function renderEmpowerTab(state, uiState) {
  const target = state.roster.find((f) => f.uid === uiState.empUid) || state.roster[0];
  const tpl = TEMPLATE_BY_ID[target.templateId];
  const stats = computeFamiliarStats(target);

  return `
    <div class="ritual-bb-layout">
      <div class="altar-pedestal filled">
        <span class="game-kicker">EMPOWER TARGET</span>
        <img src="${tpl.img}" class="altar-fig" alt="" />
        <div class="altar-name">${getDisplayName(target)}</div>
        <button class="gbtn gbtn-iron gbtn-sm" id="btn-pick-emp-target" style="margin-top:6px">SWAP UNIT</button>
      </div>

      <div class="crystal-sockets">
        ${['hp', 'atk', 'def', 'wis', 'agi']
          .map((k) => {
            const curCrys = target.crystals?.[k] || 0;
            const avail = state.crystals?.[k] || 0;
            return `
              <div class="crystal-row">
                <div style="display:flex;align-items:center;gap:8px">
                  <img src="./art/ui/crystal_hp.webp" class="crystal-ico crystal-${k}" alt="" />
                  <div>
                    <strong class="text-gold">${k.toUpperCase()}</strong>
                    <span style="margin-left:6px;font-weight:800">${stats[k].toLocaleString()}</span>
                    <div class="text-muted" style="font-size:11px">Sockets: ${curCrys}/100 (+${curCrys * 10}) · Bag: ${avail}</div>
                  </div>
                </div>
                <div style="display:flex;gap:6px">
                  <button class="gbtn gbtn-iron gbtn-sm" data-emp-stat="${k}" data-emp-amt="1" ${avail < 1 || curCrys >= 100 ? 'disabled' : ''}>+1</button>
                  <button class="gbtn gbtn-gold gbtn-sm" data-emp-stat="${k}" data-emp-amt="10" ${avail < 1 || curCrys >= 100 ? 'disabled' : ''}>+10</button>
                </div>
              </div>`;
          })
          .join('')}
      </div>
    </div>
  `;
}

function renderTrainTab(state) {
  return `
    <div class="game-section-label">QUICK-TRAIN UNITS TO MAX LEVEL FOR 10% PE SEEDS</div>
    <div class="vault-grid">
      ${state.roster
        .map((f) => {
          const maxLv = getMaxLevelForInstance(f);
          const atMax = f.level >= maxLv;
          const toMaxCost = (maxLv - f.level) * 75;
          const tpl = TEMPLATE_BY_ID[f.templateId];
          return `
            <div class="fam-tile" style="cursor:default">
              <div style="display:flex;justify-content:space-between;align-items:center">
                ${renderRarityBadge(getEffectiveRarity(tpl, f.stars))}
                <span class="meta-chip">LV.${f.level}/${maxLv}</span>
              </div>
              <div class="fam-card-art"><img src="${tpl.img}" alt="${tpl.name}" /></div>
              <div style="font-weight:700;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${getDisplayName(f)}</div>
              <div style="display:flex;gap:5px;margin-top:4px">
                <button class="gbtn gbtn-iron gbtn-sm" style="flex:1" data-train-uid="${f.uid}" data-train-max="0" ${atMax ? 'disabled' : ''}>+5</button>
                <button class="gbtn gbtn-gold gbtn-sm" style="flex:1" data-train-uid="${f.uid}" data-train-max="1" ${atMax ? 'disabled' : ''}>
                  ${atMax ? 'MAX' : `${toMaxCost}G`}
                </button>
              </div>
            </div>`;
        })
        .join('')}
    </div>
  `;
}
