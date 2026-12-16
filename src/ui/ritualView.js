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

  return `
    <div class="ritual-altar-stage">
      <div class="altar-pedestal ${spawn ? 'filled' : ''}">
        <span class="game-kicker">SPAWN</span>
        ${
          spawn
            ? `<img src="${TEMPLATE_BY_ID[spawn.templateId].img}" class="altar-fig" alt="" />
               <div class="altar-name">${getDisplayName(spawn)}</div>
               <div class="meta-chip">LV.${spawn.level}/${getMaxLevelForInstance(spawn)} · ${'★'.repeat(spawn.stars)}</div>
               <button class="gbtn gbtn-iron gbtn-sm" id="btn-clear-spawn">CHANGE</button>`
            : `<div class="altar-empty-ring">PICK SPAWN</div>`
        }
      </div>

      <div class="altar-core">
        ${
          preview
            ? `<div class="pe-seal ${preview.isMaxSeed ? 'is-pe' : 'is-npe'}">${preview.isMaxSeed ? 'PE 10%' : 'NPE 5%'}</div>
               <div class="altar-cost"><img src="./art/ui/icon_gold.webp" class="mini-wiki-ico" alt="" /> ${preview.cost.toLocaleString()}</div>
               ${preview.unlockedNewSkill ? '<div class="skill-unlock-tag">+ NEW SKILL!</div>' : ''}
               <button class="gbtn gbtn-crimson" id="btn-do-evolve">EVOLVE!</button>`
            : `<div class="altar-sigil">+</div><span class="game-kicker">MAX SEED = 10% PE</span>`
        }
      </div>

      <div class="altar-pedestal ${seed ? 'filled' : ''}">
        <span class="game-kicker">SEED</span>
        ${
          seed
            ? `<img src="${TEMPLATE_BY_ID[seed.templateId].img}" class="altar-fig" alt="" />
               <div class="altar-name">${getDisplayName(seed)}</div>
               <div class="meta-chip ${seed.level >= getMaxLevelForInstance(seed) ? 'is-pe-chip' : ''}">
                 LV.${seed.level}/${getMaxLevelForInstance(seed)}
               </div>
               <button class="gbtn gbtn-iron gbtn-sm" id="btn-clear-seed">CHANGE</button>`
            : `<div class="altar-empty-ring">${spawn ? 'PICK SEED' : 'WAITING'}</div>`
        }
      </div>
    </div>

    ${
      preview
        ? `<div class="evo-preview-strip">
             <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
               ${renderRarityBadge(preview.nextRarity)}
               <strong style="font-family:var(--font-display);color:var(--gold-bright)">${getDisplayName(preview.previewInst)} (${'★'.repeat(preview.previewInst.stars)})</strong>
             </div>
             <div class="stat-grid-5">
               ${['hp', 'atk', 'def', 'wis', 'agi']
                 .map((k) => {
                   const diff = preview.nextStats[k] - preview.beforeStats[k];
                   return `<div class="stat-cell"><span class="k">${k.toUpperCase()}</span><span class="v">${preview.nextStats[k].toLocaleString()}</span><span class="text-emerald" style="font-size:10px">+${diff}</span></div>`;
                 })
                 .join('')}
             </div>
           </div>`
        : ''
    }

    <div class="game-section-label">${spawn ? `SELECT DUPLICATE SEED` : `DUPLICATES READY TO EVOLVE`}</div>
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
          : `<div class="empty-game-hint">Capture duplicates on the map or draw Silver Pacts to unlock Evolutions!</div>`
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
