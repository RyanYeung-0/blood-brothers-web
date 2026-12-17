// Blood Brothers Authentic Replica + Enhancement Ritual Views
// Evolution (Ref 4) · Sacrifice/Blood Brothers (Ref 6) · Empower (Ref 3) · Merge XP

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
import { icon } from './icons.js';
import { renderFamiliarTile } from './renderHelpers.js';

export function renderRitualsView(state, uiState) {
  const mode = uiState.ritualMode || 'evolution';
  const navTabs = [
    ['evolution', 'Evolve', 'sparkles'],
    ['blood_brothers', 'Sacrifice', 'blood'],
    ['empower', 'Empower', 'flame'],
    ['train', 'Merge XP', 'xp'],
  ];

  const subtabs = `
    <div class="ritual-tabs-bar" role="tablist">
      ${navTabs
        .map(
          ([id, lbl, ico]) => `
          <button class="ritual-tab-btn ${mode === id ? 'active' : ''}" data-ritual-mode="${id}" role="tab" aria-selected="${mode === id}">
            <span class="ritual-tab-ico">${icon(ico, 'svg-ico-sm')}</span>
            <span class="ritual-tab-lbl">${lbl}</span>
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

// Authentic 4-column Blood Brothers face-crop card (Ref 4 & Ref 6)
function renderFaceCard(inst, { cls = '', tag = '' } = {}) {
  const tpl = TEMPLATE_BY_ID[inst.templateId];
  const rar = getEffectiveRarity(tpl, inst.stars);
  const rarMeta = RARITY_META[rar] || RARITY_META.common;
  return `
    <div class="bbr-face-card ${cls}" data-fam-uid="${inst.uid}" style="--ft-c:${rarMeta.color}" title="${getDisplayName(inst)} (Lv ${inst.level})">
      <img src="${tpl.img}" alt="${tpl.name}" class="bbr-face-img" loading="lazy" />
      <span class="bbr-face-orb">${rarMeta.short}</span>
      <span class="bbr-face-lv">LV${inst.level}</span>
      ${tag ? `<span class="bbr-face-tag">${tag}</span>` : ''}
    </div>
  `;
}

function starRow(inst) {
  const tpl = TEMPLATE_BY_ID[inst.templateId];
  const max = tpl?.maxStars || 4;
  return `<div class="bbr-evo-stars">${'★'.repeat(inst.stars)}<span class="dim">${'★'.repeat(Math.max(0, max - inst.stars))}</span></div>`;
}

// === EVOLUTION (Replica of Ref 4 + PE/Stat Delta Enhancement) ===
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

  const gridList = spawn ? [spawn, ...eligibleSeeds] : eligibleSpawns;
  const spawnTpl = spawn ? TEMPLATE_BY_ID[spawn.templateId] : null;
  const seedTpl = seed ? TEMPLATE_BY_ID[seed.templateId] : null;

  const deltaHtml = preview
    ? `
      <div class="bbr-evo-deltas">
        <span class="bbr-delta-pill is-pe">${preview.isMaxSeed ? '10% PE' : '5% Inherit'}</span>
        <span class="bbr-delta-pill">HP +${(preview.nextStats.hp - preview.beforeStats.hp).toLocaleString()}</span>
        <span class="bbr-delta-pill">ATK +${(preview.nextStats.atk - preview.beforeStats.atk).toLocaleString()}</span>
        ${preview.unlockedNewSkill ? '<span class="bbr-delta-pill is-pe">+Skill</span>' : ''}
      </div>`
    : '';

  return `
    <div class="bbr-screen">
      <div class="bbr-stage">
        <div class="bbr-evo-stage-pair">
          <div class="bbr-evo-connector"></div>

          <div class="bbr-evo-unit is-base" ${spawn ? 'id="btn-clear-spawn"' : ''}>
            <div class="bbr-oval-pad">
              ${spawnTpl ? `<img src="${spawnTpl.img}" alt="${spawnTpl.name}" />` : `<div class="bbr-evo-empty">Base</div>`}
            </div>
            ${spawn ? starRow(spawn) : '<div class="bbr-evo-stars"><span class="dim">★★★★</span></div>'}
            <div class="bbr-evo-lbl">${spawn ? 'Base' : 'Pick Base'}</div>
          </div>

          <div class="bbr-evo-unit is-seed" ${seed ? 'id="btn-clear-seed"' : ''}>
            <div class="bbr-oval-pad">
              ${seedTpl ? `<img src="${seedTpl.img}" alt="${seedTpl.name}" />` : `<div class="bbr-evo-empty">Seed</div>`}
            </div>
            ${seed ? starRow(seed) : '<div class="bbr-evo-stars"><span class="dim">★★★★</span></div>'}
            <div class="bbr-evo-lbl">${seed ? 'Material' : 'Pick Seed'}</div>
          </div>
        </div>
        ${deltaHtml}
      </div>

      <div class="bbr-tray">
        <div class="bbr-cost-bar">
          <div class="bbr-cost-left">
            <span>Cost:</span>
            <strong>${preview ? `${preview.cost.toLocaleString()} G` : '—'}</strong>
          </div>
          <button class="bbr-cost-confirm" id="btn-do-evolve" ${!preview || state.gold < preview.cost ? 'disabled' : ''}>Confirm</button>
        </div>

        ${
          gridList.length > 0
            ? `<div class="bbr-face-grid">
                ${gridList
                  .map((f) => {
                    const isBase = spawn && f.uid === spawn.uid;
                    const isSeed = seed && f.uid === seed.uid;
                    return renderFaceCard(f, {
                      cls: isBase ? 'is-base' : isSeed ? 'is-seed' : '',
                      tag: isBase ? 'BASE' : isSeed ? 'SEED' : !spawn ? `×${counts[f.templateId]}` : '',
                    });
                  })
                  .join('')}
              </div>`
            : spawn && state.roster.some((f) => f.uid !== spawn.uid && f.templateId === spawn.templateId && state.brigade.includes(f.uid))
            ? `<div class="ds-parchment empty-game-hint">Matching copy is in your active Brigade. Swap it out in Brigade first.</div>`
            : `<div class="ds-parchment empty-game-hint">Capture duplicates or draw Pacts to evolve.</div>`
        }

        <div class="bbr-gold-bar">
          <div class="bbr-gold-pill"><img src="./art/ui/icon_gold.webp" alt="" /> ${state.gold.toLocaleString()} G</div>
          ${spawn ? `<button class="gbtn gbtn-iron gbtn-sm" id="btn-clear-spawn">Reset</button>` : ''}
        </div>
      </div>
    </div>
  `;
}

