// Blood Brothers Rituals View — Evolution, Blood Brothers, Empower, Merge XP
// Built on unified parchment + gold-trim + icon-first design tokens (UI-16..UI-19)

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
    ['blood_brothers', 'Ritual', 'blood'],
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

function evoCard(inst, { label, ghost = false, empty = '', clearId = '' } = {}) {
  if (!inst) {
    return `
      <div class="evo-slot">
        <span class="ds-label">${label}</span>
        <div class="evo-pedestal-empty">
          <div class="evo-pedestal-silhouette">${icon('sparkles')}</div>
          <div class="evo-pedestal-cap">${empty}</div>
        </div>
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
        <div class="ds-card__ribbon">${RARITY_META[rar]?.short || rar.toUpperCase()}</div>
        <div class="ds-card__art"><img src="${tpl.img}" alt="" /></div>
        <div class="ds-card__name">${getDisplayName(inst)}</div>
        <div class="ds-card__stars">${'★'.repeat(inst.stars)}<span style="opacity:.3">${'★'.repeat(Math.max(0, tpl.maxStars - inst.stars))}</span></div>
        <div class="evo-card-lv ${isMax ? 'is-max' : ''}">${isMax ? 'MAX' : `Lv ${inst.level}/${maxLv}`}</div>
      </div>
      ${clearId ? `<button class="gbtn gbtn-iron gbtn-sm" id="${clearId}">Swap</button>` : ''}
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
                ${st === evoThreshold && focusTpl.evolvedSkills ? '<span class="evo-path-skill">+Skill</span>' : ''}
              </div>`;
          })
          .join('<i class="evo-path-link"></i>')}
      </div>`
    : '';

  const copies = focusTpl ? state.roster.filter((f) => f.templateId === focusTpl.id) : [];
  const maxCopies = copies.filter((f) => f.level >= getMaxLevelForInstance(f)).length;
  const peSlots = Math.min(8, focusTpl ? 2 ** (focusTpl.maxStars - 1) : 8);
  const peHtml = focusTpl
    ? `
      <div class="evo-pe ds-frame">
        <div class="evo-pe-head">
          <span class="ds-label">Perfect Evo</span>
          <span class="ds-chip">${Math.min(copies.length, peSlots)}/${peSlots} · ${maxCopies} Max</span>
        </div>
        <div class="evo-pe-slots">
          ${Array.from({ length: peSlots }, (_, i) => {
            const f = copies[i];
            const cls = !f ? 'empty' : f.level >= getMaxLevelForInstance(f) ? 'max' : 'owned';
            return `<div class="evo-pe-slot is-${cls}">${f ? `<img src="${focusTpl.img}" alt="" />` : ''}</div>`;
          }).join('')}
        </div>
      </div>`
    : '';

  const statIcons = { hp: 'heart', atk: 'sword', def: 'shield', wis: 'sparkles', agi: 'bolt' };
  const statsHtml = preview
    ? `
      <div class="evo-stat-chips">
        ${['hp', 'atk', 'def', 'wis', 'agi']
          .map((k) => {
            const a = preview.beforeStats[k];
            const b = preview.nextStats[k];
            const delta = b - a;
            return `
              <div class="evo-stat-chip">
                <span class="evo-sc-ico">${icon(statIcons[k], 'svg-ico-sm')}</span>
                <span class="evo-sc-lbl">${k.toUpperCase()}</span>
                <strong class="evo-sc-val">${b.toLocaleString()}</strong>
                <span class="evo-sc-delta">+${delta.toLocaleString()}</span>
              </div>`;
          })
          .join('')}
      </div>`
    : '';

  return `
    <div class="evo-altar">
      <div class="evo-circle" style="background-image:url(./art/ui/circle_blue.webp)"></div>
      <div class="evo-row">
        ${evoCard(spawn, { label: 'Spawn', empty: 'Tap below', clearId: spawn ? 'btn-clear-spawn' : '' })}
        <div class="evo-op">+</div>
        ${evoCard(seed, { label: 'Seed', empty: spawn ? 'Pick copy' : 'Waiting', clearId: seed ? 'btn-clear-seed' : '' })}
        <div class="evo-op evo-op--arrow">➜</div>
        ${
          preview
            ? evoCard(preview.previewInst, { label: 'Result', ghost: true })
            : `<div class="evo-slot"><span class="ds-label">Result</span><div class="evo-pedestal-empty is-result"><div class="evo-pedestal-silhouette">?</div><div class="evo-pedestal-cap">Evolved</div></div></div>`
        }
      </div>
      ${statsHtml}
      <div class="evo-cta">
        ${
          preview
            ? `<div class="evo-seals">
                 <span class="evo-seal ${preview.isMaxSeed ? 'is-pe' : 'is-npe'}">${preview.isMaxSeed ? '10% PE Inherit' : '5% Inherit'}</span>
                 ${preview.unlockedNewSkill ? '<span class="evo-seal is-skill">New Skill</span>' : ''}
               </div>
               <button class="gbtn gbtn-gold gbtn-lg" id="btn-do-evolve" ${state.gold < preview.cost ? 'disabled' : ''}>
                 EVOLVE · <img src="./art/ui/icon_gold.webp" class="mini-wiki-ico" alt="" /> ${preview.cost.toLocaleString()}
               </button>`
            : `<span class="evo-hint">${spawn ? 'Select a duplicate Seed below' : 'Select a Familiar with duplicates below'}</span>`
        }
      </div>
    </div>

    ${pathHtml}
    ${peHtml}

    <div class="ds-plate evo-list-plate">${spawn ? 'Select Seed' : 'Ready to Evolve'}</div>
    <div class="vault-grid">
      ${
        (spawn ? eligibleSeeds : eligibleSpawns).length > 0
          ? (spawn ? eligibleSeeds : eligibleSpawns)
              .map((f) =>
                renderFamiliarTile(f, {
                  selected: f.uid === uiState.evoSpawnUid || f.uid === uiState.evoSeedUid,
                  inBrigade: state.brigade.includes(f.uid),
                  extraTag: `<span class="meta-chip">${spawn ? 'Seed' : `×${counts[f.templateId]}`}</span>`,
                })
              )
              .join('')
          : spawn && state.roster.some((f) => f.uid !== spawn.uid && f.templateId === spawn.templateId && state.brigade.includes(f.uid))
            ? `<div class="ds-parchment empty-game-hint">Matching copy is in your active Brigade. Swap it out in Brigade first.</div>`
            : `<div class="ds-parchment empty-game-hint">Capture duplicates on the map or draw Pacts to evolve.</div>`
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
  const xpPct = Math.min(100, Math.round(((master.skillXp + previewXp) / Math.max(1, needed)) * 100));
  const curPct = Math.min(100, Math.round((master.skillXp / Math.max(1, needed)) * 100));
  const sacCandidates = state.roster.filter(
    (f) => f.uid !== master.uid && f.uid !== state.warlordUid && !state.brigade.includes(f.uid)
  );

  return `
    <div class="ritual-scene-card">
      <div class="ritual-hero-stage">
        <img src="${masterTpl.img}" class="ritual-hero-fig" alt="${masterTpl.name}" />
        <div class="ritual-hero-info">
          <div class="ritual-hero-name">${getDisplayName(master)}</div>
          <div class="ritual-skill-meter">
            <span class="ritual-sk-lv">Skill Lv ${master.skillLevel}/20</span>
            <div class="ritual-bar"><i class="bar-preview" style="width:${xpPct}%"></i><i class="bar-cur" style="width:${curPct}%"></i></div>
            <span class="ritual-sk-xp">${master.skillXp}/${needed}${previewXp > 0 ? ` <b>+${previewXp}</b>` : ''}</span>
          </div>
          <div class="ritual-skill-chips">
            ${masterSkills
              .map((sk) => `<span class="ritual-sk-chip">${icon('sparkles', 'svg-ico-sm')} ${sk.name} <b>${getEffectiveProcRate(sk, master.skillLevel)}%</b></span>`)
              .join('')}
          </div>
        </div>
        <button class="gbtn gbtn-iron gbtn-sm ritual-swap-btn" id="btn-pick-bb-master">Swap</button>
      </div>

      <div class="ritual-offer-grid">
        <div class="ritual-offer-card">
          <span class="offer-ico offer-shade">${icon('blood')}</span>
          <div class="offer-meta">
            <strong>Shade</strong>
            <span>+100 XP · Bag ${state.shades}</span>
          </div>
          <div class="offer-stepper">
            <button class="gbtn gbtn-iron gbtn-sm" id="btn-shade-minus" ${useShades <= 0 ? 'disabled' : ''}>−</button>
            <b>${useShades}</b>
            <button class="gbtn gbtn-iron gbtn-sm" id="btn-shade-plus" ${useShades >= state.shades ? 'disabled' : ''}>+</button>
          </div>
        </div>

        <div class="ritual-offer-card is-sanguine">
          <span class="offer-ico offer-sang">${icon('flame')}</span>
          <div class="offer-meta">
            <strong>Sanguine</strong>
            <span>+300 XP · Bag ${state.sanguineShades}</span>
          </div>
          <div class="offer-stepper">
            <button class="gbtn gbtn-iron gbtn-sm" id="btn-sang-minus" ${useSang <= 0 ? 'disabled' : ''}>−</button>
            <b>${useSang}</b>
            <button class="gbtn gbtn-iron gbtn-sm" id="btn-sang-plus" ${useSang >= state.sanguineShades ? 'disabled' : ''}>+</button>
          </div>
        </div>
      </div>

      <div class="ritual-cta-bar">
        <button class="gbtn gbtn-iron gbtn-sm" id="btn-bb-clear" ${previewXp <= 0 ? 'disabled' : ''}>Clear</button>
        <button class="gbtn gbtn-gold" id="btn-do-bb-ritual" ${previewXp <= 0 ? 'disabled' : ''}>
          RITUAL ${previewXp > 0 ? `· +${previewXp.toLocaleString()} XP` : ''}
        </button>
      </div>
    </div>

    <div class="ds-plate evo-list-plate">Sacrifice Reserves (${sacSet.size} Selected)</div>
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
          : `<div class="ds-parchment empty-game-hint">Use Shades above or summon reserves in Pact Shrine.</div>`
      }
    </div>
  `;
}

