// Ranked Rival Player Coliseum Ladder & 5v5 Deck-Style Battle Simulator (ZERO HTML <select> forms!)

import { COLISEUM_LEAGUES, COLISEUM_RIVALS, getLeagueForTrophies } from '../data/coliseum.js';
import { FORMATIONS_BY_ID, ROW_INFO } from '../data/formations.js';
import { TEMPLATE_BY_ID, RARITY_META } from '../data/roster.js';
import { renderFormationDiagram } from './renderHelpers.js';
import { icon } from './icons.js';

export function renderPvpView(state, uiState) {
  const mode = uiState.pvpMode || 'ranked';

  return `
    <div class="game-seg-bar">
      <button class="gbtn ${mode === 'ranked' ? 'gbtn-gold' : 'gbtn-iron'}" data-pvp-mode="ranked">
        <img src="./art/ui/icon_arena.webp" class="btn-wiki-ico" alt="" /> Coliseum Ladder
      </button>
      <button class="gbtn ${mode === 'sandbox' ? 'gbtn-gold' : 'gbtn-iron'}" data-pvp-mode="sandbox">
        ${icon('swords')} 5v5 Battle Simulator
      </button>
    </div>
    ${mode === 'ranked' ? renderRankedTab(state, uiState) : renderSandboxTab(uiState)}
  `;
}

function pickMatchmakingRivals(filterLeagueIdx, curLeagueIdx, scoutSeed) {
  let pool;
  if (filterLeagueIdx === 'auto' || filterLeagueIdx === undefined || filterLeagueIdx === null) {
    // Current league rivals + peers from adjacent leagues for rich matchmaking variety
    const exact = COLISEUM_RIVALS.filter((r) => r.leagueIdx === curLeagueIdx);
    const higher = COLISEUM_RIVALS.filter((r) => r.leagueIdx === Math.min(COLISEUM_LEAGUES.length - 1, curLeagueIdx + 1));
    const lower = curLeagueIdx > 0 ? COLISEUM_RIVALS.filter((r) => r.leagueIdx === curLeagueIdx - 1) : [];
    pool = [...exact, ...higher.slice(0, 2), ...lower.slice(0, 1)];
    if (scoutSeed === 0) return exact.slice(0, 3);
  } else {
    pool = COLISEUM_RIVALS.filter((r) => r.leagueIdx === Number(filterLeagueIdx));
  }
  if (pool.length <= 3) return pool;
  const offset = (scoutSeed * 2) % pool.length;
  const picked = [];
  for (let i = 0; i < 3; i++) {
    picked.push(pool[(offset + i) % pool.length]);
  }
  return picked;
}