// === SACRIFICE / BLOOD BROTHERS (Replica of Ref 6 + Shades Enhancement) ===
function renderBloodBrothersTab(state, uiState) {
  const master = state.roster.find((f) => f.uid === uiState.bbMasterUid) || state.roster[0];
  const sacList = (uiState.bbSacrificeUids || []).filter((uid) => state.roster.some((x) => x.uid === uid));
  const sacSet = new Set(sacList);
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
  const needed = skillXpNeededForLevel(master.skillLevel);
  const curSegs = Math.min(6, Math.floor((master.skillXp / Math.max(1, needed)) * 6));
  const nextSegs = Math.min(6, Math.floor(((master.skillXp + previewXp) / Math.max(1, needed)) * 6));
  const willLvUp = master.skillLevel < 20 && master.skillXp + previewXp >= needed;
  const sacCandidates = state.roster.filter(
    (f) => f.uid !== master.uid && f.uid !== state.warlordUid && !state.brigade.includes(f.uid)
  );

  const orbitFigs = sacList.slice(0, 4).map((uid, i) => {
    const f = state.roster.find((x) => x.uid === uid);
    const tpl = f ? TEMPLATE_BY_ID[f.templateId] : null;
    return tpl ? `<div class="bbr-sac-orb s-${i}"><img src="${tpl.img}" alt="" /></div>` : '';
  }).join('');

  return `
    <div class="bbr-screen">
      <div class="bbr-stage bbr-sac-stage">
        <div class="bbr-sac-xp-hud">
          <span class="bbr-sac-xp-lbl">Skill Lv ${master.skillLevel}/20</span>
          <div class="bbr-sac-xp-bar">
            <div class="bbr-sac-segs">
              ${Array.from({ length: 6 }, (_, i) => `<i class="${i < curSegs ? 'is-cur' : i < nextSegs ? 'is-gain' : ''}"></i>`).join('')}
            </div>
            <span class="bbr-sac-xp-num">+${previewXp}</span>
          </div>
          ${willLvUp ? `<span class="bbr-sac-bonus">LV UP!</span>` : previewXp > 0 ? `<span class="bbr-sac-bonus">×2!</span>` : ''}
        </div>

        <button class="gbtn gbtn-crimson gbtn-sm bb-swap-corner" id="btn-pick-bb-master">Swap</button>

        <div class="bbr-sac-ring">
          <div class="bbr-sac-center">
            <div class="bbr-oval-pad">
              <img src="${masterTpl.img}" alt="${masterTpl.name}" />
            </div>
          </div>
          ${orbitFigs}
        </div>
      </div>

      <div class="bbr-tray">
        <div class="bbr-cost-bar">
          <div class="bbr-cost-left">
            <span>Skill XP:</span>
            <strong>${previewXp > 0 ? `+${previewXp.toLocaleString()} XP` : `${master.skillXp}/${needed}`}</strong>
          </div>
          <button class="bbr-cost-confirm" id="btn-do-bb-ritual" ${previewXp <= 0 ? 'disabled' : ''}>Confirm</button>
        </div>

        <div class="bbr-shade-strip">
          <div class="bbr-shade-pill">
            <span>Shade (${state.shades})</span>
            <div style="display:flex;align-items:center;gap:5px">
              <button class="bbr-mini-step" id="btn-shade-minus" ${useShades <= 0 ? 'disabled' : ''}>−</button>
              <b>${useShades}</b>
              <button class="bbr-mini-step" id="btn-shade-plus" ${useShades >= state.shades ? 'disabled' : ''}>+</button>
            </div>
          </div>
          <div class="bbr-shade-pill">
            <span>Sanguine (${state.sanguineShades})</span>
            <div style="display:flex;align-items:center;gap:5px">
              <button class="bbr-mini-step" id="btn-sang-minus" ${useSang <= 0 ? 'disabled' : ''}>−</button>
              <b>${useSang}</b>
              <button class="bbr-mini-step" id="btn-sang-plus" ${useSang >= state.sanguineShades ? 'disabled' : ''}>+</button>
            </div>
          </div>
        </div>

        ${
          sacCandidates.length > 0
            ? `<div class="bbr-face-grid">
                ${sacCandidates
                  .map((f) => {
                    const tpl = TEMPLATE_BY_ID[f.templateId];
                    const xp = (RARITY_META[getEffectiveRarity(tpl, f.stars)]?.skillXp ?? 9) + (f.templateId === master.templateId ? 150 : 0);
                    return renderFaceCard(f, {
                      cls: sacSet.has(f.uid) ? 'selected' : '',
                      tag: `+${xp}`,
                    });
                  })
                  .join('')}
              </div>`
            : `<div class="ds-parchment empty-game-hint">Use Shades above or summon reserves in Pact Shrine.</div>`
        }

        <div class="bbr-gold-bar">
          <div class="bbr-gold-pill"><img src="./art/ui/icon_gold.webp" alt="" /> ${state.gold.toLocaleString()} G</div>
          <button class="gbtn gbtn-iron gbtn-sm" id="btn-bb-clear" ${previewXp <= 0 ? 'disabled' : ''}>Clear</button>
        </div>
      </div>
    </div>
  `;
}

