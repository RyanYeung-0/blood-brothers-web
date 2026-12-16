// Modern Visual Coliseum & 5v5 Deck-Style Battle Simulator (ZERO HTML <select> forms!)

import { PVP_RANKS } from '../data/campaign.js';
import { FORMATIONS, FORMATIONS_BY_ID, ROW_INFO } from '../data/formations.js';
import { TEMPLATE_BY_ID, RARITY_META } from '../data/roster.js';
import { renderFormationDiagram } from './renderHelpers.js';
import { icon } from './icons.js';

export function renderPvpView(state, uiState) {
  const mode = uiState.pvpMode || 'ranked';
  const curRank = PVP_RANKS[Math.min(state.pvpRankIdx, PVP_RANKS.length - 1)];

  return `
    <div class="game-seg-bar">
      <button class="gbtn ${mode === 'ranked' ? 'gbtn-gold' : 'gbtn-iron'}" data-pvp-mode="ranked">
        <img src="./art/ui/icon_arena.webp" class="btn-wiki-ico" alt="" /> Coliseum Gauntlet
      </button>
      <button class="gbtn ${mode === 'sandbox' ? 'gbtn-gold' : 'gbtn-iron'}" data-pvp-mode="sandbox">
        ${icon('swords')} 5v5 Battle Simulator
      </button>
    </div>
    ${mode === 'ranked' ? renderRankedTab(state, curRank) : renderSandboxTab(uiState)}
  `;
}

function renderRankedTab(state, curRank) {
  return `
    <div class="rank-banner-bar">
      <div class="rank-banner-left">
        <img src="./art/ui/icon_glory.webp" class="rank-crest-img" alt="" />
        <div>
          <div class="game-kicker">YOUR TITLE</div>
          <div class="game-headline">${curRank.title}</div>
        </div>
      </div>
      <div class="rank-banner-stats">
        <span class="hud-badge gold">+${Math.round((curRank.titleBonus - 1) * 100)}% ATK/WIS/AGI</span>
        <span class="hud-badge crimson">${state.pvpWins} WINS</span>
      </div>
    </div>

    <div class="gauntlet-list">
      ${PVP_RANKS.map((rank, idx) => {
        const form = FORMATIONS_BY_ID[rank.formation];
        const defeated = idx < state.pvpRankIdx;
        const locked = idx > state.pvpRankIdx;
        const current = idx === state.pvpRankIdx;
        return `
          <div class="gauntlet-card ${current ? 'is-current' : ''} ${locked ? 'is-locked' : ''}" style="background-image: linear-gradient(90deg, rgba(16,11,13,0.92) 25%, rgba(16,11,13,0.72) 100%), url('${rank.bg}')">
            <div class="gauntlet-info">
              <div class="gauntlet-title-row">
                <span class="gauntlet-rank-tag">${rank.title}</span>
                ${defeated ? '<span class="cleared-seal">CLEARED</span>' : ''}
              </div>
              <div class="gauntlet-name">${rank.enemyName}</div>
              <div class="gauntlet-meta">
                <span class="meta-chip">${form.name}</span>
                <span class="meta-chip">LV.${rank.level}</span>
                <span class="meta-chip reward">${icon('blood', 'svg-ico-sm')} ${rank.rewardCoins}</span>
                <span class="meta-chip reward"><img src="./art/ui/icon_gold.webp" class="mini-wiki-ico" alt="" /> ${rank.rewardGold.toLocaleString()}</span>
              </div>
            </div>

            <div class="gauntlet-squad">
              ${rank.squad
                .map(
                  (id) => `
                  <div class="squad-mini-pedestal" title="${TEMPLATE_BY_ID[id].name}">
                    <img src="${TEMPLATE_BY_ID[id].img}" alt="${TEMPLATE_BY_ID[id].shortName}" />
                  </div>`
                )
                .join('')}
            </div>

            <div class="gauntlet-cta">
              <button class="gbtn ${locked ? 'gbtn-iron' : 'gbtn-crimson'}" data-pvp-challenge="${idx}" ${locked ? 'disabled' : ''}>
                ${locked ? `<img src="./art/ui/icon_lock.webp" class="btn-wiki-ico" alt="" /> LOCKED` : defeated ? 'REMATCH' : 'DUEL!'}
              </button>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderSandboxTab(uiState) {
  const sim = uiState.sim;
  const f1 = FORMATIONS_BY_ID[sim.p1Form];
  const f2 = FORMATIONS_BY_ID[sim.p2Form];

  const renderDeckBoard = (sideKey, label, form, slots, accentCls) => `
    <div class="sim-deck-board ${accentCls}">
      <div class="sim-deck-header">
        <div>
          <div class="game-kicker">${sideKey === 'p1' ? 'BOTTOM BRIGADE' : 'TOP BRIGADE'}</div>
          <div class="sim-deck-title">${label}</div>
        </div>
        <button class="sim-form-pill" data-cycle-sim-form="${sideKey}" title="Click to cycle Formation">
          <span>${form.name}</span>
          <div style="width:54px">${renderFormationDiagram(form)}</div>
        </button>
      </div>

      <div class="sim-deck-slots">
        ${slots
          .map((tplId, idx) => {
            const rowInfo = ROW_INFO[form.rows[idx]];
            const tpl = TEMPLATE_BY_ID[tplId];
            const rarCol = RARITY_META[tpl.rarity]?.color || '#d9ae58';
            return `
              <button class="deck-unit-slot slot-depth-${form.rows[idx]}" data-open-sim-picker="${sideKey}:${idx}" style="--rar-col:${rarCol}">
                <span class="pos-pill ${rowInfo.cls}">${rowInfo.code}</span>
                <div class="deck-slot-art">
                  <img src="${tpl.img}" alt="${tpl.shortName}" />
                </div>
                <span class="deck-slot-name">${tpl.shortName}</span>
                <span class="deck-slot-swap">SWAP</span>
              </button>
            `;
          })
          .join('')}
      </div>
    </div>
  `;

  return `
    <div class="sim-arena-wrap">
      ${renderDeckBoard('p2', 'Challenger Brigade', f2, sim.p2Slots, 'side-crimson')}

      <div class="sim-vs-bar">
        <div class="sim-vs-actions">
          <button class="gbtn gbtn-crimson gbtn-lg" id="btn-sim-watch">${icon('swords')} CLASH!</button>
          <button class="gbtn gbtn-gold" id="btn-sim-mc">${icon('sparkles')} SIM 100×</button>
          <button class="gbtn gbtn-iron" id="btn-sim-random">RANDOMIZE</button>
        </div>
        ${
          sim.lastMc
            ? `<div class="tug-bar-wrap">
                 <div class="tug-labels">
                   <span class="text-gold">YOUR SIDE ${sim.lastMc.playerWinRate}% (${sim.lastMc.playerWins}W)</span>
                   <span class="text-muted">AVG ${sim.lastMc.avgRounds} ${sim.lastMc.avgRounds === 1 ? 'ROUND' : 'ROUNDS'}</span>
                   <span class="text-crimson">${(100 - sim.lastMc.playerWinRate).toFixed(1)}% (${sim.lastMc.enemyWins}W)</span>
                 </div>
                 <div class="tug-track">
                   <div class="tug-fill-p1" style="width:${sim.lastMc.playerWinRate}%"></div>
                 </div>
               </div>`
            : `<div class="sim-tip-strip">Tap any unit slot to pick from all 84 Blood Brothers familiars · Tap Formation pill to switch layout</div>`
        }
      </div>

      ${renderDeckBoard('p1', 'Your POPE Brigade', f1, sim.p1Slots, 'side-gold')}
    </div>
  `;
}
