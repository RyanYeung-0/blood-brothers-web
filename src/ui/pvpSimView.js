// Ranked Rival Player Coliseum Ladder & 5v5 Deck-Style Battle Simulator (ZERO HTML <select> forms!)

import { COLISEUM_LEAGUES, COLISEUM_RIVALS, getLeagueForTrophies } from '../data/coliseum.js';
import { FORMATIONS_BY_ID, ROW_INFO } from '../data/formations.js';
import { TEMPLATE_BY_ID, RARITY_META } from '../data/roster.js';
import { renderFormationDiagram } from './renderHelpers.js';
import { icon } from './icons.js';
import { computePower, createFamiliarInstance, getMaxLevelForInstance } from '../engine/state.js';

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

function rarityClass(tpl, stars = 1) {
  const r = tpl?.rarity || 'common';
  return `ds-r-${r}`;
}

function estimateRivalPower(rival) {
  let total = 0;
  for (const id of rival.squad || []) {
    const tpl = TEMPLATE_BY_ID[id];
    if (!tpl) continue;
    const st = tpl.isWarlord ? 1 : Math.min(tpl.maxStars || 1, rival.stars || 1);
    const inst = createFamiliarInstance(id, { stars: st, level: rival.level || 1 });
    inst.level = Math.min(getMaxLevelForInstance(inst), rival.level || 1);
    total += computePower(inst);
  }
  return total;
}

function renderSquadLine(units, side) {
  return `
    <div class="vs-squad vs-squad--${side}">
      ${units
        .map(
          (u, i) => `
          <div class="vs-squad-slot ${i === 2 ? 'is-center' : ''}" title="${u.name}">
            <div class="ds-pedestal vs-mini"><img src="${u.img}" alt="${u.name}" /></div>
            <span class="vs-mini-lv">LV.${u.level}</span>
          </div>`
        )
        .join('')}
    </div>`;
}