function renderRankedTab(state, uiState) {
  const trophies = state.trophies ?? 80;
  const curLeague = getLeagueForTrophies(trophies);
  const nextLeague = COLISEUM_LEAGUES[curLeague.leagueIdx + 1] || null;
  const claimedSet = new Set(state.claimedLeagueChests || []);

  const progressPct = nextLeague
    ? Math.max(0, Math.min(100, Math.round(((trophies - curLeague.minTrophies) / (nextLeague.minTrophies - curLeague.minTrophies)) * 100)))
    : 100;

  const filterLeague = uiState.coliseumLeagueFilter ?? 'auto';
  const scoutSeed = uiState.rivalScoutSeed || 0;
  const rivals = pickMatchmakingRivals(filterLeague, curLeague.leagueIdx, scoutSeed);

  return `
    <div class="coliseum-league-banner" style="--lg-col:${curLeague.badgeColor};background-image:linear-gradient(92deg, rgba(16,10,12,0.94) 36%, rgba(22,12,14,0.72) 100%), url('${curLeague.bg}')">
      <div class="league-banner-top">
        <div class="league-crest-group">
          <div class="league-emblem-ring" style="border-color:${curLeague.badgeColor}">
            <img src="./art/ui/icon_glory.webp" alt="${curLeague.name}" />
          </div>
          <div>
            <div class="game-kicker" style="color:${curLeague.badgeColor}">COLISEUM LEAGUE</div>
            <div class="league-name-big">${curLeague.name}</div>
          </div>
        </div>

        <div class="league-score-pills">
          <span class="hud-badge gold">${icon('trophy', 'svg-ico-sm')} ${trophies.toLocaleString()} BP</span>
          <span class="hud-badge crimson">+${Math.round((curLeague.titleBonus - 1) * 100)}% BONUS</span>
          <span class="meta-chip">${state.pvpWins || 0} WINS</span>
        </div>
      </div>

      <div class="league-progress-wrap">
        <div class="league-progress-labels">
          <span>${curLeague.name} (${curLeague.minTrophies} BP)</span>
          <span>${nextLeague ? `NEXT: ${nextLeague.name} (${nextLeague.minTrophies.toLocaleString()} BP)` : 'APEX SOVEREIGN LEAGUE'}</span>
        </div>
        <div class="league-progress-track">
          <div class="league-progress-fill" style="width:${progressPct}%;background:linear-gradient(90deg, ${curLeague.badgeColor}, #ffe588)"></div>
        </div>
      </div>
    </div>

    <div class="game-section-label" style="margin-top:10px">PROMOTION CHEST TRACK</div>
    <div class="chest-track-5">
      ${COLISEUM_LEAGUES.map((lg) => {
        const chest = lg.promotionChest;
        const reached = trophies >= chest.claimAtTrophies;
        const claimed = claimedSet.has(chest.id);
        const famTpl = chest.rewards.rewardFamiliar ? TEMPLATE_BY_ID[chest.rewards.rewardFamiliar] : null;
        return `
          <div class="promo-chest-node ${reached && !claimed ? 'claimable' : ''} ${claimed ? 'claimed' : ''}" style="--lg-col:${lg.badgeColor}">
            <div class="promo-chest-pts" style="color:${lg.badgeColor}">${chest.claimAtTrophies.toLocaleString()} BP</div>
            <div class="promo-chest-visual">
              ${
                famTpl
                  ? `<img src="${famTpl.img}" alt="${famTpl.shortName}" class="promo-fam-thumb" title="${famTpl.name}" />`
                  : `<img src="./art/ui/chest.webp" alt="${chest.name}" class="promo-chest-img" />`
              }
            </div>
            <div class="promo-chest-title">${lg.name.split(' ')[0]}</div>
            <div class="promo-chest-sub">${famTpl ? famTpl.shortName : `${chest.rewards.bloodCoins} BC`}</div>
            ${
              claimed
                ? `<span class="cleared-seal">${icon('check', 'svg-ico-sm')} CLAIMED</span>`
                : reached
                ? `<button class="gbtn gbtn-gold gbtn-sm promo-claim-btn" data-claim-league-chest="${chest.id}">CLAIM</button>`
                : `<span class="promo-lock-tag"><img src="./art/ui/icon_lock.webp" class="mini-wiki-ico" alt="" /> LOCKED</span>`
            }
          </div>
        `;
      }).join('')}
    </div>

    <div class="rival-board-bar">
      <div class="rival-league-filters">
        <button class="btn-chip ${filterLeague === 'auto' ? 'active' : ''}" data-coliseum-filter="auto">MY TIER</button>
        ${COLISEUM_LEAGUES.map(
          (lg) => `
          <button class="btn-chip ${String(filterLeague) === String(lg.leagueIdx) ? 'active' : ''}" data-coliseum-filter="${lg.leagueIdx}" style="--lg-col:${lg.badgeColor}">
            ${lg.name.split(' ')[0]}
          </button>`
        ).join('')}
      </div>
      <button class="gbtn gbtn-iron gbtn-sm" id="btn-scout-rivals">${icon('shuffle', 'svg-ico-sm')} SCOUT RIVALS</button>
    </div>

    <div class="rival-cards-grid">
      ${rivals
        .map((rival) => {
          const lg = COLISEUM_LEAGUES[rival.leagueIdx] || COLISEUM_LEAGUES[0];
          const form = FORMATIONS_BY_ID[rival.formation] || FORMATIONS_BY_ID.skein_5;
          const wlTpl = TEMPLATE_BY_ID[rival.warlordId] || TEMPLATE_BY_ID.the_white_knight;
          const diffStars = `${'★'.repeat(rival.difficulty)}${'☆'.repeat(Math.max(0, 5 - rival.difficulty))}`;
          return `
            <div class="rival-card" style="--lg-col:${lg.badgeColor};background-image:linear-gradient(96deg, rgba(16,11,13,0.95) 38%, rgba(20,12,15,0.78) 100%), url('${lg.bg}')">
              <div class="rival-left">
                <div class="rival-avatar-ring" style="border-color:${lg.badgeColor}">
                  <img src="${wlTpl.img}" alt="${rival.playerName}" />
                </div>
                <div class="rival-id-block">
                  <div class="rival-name-row">
                    <strong class="rival-player-name">${rival.playerName}</strong>
                    <span class="rival-guild-tag">&lt;${rival.guild}&gt;</span>
                  </div>
                  <div class="rival-meta-row">
                    <span class="meta-chip" style="border-color:${lg.badgeColor};color:${lg.badgeColor}">${icon('trophy', 'svg-ico-sm')} ${rival.trophies.toLocaleString()}</span>
                    <span class="rival-diff-stars" title="Difficulty">${diffStars}</span>
                    <span class="meta-chip">${form.name}</span>
                    <span class="meta-chip">LV.${rival.level}</span>
                  </div>
                  <div class="rival-taunt">"${rival.taunt}"</div>
                </div>
              </div>

              <div class="rival-right">
                <div class="gauntlet-squad">
                  ${rival.squad
                    .map((id) => {
                      const t = TEMPLATE_BY_ID[id];
                      if (!t) return '';
                      return `
                        <div class="squad-mini-pedestal" title="${t.name}">
                          <img src="${t.img}" alt="${t.shortName}" />
                        </div>`;
                    })
                    .join('')}
                </div>

                <div class="rival-cta-col">
                  <div class="rival-rewards-strip">
                    <span class="meta-chip reward">+${rival.winTrophies} BP</span>
                    <span class="meta-chip reward">${icon('blood', 'svg-ico-sm')} ${rival.rewardCoins}</span>
                    <span class="meta-chip reward"><img src="./art/ui/icon_gold.webp" class="mini-wiki-ico" alt="" /> ${rival.rewardGold.toLocaleString()}</span>
                  </div>
                  <button class="gbtn gbtn-crimson" data-duel-rival="${rival.id}">${icon('swords', 'svg-ico-sm')} DUEL!</button>
                </div>
              </div>
            </div>
          `;
        })
        .join('')}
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
            : `<div class="sim-tip-strip">Tap any unit slot to pick from all Blood Brothers familiars · Tap Formation pill to switch layout</div>`
        }
      </div>

      ${renderDeckBoard('p1', 'Your POPE Brigade', f1, sim.p1Slots, 'side-gold')}
    </div>
  `;
}