// === EMPOWER (Replica of Ref 3 + Live Delta Preview Enhancement) ===
function renderEmpowerTab(state, uiState) {
  const target = state.roster.find((f) => f.uid === uiState.empUid) || state.roster[0];
  const tpl = TEMPLATE_BY_ID[target.templateId];
  const staged = uiState.empStaged || {};
  const totalStaged = Object.values(staged).reduce((a, b) => a + (b || 0), 0);
  const statMeta = [
    ['hp', 'HP', 'heart', '#4ade80'],
    ['atk', 'ATK', 'sword', '#ef4444'],
    ['def', 'DEF', 'shield', '#60a5fa'],
    ['wis', 'WIS', 'sparkles', '#a855f7'],
    ['agi', 'AGI', 'bolt', '#eab308'],
  ];

  const deltaBadges = statMeta
    .filter(([k]) => (staged[k] || 0) > 0)
    .map(([k, lbl, , col]) => `<span class="emp-stage-delta" style="--dc:${col}">+${staged[k] * 10} ${lbl}</span>`)
    .join('');

  return `
    <div class="bbr-screen">
      <div class="bbr-stage bbr-emp-stage">
        <button class="gbtn gbtn-crimson gbtn-sm bb-swap-corner" id="btn-pick-emp-target">Swap</button>
        <div class="bbr-oval-pad">
          <img src="${tpl.img}" alt="${tpl.name}" />
        </div>
        <div class="bbr-evo-lbl" style="margin-top:4px">${getDisplayName(target)}</div>
        ${deltaBadges ? `<div class="emp-stage-deltas">${deltaBadges}</div>` : ''}
      </div>

      <div class="bbr-tray">
        <div class="bbr-emp-caption">Tap crystal orbs to add · tap boxes above to remove</div>

        <div class="bbr-emp-counts">
          ${statMeta
            .map(([k]) => {
              const add = staged[k] || 0;
              return `<button class="bbr-emp-count-box ${add > 0 ? 'has-val' : ''}" data-emp-stage="${k}:-1" title="Remove 1 ${k.toUpperCase()}">${add}</button>`;
            })
            .join('')}
        </div>

        <div class="bbr-emp-orbs">
          ${statMeta
            .map(([k, lbl, ico, col]) => {
              const cur = target.crystals?.[k] || 0;
              const add = staged[k] || 0;
              const avail = (state.crystals?.[k] || 0) - add;
              const proj = Math.min(100, cur + add);
              const disabled = avail <= 0 || proj >= 100;
              return `
                <button class="bbr-emp-orb-card" data-emp-stage="${k}:1" style="--stat-c:${col}" ${disabled ? 'disabled' : ''}>
                  <span class="bbr-orb-bag">Bag ${avail}</span>
                  <span class="bbr-orb-sphere">${icon(ico)}</span>
                  <span class="bbr-orb-lbl">${lbl}</span>
                  <span class="bbr-orb-sock">${proj}/100</span>
                </button>`;
            })
            .join('')}
        </div>

        <div class="bbr-emp-confirm-row">
          ${totalStaged > 0 ? `<button class="gbtn gbtn-iron gbtn-sm" id="btn-emp-clear">Clear</button>` : ''}
          <button class="gbtn gbtn-gold" id="btn-emp-confirm" ${totalStaged <= 0 ? 'disabled' : ''}>
            Confirm${totalStaged > 0 ? ` (${totalStaged})` : ''}
          </button>
        </div>
      </div>
    </div>
  `;
}

