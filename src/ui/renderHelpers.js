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
  const stats = computeFamiliarStats(inst);
  const maxLv = getMaxLevelForInstance(inst);
  const skills = getInstanceSkills(inst)
    .map((id) => SKILLS[id])
    .filter(Boolean);
  const stars = tpl.isWarlord ? 'WARLORD' : `${'★'.repeat(inst.stars)}${'☆'.repeat(Math.max(0, tpl.maxStars - inst.stars))}`;

  return `
    <div class="modal-backdrop" id="inspector-modal">
      <div class="modal-box">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:12px">
          <div>
            <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px">
              ${renderRarityBadge(rar)}
              <span class="text-gold" style="font-size:12px;font-weight:700">${stars}</span>
              ${inst.isPE === true ? '<span class="text-emerald" style="font-size:11px;font-weight:700">PERFECT EVO</span>' : ''}
            </div>
            <h2 style="margin:0;font-family:var(--font-display);font-size:1.2rem;color:var(--gold-bright)">${getDisplayName(inst)}</h2>
            <div class="text-muted" style="font-size:12px">${tpl.race} · ${tpl.archetype || tpl.role} · Lv.${inst.level}/${maxLv} · Skill Lv.${inst.skillLevel}/20</div>
          </div>
          <button class="btn-chip" id="btn-close-inspector">Close</button>
        </div>

        <div style="display:grid;grid-template-columns:150px 1fr;gap:14px;align-items:center;margin-bottom:14px">
          <div style="height:190px;display:flex;align-items:flex-end;justify-content:center;background:radial-gradient(circle at 50% 60%,#3c2023,#120d0f);border-radius:7px;border:1px solid var(--border-brass);padding:6px">
            <img src="${tpl.img}" alt="${tpl.name}" style="max-height:178px;width:auto" />
          </div>
          <div style="display:flex;flex-direction:column;gap:8px">
            <div class="stat-grid-5">
              ${['hp', 'atk', 'def', 'wis', 'agi']
                .map(
                  (k) => `
                  <div class="stat-cell">
                    <span class="k">${k.toUpperCase()}</span>
                    <span class="v">${stats[k].toLocaleString()}</span>
                  </div>`
                )
                .join('')}
            </div>
            <div style="font-size:11.5px;color:var(--muted)">
              Seed Bonus: +${Object.values(inst.seedBonus || {}).reduce((a, b) => a + b, 0).toLocaleString()} ·
              Crystals: +${Object.values(inst.crystals || {}).reduce((a, b) => a + b, 0) * 10}
            </div>
            <div style="display:flex;flex-direction:column;gap:6px">
              ${skills
                .map(
                  (sk) => `
                  <div style="background:#141012;border:1px solid #352b2e;border-radius:5px;padding:7px 9px">
                    <div style="display:flex;justify-content:space-between;align-items:center">
                      <strong style="font-size:12.5px;color:var(--gold-bright)">${sk.name}</strong>
                      <span class="rarity-badge" style="background:#2b1f22;color:var(--ivory)">${sk.category} · ${getEffectiveProcRate(sk, inst.skillLevel)}%</span>
                    </div>
                    <div style="font-size:11.5px;color:var(--muted);margin-top:2px">${sk.desc}</div>
                  </div>`
                )
                .join('')}
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}
