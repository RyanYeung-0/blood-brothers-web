// Reusable UI rendering helpers for Blood Brothers Web Revival

import { TEMPLATE_BY_ID, RARITY_META } from '../data/roster.js';
import { SKILLS, getEffectiveProcRate } from '../data/skills.js';
import {
  computeFamiliarStats,
  computePower,
  getDisplayName,
  getEffectiveRarity,
  getInstanceSkills,
  getMaxLevelForInstance,
} from '../engine/state.js';
import { icon } from './icons.js';

export function renderRarityBadge(rarity) {
  const m = RARITY_META[rarity] || RARITY_META.common;
  return `<span class="rarity-badge" style="color:${m.color};background:${m.bg};border:1px solid ${m.color}55">${m.label}</span>`;
}

export function renderFormationDiagram(formation) {
  // 3 rows (1=Front top, 2=Mid middle, 3=Rear bottom) x 5 columns
  let cells = '';
  for (let row = 1; row <= 3; row++) {
    for (let col = 0; col < 5; col++) {
      const filled = formation.rows[col] === row;
      cells += `<span class="form-dot ${filled ? `filled-${row}` : ''}"></span>`;
    }
  }
  return `<div class="formation-mini-diagram">${cells}</div>`;
}

export function renderFamiliarTile(inst, { selected = false, inBrigade = false, extraTag = '' } = {}) {
  const tpl = TEMPLATE_BY_ID[inst.templateId];
  const rar = getEffectiveRarity(tpl, inst.stars);
  const rarMeta = RARITY_META[rar] || RARITY_META.common;
  const maxLv = getMaxLevelForInstance(inst);
  const pwr = computePower(inst);
  const stars = tpl.isWarlord ? 'WARLORD' : `${'★'.repeat(inst.stars)}${'☆'.repeat(Math.max(0, tpl.maxStars - inst.stars))}`;
  const peBadge =
    inst.isPE === true
      ? `<span class="rarity-badge" style="color:#86efac;background:#14331d;border:1px solid #22c55e66">PE</span>`
      : inst.isPE === false
      ? `<span class="rarity-badge" style="color:#fca5a5;background:#3a1619">NPE</span>`
      : '';

  return `
    <div class="fam-tile ${selected ? 'selected' : ''} ${inBrigade ? 'in-brigade' : ''}" data-fam-uid="${inst.uid}">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:4px">
        ${renderRarityBadge(rar)}
        <span style="font-size:10.5px;color:${rarMeta.color};font-weight:700">${stars}</span>
      </div>
      <div class="fam-card-art">
        <img src="${tpl.img}" alt="${tpl.name}" loading="lazy" />
      </div>
      <div style="font-weight:700;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="${getDisplayName(inst)}">
        ${getDisplayName(inst)}
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;color:var(--muted)">
        <span>Lv.${inst.level}/${maxLv} · Sk.${inst.skillLevel}</span>
        ${peBadge}
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;font-size:11px">
        <span class="text-gold">PWR ${pwr.toLocaleString()}</span>
        ${extraTag}
      </div>
    </div>
  `;
}