function renderEmpowerTab(state, uiState) {
  const target = state.roster.find((f) => f.uid === uiState.empUid) || state.roster[0];
  const tpl = TEMPLATE_BY_ID[target.templateId];
  const rar = getEffectiveRarity(tpl, target.stars);
  const stats = computeFamiliarStats(target);
  const statMeta = [
    ['hp', 'HP', 'heart', '#4ade80'],
    ['atk', 'ATK', 'sword', '#ef4444'],
    ['def', 'DEF', 'shield', '#60a5fa'],
    ['wis', 'WIS', 'sparkles', '#a855f7'],
    ['agi', 'AGI', 'bolt', '#eab308'],
  ];

  return `
    <div class="emp-scene-card">
      <div class="emp-hero">
        <div class="emp-hero-stage ds-r-${rar}">
          <img src="${tpl.img}" class="emp-hero-fig" alt="${tpl.name}" />
        </div>
        <div class="emp-hero-meta">
          <div class="emp-hero-name">${getDisplayName(target)}</div>
          <div class="emp-hero-sub">Lv ${target.level}/${getMaxLevelForInstance(target)} · ${RARITY_META[rar]?.label || rar}</div>
        </div>
        <button class="gbtn gbtn-iron gbtn-sm" id="btn-pick-emp-target">Swap</button>
      </div>

      <div class="emp-rows">
        ${statMeta
          .map(([k, lbl, ico, col]) => {
            const cur = target.crystals?.[k] || 0;
            const avail = state.crystals?.[k] || 0;
            const filledPips = cur >= 100 ? 10 : Math.min(10, Math.floor(cur / 10));
            const remPips = cur >= 100 ? 10 : cur % 10;
            const disabled = avail < 1 || cur >= 100;
            const bulkAmt = Math.min(10, avail, 100 - cur);
            return `
              <div class="emp-row" style="--stat-c:${col}">
                <div class="emp-crystal-slot" title="${lbl} Crystals in Bag">
                  <span class="emp-crystal-gem">${icon(ico, 'svg-ico-sm')}</span>
                  <span class="emp-bag-badge ${avail === 0 ? 'is-zero' : ''}">${avail}</span>
                </div>
                <div class="emp-stat-main">
                  <div class="emp-stat-top">
                    <span class="emp-stat-lbl">${lbl}</span>
                    <strong class="emp-stat-val">${stats[k].toLocaleString()}</strong>
                    <span class="emp-stat-cap">${cur}/100</span>
                  </div>
                  <div class="emp-pips" aria-label="${cur} of 100 sockets">
                    ${Array.from({ length: 10 }, (_, i) => {
                      const cls = i < filledPips ? 'is-tier' : i < remPips ? 'is-lit' : '';
                      return `<i class="${cls}"></i>`;
                    }).join('')}
                  </div>
                </div>
                <div class="emp-actions">
                  <button class="gbtn gbtn-gold gbtn-sm emp-btn" data-emp-stat="${k}" data-emp-amt="1" ${disabled ? 'disabled' : ''}>
                    +10 ${lbl}
                  </button>
                  ${
                    bulkAmt > 1
                      ? `<button class="gbtn gbtn-iron gbtn-sm emp-btn-bulk" data-emp-stat="${k}" data-emp-amt="${bulkAmt}">×${bulkAmt}</button>`
                      : ''
                  }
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
  `;
}