function renderRankedTab(state, uiState) {
  const trophies = state.trophies ?? 80;
  const curLeague = getLeagueForTrophies(trophies);
  const nextLeague = COLISEUM_LEAGUES[curLeague.leagueIdx + 1] || null;
  const claimedSet = new Set(state.claimedLeagueChests || []);
  const progressPct = nextLeague
    ? Math.max(0, Math.min(100, Math.round(((trophies - curLeague.minTrophies) / (nextLeague.minTrophies - curLeague.minTrophies)) * 100)))
    : 100;

  const scoutSeed = uiState.rivalScoutSeed || 0;
  const rivals = pickMatchmakingRivals('auto', curLeague.leagueIdx, scoutSeed);
  const pick = Math.min(rivals.length - 1, uiState.rivalPick || 0);
  const rival = rivals[pick];
  const rLeague = COLISEUM_LEAGUES[rival.leagueIdx] || COLISEUM_LEAGUES[0];
  const rForm = FORMATIONS_BY_ID[rival.formation] || FORMATIONS_BY_ID.skein_5;
  const rWl = TEMPLATE_BY_ID[rival.warlordId] || TEMPLATE_BY_ID.the_white_knight;

  // Player brigade
  const myInsts = (state.brigade || []).map((uid) => state.roster.find((f) => f.uid === uid)).filter(Boolean);
  const myPower = myInsts.reduce((s, f) => s + computePower(f), 0);
  const myWlInst = state.roster.find((f) => f.uid === state.warlordUid);
  const myWl = TEMPLATE_BY_ID[myWlInst?.templateId] || TEMPLATE_BY_ID.the_white_knight;
  const myForm = FORMATIONS_BY_ID[state.formationId] || FORMATIONS_BY_ID.skein_5;
  const rivalPower = estimateRivalPower(rival);
  const ratio = myPower / Math.max(1, rivalPower);
  const verdict = ratio >= 1.15 ? ['FAVORED', 'is-good'] : ratio >= 0.9 ? ['EVEN MATCH', 'is-even'] : ['DANGEROUS', 'is-bad'];
  const powPct = Math.round((myPower / Math.max(1, myPower + rivalPower)) * 100);

  const myUnits = myInsts.map((f) => ({ img: TEMPLATE_BY_ID[f.templateId].img, name: TEMPLATE_BY_ID[f.templateId].name, level: f.level }));
  const rivalUnits = rival.squad
    .map((id) => TEMPLATE_BY_ID[id])
    .filter(Boolean)
    .map((t) => ({ img: t.img, name: t.name, level: rival.level }));

  const claimableCount = COLISEUM_LEAGUES.filter(
    (lg) => trophies >= lg.promotionChest.claimAtTrophies && !claimedSet.has(lg.promotionChest.id)
  ).length;

  return `
    <div class="vs-arena" style="--lg-col:${curLeague.badgeColor};background-image:url('${rLeague.bg}')">
      <div class="vs-arena-shade"></div>

      <div class="vs-topbar">
        <div class="vs-league">
          <div class="ds-medallion vs-league-crest" style="--rc:${curLeague.badgeColor}"><img src="./art/ui/icon_glory.webp" alt="" /></div>
          <div class="vs-league-info">
            <span class="ds-label" style="color:${curLeague.badgeColor}">Coliseum League</span>
            <strong class="vs-league-name">${curLeague.name}</strong>
            <div class="ds-meter vs-league-meter"><i style="width:${progressPct}%"></i></div>
            <span class="vs-league-next">${trophies.toLocaleString()} BP${nextLeague ? ` / ${nextLeague.minTrophies.toLocaleString()} → ${nextLeague.name}` : ' · APEX'}</span>
          </div>
        </div>
        <div class="vs-top-actions">
          <button class="ds-btn ds-btn--iron ds-btn--sm vs-chest-btn ${claimableCount ? 'has-claim' : ''}" id="btn-toggle-chests">
            <img src="./art/ui/chest.webp" alt="" /> REWARDS${claimableCount ? `<b class="vs-badge">${claimableCount}</b>` : ''}
          </button>
          <button class="ds-btn ds-btn--iron ds-btn--sm" id="btn-scout-rivals">${icon('shuffle', 'svg-ico-sm')} NEW RIVALS</button>
        </div>
      </div>

      ${
        uiState.showChestTrack || claimableCount
          ? `<div class="vs-chest-road">
              ${COLISEUM_LEAGUES.map((lg) => {
                const chest = lg.promotionChest;
                const reached = trophies >= chest.claimAtTrophies;
                const claimed = claimedSet.has(chest.id);
                const famTpl = chest.rewards.rewardFamiliar ? TEMPLATE_BY_ID[chest.rewards.rewardFamiliar] : null;
                return `
                  <div class="vs-chest-node ${reached && !claimed ? 'claimable' : ''} ${claimed ? 'claimed' : ''}" style="--lg-col:${lg.badgeColor}">
                    <img src="${famTpl ? famTpl.img : './art/ui/chest.webp'}" alt="" class="vs-chest-art" />
                    <span class="vs-chest-pts">${chest.claimAtTrophies.toLocaleString()}</span>
                    ${
                      claimed
                        ? `<span class="vs-chest-state">${icon('check', 'svg-ico-sm')}</span>`
                        : reached
                        ? `<button class="ds-btn ds-btn--sm ds-btn--pulse" data-claim-league-chest="${chest.id}">CLAIM</button>`
                        : `<img src="./art/ui/icon_lock.webp" class="vs-chest-lock" alt="locked" />`
                    }
                  </div>`;
              }).join('<i class="vs-road-link"></i>')}
            </div>`
          : ''
      }

      <div class="vs-rival-picker">
        ${rivals
          .map((r, i) => {
            const t = TEMPLATE_BY_ID[r.warlordId] || TEMPLATE_BY_ID.the_white_knight;
            const lg = COLISEUM_LEAGUES[r.leagueIdx] || COLISEUM_LEAGUES[0];
            return `
              <button class="vs-pick ${i === pick ? 'active' : ''}" data-pick-rival="${i}">
                <div class="ds-medallion" style="--rc:${lg.badgeColor}"><img src="${t.img}" alt="" /></div>
                <span class="vs-pick-name">${r.playerName}</span>
                <span class="vs-pick-stars">${'★'.repeat(r.difficulty)}</span>
              </button>`;
          })
          .join('')}
      </div>

      <div class="vs-faceoff">
        <div class="vs-side vs-side--me">
          <span class="ds-label">You · ${myForm.name}</span>
          <div class="ds-pedestal vs-champion"><img src="${myWl.img}" alt="${myWl.name}" /></div>
          <strong class="vs-name">${myWl.name}</strong>
          <span class="ds-chip">${icon('swords', 'svg-ico-sm')} ${myPower.toLocaleString()}</span>
        </div>

        <div class="vs-emblem">
          <span class="vs-emblem-text">VS</span>
          <span class="vs-verdict ${verdict[1]}">${verdict[0]}</span>
        </div>

        <div class="vs-side vs-side--rival">
          <span class="ds-label" style="color:${rLeague.badgeColor}">&lt;${rival.guild}&gt; · ${rForm.name}</span>
          <div class="ds-pedestal vs-champion is-rival"><img src="${rWl.img}" alt="${rWl.name}" /></div>
          <strong class="vs-name">${rival.playerName}</strong>
          <span class="ds-chip">${icon('swords', 'svg-ico-sm')} ${rivalPower.toLocaleString()}</span>
          <div class="vs-taunt">“${rival.taunt}”</div>
        </div>
      </div>

      <div class="vs-power-bar"><i style="width:${powPct}%"></i><b style="left:${powPct}%"></b></div>

      <div class="vs-squads">
        ${renderSquadLine(myUnits, 'me')}
        ${renderSquadLine(rivalUnits, 'rival')}
      </div>

      <div class="vs-cta">
        <div class="vs-rewards">
          <span class="ds-chip">${icon('trophy', 'svg-ico-sm')} +${rival.winTrophies} BP</span>
          <span class="ds-chip">${icon('blood', 'svg-ico-sm')} +${rival.rewardCoins}</span>
          <span class="ds-chip"><img src="./art/ui/icon_gold.webp" alt="" /> +${rival.rewardGold.toLocaleString()}</span>
        </div>
        <button class="ds-btn ds-btn--blood ds-btn--hero ds-btn--pulse" data-duel-rival="${rival.id}">${icon('swords')} FIGHT!</button>
      </div>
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