export function renderFamiliarInspectorModal(inst) {
  const tpl = TEMPLATE_BY_ID[inst.templateId];
  const rar = getEffectiveRarity(tpl, inst.stars);
  const rarMeta = RARITY_META[rar] || RARITY_META.common;
  const stats = computeFamiliarStats(inst);
  const maxLv = getMaxLevelForInstance(inst);
  const skills = getInstanceSkills(inst)
    .map((id) => SKILLS[id])
    .filter(Boolean);

  const isHighTier = ['epic', 'legendary', 'mythic', 'warlord'].includes(rar);
  const haloClass = rar === 'mythic' ? 'halo-mythic' : isHighTier ? 'halo-gold' : '';
  const starsHtml = tpl.isWarlord
    ? `<span class="parch-star-wl">WARLORD</span>`
    : Array.from({ length: tpl.maxStars || 1 }, (_, i) =>
        `<span class="parch-star ${i < inst.stars ? 'lit' : 'dim'}">★</span>`
      ).join('');

  const statRows = [
    ['hp', 'HP', 'heart'],
    ['atk', 'ATK', 'sword'],
    ['def', 'DEF', 'shield'],
    ['wis', 'WIS', 'sparkles'],
    ['agi', 'AGI', 'bolt'],
  ];

  const seedTotal = Object.values(inst.seedBonus || {}).reduce((a, b) => a + b, 0);
  const crysTotal = Object.values(inst.crystals || {}).reduce((a, b) => a + b, 0) * 10;

  return `
    <div class="modal-backdrop" id="inspector-modal">
      <div class="bb-scroll-modal">
        <div class="bb-scroll-roller roller-top">
          <span class="roller-cap cap-l"></span>
          <span class="roller-bar"></span>
          <span class="roller-cap cap-r"></span>
        </div>

        <div class="bb-parchment-body">
          <div class="parch-inner-frame">
            <div class="parch-top-meta">
              <span class="parch-lv-stamp">LV.${inst.level}/${maxLv} · SK.${inst.skillLevel}/20</span>
              <span class="parch-race-stamp">${tpl.race} · ${tpl.archetype || tpl.role}${inst.isPE === true ? ' · PE' : ''}</span>
            </div>

            <div class="parch-hero-stage ${haloClass}">
              <div class="parch-halo-glow"></div>
              <img src="${tpl.img}" alt="${tpl.name}" class="parch-giant-art" />

              <div class="parch-seal-cluster">
                <div class="parch-rarity-coin rar-${rar}" title="${rarMeta.label}">
                  <span>${rarMeta.short}</span>
                </div>
                <div class="parch-stars-row">${starsHtml}</div>
              </div>

              <div class="parch-stat-col">
                ${statRows
                  .map(
                    ([k, lbl, icoName]) => `
                    <div class="parch-stat-row stat-${k}">
                      <span class="parch-stat-ico">${icon(icoName, 'svg-ico-sm')}</span>
                      <span class="parch-stat-lbl">${lbl}</span>
                      <span class="parch-stat-val">${stats[k].toLocaleString()}</span>
                    </div>`
                  )
                  .join('')}
              </div>
            </div>

            <div class="parch-identity">
              <h2 class="parch-unit-name">${getDisplayName(inst)}</h2>
              ${
                seedTotal > 0 || crysTotal > 0
                  ? `<div class="parch-bonus-line">Seed +${seedTotal.toLocaleString()} · Crystals +${crysTotal.toLocaleString()}</div>`
                  : ''
              }
            </div>

            <div class="parch-skills-block">
              ${skills
                .map(
                  (sk) => `
                  <div class="parch-skill-entry">
                    <div class="parch-skill-head">
                      <span class="parch-skill-name">${sk.name}</span>
                      <span class="parch-skill-proc">${sk.category.toUpperCase()} · ${getEffectiveProcRate(sk, inst.skillLevel)}%</span>
                    </div>
                    <div class="parch-skill-desc">${sk.desc}</div>
                  </div>`
                )
                .join('')}
            </div>

            <div class="parch-action-row">
              ${
                tpl.isWarlord
                  ? `<button class="gbtn gbtn-gold gbtn-sm" data-inspect-action="skills:${inst.uid}">SKILLS</button>`
                  : `<button class="gbtn gbtn-gold gbtn-sm" data-inspect-action="evolution:${inst.uid}">EVOLVE</button>`
              }
              <button class="gbtn gbtn-iron gbtn-sm" data-inspect-action="blood_brothers:${inst.uid}">RITUAL</button>
              <button class="gbtn gbtn-iron gbtn-sm" data-inspect-action="empower:${inst.uid}">EMPOWER</button>
              <button class="gbtn gbtn-iron gbtn-sm" data-inspect-action="train:${inst.uid}">TRAIN</button>
            </div>

            <div class="parch-ok-wrap">
              <button class="gbtn gbtn-crimson parch-ok-btn" id="btn-close-inspector">OK</button>
            </div>
          </div>
        </div>

        <div class="bb-scroll-roller roller-bottom">
          <span class="roller-cap cap-l"></span>
          <span class="roller-bar"></span>
          <span class="roller-cap cap-r"></span>
        </div>
      </div>
    </div>
  `;
}