// === MERGE XP ===
function renderTrainTab(state) {
  return `
    <div class="bbr-screen">
      <div class="bbr-tray">
        <div class="vault-grid train-grid">
          ${state.roster
            .map((f) => {
              const maxLv = getMaxLevelForInstance(f);
              const atMax = f.level >= maxLv;
              const lvGain = Math.min(5, maxLv - f.level);
              const stepCost = lvGain * 75;
              const toMaxCost = (maxLv - f.level) * 75;
              const lvPct = Math.min(100, Math.round((f.level / maxLv) * 100));
              const cardHtml = renderFamiliarTile(f, {
                inBrigade: state.brigade.includes(f.uid),
              });
              return `
                <div class="train-card-wrap">
                  ${cardHtml}
                  <div class="train-lv-bar"><i style="width:${lvPct}%"></i></div>
                  <div class="train-card-btns">
                    <button class="gbtn gbtn-iron gbtn-sm" data-train-uid="${f.uid}" data-train-max="0" ${atMax || state.gold < stepCost ? 'disabled' : ''}>
                      +${lvGain || 5} Lv · ${stepCost}G
                    </button>
                    <button class="gbtn gbtn-gold gbtn-sm" data-train-uid="${f.uid}" data-train-max="1" ${atMax || state.gold < toMaxCost ? 'disabled' : ''}>
                      ${atMax ? 'MAX' : `MAX · ${toMaxCost.toLocaleString()}G`}
                    </button>
                  </div>
                </div>`;
            })
            .join('')}
        </div>
      </div>
    </div>
  `;
}
