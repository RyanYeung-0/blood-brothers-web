import './styles/main.css';
import { WARLORDS, FAMILIARS, ALL_TEMPLATES, TEMPLATE_BY_ID, RARITY_META, RARITY_ORDER } from './data/roster.js';
import { FORMATIONS, FORMATIONS_BY_ID, ROW_INFO } from './data/formations.js';
import { SKILLS, WARLORD_SKILLS_BY_CATEGORY } from './data/skills.js';
import { REALMS, RAID_BOSSES, PVP_RANKS, NPCS } from './data/campaign.js';
import {
  buildDungeonEncounter,
  buildPvpRivalBrigade,
  buildRaidBossUnit,
  clearSave,
  computeFamiliarStats,
  computePower,
  createFamiliarInstance,
  createNewGame,
  drawPact,
  empowerFamiliar,
  getBrigadeInstances,
  getDisplayName,
  getEffectiveRarity,
  getTitleBonus,
  grantPartyXp,
  healAllFamiliars,
  healReserveStep,
  loadGame,
  performBloodBrothersRitual,
  performEvolution,
  saveGame,
  toBattleUnit,
  trainFamiliarToNextOrMax,
  unlockFormationsForRealm,
  xpNeededForLevel,
} from './engine/state.js';
import { runBattle, runMonteCarloSim } from './engine/combat.js';
import { BattleStagePlayer } from './engine/battleRenderer.js';
import { IsometricZoneCanvas, generateZoneMap } from './engine/isoMap.js';
import { sfx } from './engine/sfx.js';
import { icon } from './ui/icons.js';
import { renderFamiliarInspectorModal, renderFamiliarTile, renderFormationDiagram, renderRarityBadge } from './ui/renderHelpers.js';
import { renderRitualsView } from './ui/ritualView.js';
import { renderPvpView } from './ui/pvpSimView.js';

const rootEl = document.getElementById('app');

let state = loadGame();
if (state && state.zoneNodeId === undefined) {
  state.zoneNodeId = 0;
  state.clearedNodeIds = [0];
  state.woodChests = 0;
  state.goldChests = 0;
  state.morale = 3;
  state.maxMorale = 3;
}
if (state && !state.seenStories) state.seenStories = [];

const uiState = {
  selectedWarlordId: WARLORDS[0].id,
  sheet: null, // null | 'menu' | 'map' | 'battle' | 'event' | 'home'
  menuSubtab: 'brigade', // 'brigade' | 'rituals' | 'pacts'
  mapSelectedRealm: 0,
  mapHint: 'Tap a glowing arrow or press Go to march along the road!',
  selectedBrigadeSlot: null,
  vaultFilter: 'all',
  inspectUid: null,
  captureOffer: null,
  pactReveal: null,
  // Story / NPC Dialogue Queue: { lines: [...], idx: 0, onDone: fn }
  storyQueue: null,
  // Visual Pickers (ZERO <select> dropdowns!)
  unitPicker: null, // { mode: 'sim'|'bb_master'|'emp', target, filter }
  skillPickerSlot: null, // 0 | 1 | 2
  ritualMode: 'evolution',
  evoSpawnUid: null,
  evoSeedUid: null,
  bbMasterUid: null,
  bbSacrificeUids: [],
  bbShades: 0,
  bbSanguineShades: 0,
  empUid: null,
  pvpMode: 'ranked',
  sim: {
    p1Form: 'skein_5',
    p2Form: 'valley_5',
    p1Slots: ['the_white_knight', 'achilles_fallen_hero_ii', 'aegis_the_bulwark', 'rasiel_angel_all_knowing_ii', 'fafnir_fireclad_dragon_ii'],
    p2Slots: ['the_grey_mage', 'thor_god_of_lightning_ii', 'ares_god_of_ruin_ii', 'sekhmet_aflame_ii', 'nidhogg_iceclad_dragon_ii'],
    lastMc: null,
  },
};

let isoController = null;
let currentMapData = null;

function ensureZoneMap() {
  if (!currentMapData || currentMapData.realmIdx !== state.activeRealmIdx || currentMapData.zoneIdx !== state.activeZoneIdx) {
    currentMapData = generateZoneMap(state.activeRealmIdx, state.activeZoneIdx);
  }
  return currentMapData;
}

let toastTimer = null;
function showToast(msg) {
  let el = document.querySelector('.toast-banner');
  if (!el) {
    el = document.createElement('div');
    el.className = 'toast-banner';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.remove(), 3000);
}

function triggerStory(storyKey, lines, bossId = null, onDone = null) {
  if (!lines || lines.length === 0) {
    if (onDone) onDone();
    return;
  }
  if (storyKey && state.seenStories.includes(storyKey)) {
    if (onDone) onDone();
    return;
  }
  if (storyKey) {
    state.seenStories.push(storyKey);
    saveGame(state);
  }
  uiState.storyQueue = { lines, idx: 0, bossId, onDone };
  render();
}

function launchBattle(battleConfig, onAfterBattle) {
  const result = runBattle(battleConfig);
  const overlay = document.createElement('div');
  document.body.appendChild(overlay);
  new BattleStagePlayer(overlay, result, (res) => {
    overlay.remove();
    if (onAfterBattle) onAfterBattle(res);
    render();
  });
}

// === CINEMATIC AWAKENING SCREEN ===
function renderAwakening() {
  if (isoController) {
    isoController.destroy();
    isoController = null;
  }
  const chosen = WARLORDS.find((w) => w.id === uiState.selectedWarlordId) || WARLORDS[0];
  rootEl.innerHTML = `
    <div class="awakening-cinema">
      <div style="text-align:center">
        <div class="game-kicker">DARK FANTASY TACTICAL RPG</div>
        <h1 style="margin:2px 0;font-family:var(--font-display);font-size:clamp(1.9rem,4vw,2.7rem);color:var(--gold-bright);letter-spacing:0.12em;text-shadow:0 4px 18px #000">
          BLOOD BROTHERS
        </h1>
      </div>

      <div class="awakening-stage" style="background-image: linear-gradient(90deg, rgba(14,9,10,0.45) 0%, rgba(15,10,12,0.92) 56%), url('./art/bg/abyss_cathedral.webp')">
        <div class="awakening-hero-fig">
          <img src="${chosen.img}" alt="${chosen.name}" />
        </div>
        <div style="display:flex;flex-direction:column;gap:12px">
          <div>
            <span class="rarity-badge" style="background:#561318;color:var(--gold-bright)">${chosen.race} · ${chosen.archetype}</span>
            <h2 style="margin:4px 0 4px;font-family:var(--font-display);font-size:1.7rem;color:var(--gold-bright);text-shadow:0 3px 8px #000">${chosen.name}</h2>
            <p style="margin:0;color:#e6dac6;font-size:13px">${chosen.desc}</p>
          </div>

          <div class="mini-stat-bars">
            ${['hp', 'atk', 'def', 'wis', 'agi']
              .map((k) => {
                const pct = Math.min(100, Math.round((chosen.maxStats[k] / 17500) * 100));
                return `<div class="mini-stat-row">
                  <span class="text-gold">${k.toUpperCase()}</span>
                  <div class="mini-bar"><div class="mini-bar-fill" style="width:${pct}%"></div></div>
                  <span style="text-align:right">${chosen.maxStats[k].toLocaleString()}</span>
                </div>`;
              })
              .join('')}
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:6px">
            ${chosen.defaultSkills
              .map((id) => `<span class="meta-chip reward">${SKILLS[id].category.toUpperCase()}: ${SKILLS[id].name}</span>`)
              .join('')}
          </div>

          <div>
            <button class="gbtn gbtn-crimson gbtn-lg" id="btn-start-game">
              ${icon('swords')} AWAKEN AS ${chosen.shortName}
            </button>
          </div>
        </div>
      </div>

      <div>
        <div class="game-kicker" style="text-align:center;margin-bottom:8px">CHOOSE YOUR IMMORTAL WARLORD</div>
        <div class="awakening-carousel">
          ${WARLORDS.map(
            (w) => `
            <button class="wl-portrait-tab ${w.id === chosen.id ? 'selected' : ''}" data-pick-warlord="${w.id}">
              <img src="${w.img}" alt="${w.name}" />
              <span>${w.shortName}</span>
            </button>`
          ).join('')}
        </div>
      </div>
    </div>
  `;

  rootEl.querySelectorAll('[data-pick-warlord]').forEach((el) => {
    el.addEventListener('click', () => {
      uiState.selectedWarlordId = el.dataset.pickWarlord;
      sfx.step();
      render();
    });
  });

  rootEl.querySelector('#btn-start-game').addEventListener('click', () => {
    state = createNewGame(uiState.selectedWarlordId);
    state.seenStories = [];
    saveGame(state);
    sfx.ritual();
    const firstZone = REALMS[0].zones[0];
    triggerStory('intro_wm_1', firstZone.storyIntro, firstZone.boss);
  });
}

// === INTERACTIVE ARNASHIA WORLD MAP SHEET ===
function renderWorldMapSheet() {
  const clearedSet = new Set(state.clearedZones);
  const selIdx = uiState.mapSelectedRealm ?? state.activeRealmIdx;
  const selRealm = REALMS[selIdx] || REALMS[0];
  const prevRealmCleared = selIdx === 0 || REALMS[selIdx - 1].zones.every((z) => clearedSet.has(z.id));

  return `
    <div class="arnashia-split">
      <div>
        <div class="arnashia-parchment-box">
          <img src="./art/maps/arnashia_worldmap.webp" alt="World Map of Arnashia" />
          ${REALMS.map((r, idx) => {
            const unlocked = idx === 0 || REALMS[idx - 1].zones.every((z) => clearedSet.has(z.id));
            return `
              <button
                class="map-pin-btn ${idx === selIdx ? 'active' : ''} ${!unlocked ? 'locked' : ''}"
                style="left:${r.pin.x}%;top:${r.pin.y}%"
                data-pick-map-realm="${idx}"
              >
                ${r.name}
              </button>`;
          }).join('')}
        </div>
        <div class="text-muted" style="font-size:11px;text-align:center;margin-top:6px">
          Tap any Region pin on Arnashia to inspect Areas, Levels &amp; Monsters
        </div>
      </div>

      <div>
        <div class="region-detail-header" style="background-image:url('${selRealm.regionMap}')">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
            <span class="hud-badge gold">LV. ${selRealm.levelRange[0]}–${selRealm.levelRange[1]}</span>
            <span class="meta-chip">${selRealm.zones.filter((z) => clearedSet.has(z.id)).length}/5 AREAS CLEARED</span>
          </div>
          <div class="game-headline" style="margin-top:6px">${selRealm.name}</div>
          <div style="font-size:12px;color:#dfd2be">${selRealm.storySummary}</div>
        </div>

        <div class="area-cards-stack">
          ${selRealm.zones
            .map((z, zIdx) => {
              const zCleared = clearedSet.has(z.id);
              const zUnlocked = prevRealmCleared && (zIdx === 0 || clearedSet.has(selRealm.zones[zIdx - 1].id));
              const isCurrent = state.activeRealmIdx === selIdx && state.activeZoneIdx === zIdx;
              const bossTpl = TEMPLATE_BY_ID[z.boss];
              const mobs = (z.encounterTable || []).slice(0, 4).map((id) => TEMPLATE_BY_ID[id]).filter(Boolean);
              return `
                <div class="area-wiki-card ${isCurrent ? 'current' : ''} ${!zUnlocked ? 'locked' : ''}">
                  <img src="${z.areaArt}" alt="${z.name}" class="area-thumb" />
                  <div>
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                      <strong style="font-family:var(--font-display);font-size:14px;color:var(--gold-bright)">${zIdx + 1}. ${z.name}</strong>
                      <span class="meta-chip">LV.${z.levelRange[0]}–${z.levelRange[1]}</span>
                      ${zCleared ? '<span class="cleared-seal">CLEARED</span>' : ''}
                    </div>
                    <div class="text-muted" style="font-size:11.5px;font-style:italic;margin-top:2px">"${z.wikiFlavor}"</div>
                    <div class="area-mob-strip" title="Area Encounter Monsters & Boss">
                      ${mobs.map((m) => `<div class="area-mob-chip" title="${m.name}"><img src="${m.img}" alt="${m.shortName}" /></div>`).join('')}
                      <div class="area-mob-chip boss" title="Area Boss: ${bossTpl.name}"><img src="${bossTpl.img}" alt="${bossTpl.shortName}" /></div>
                    </div>
                  </div>
                  <div>
                    <button class="gbtn ${zUnlocked ? (isCurrent ? 'gbtn-gold' : 'gbtn-crimson') : 'gbtn-iron'} gbtn-sm" data-travel-zone="${selIdx}:${zIdx}" ${!zUnlocked ? 'disabled' : ''}>
                      ${!zUnlocked ? 'LOCKED' : isCurrent ? 'HERE' : 'DEPLOY'}
                    </button>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    </div>
  `;
}

// === MENU SHEET (BRIGADE, RITUALS, PACTS) ===
function renderMenuSheet() {
  const sub = uiState.menuSubtab || 'brigade';
  const subBar = `
    <div class="game-seg-bar">
      <button class="gbtn ${sub === 'brigade' ? 'gbtn-gold' : 'gbtn-iron'}" data-menu-sub="brigade">${icon('shield')} Brigade &amp; Formations</button>
      <button class="gbtn ${sub === 'rituals' ? 'gbtn-gold' : 'gbtn-iron'}" data-menu-sub="rituals">${icon('sparkles')} Rituals &amp; Evolution</button>
      <button class="gbtn ${sub === 'pacts' ? 'gbtn-gold' : 'gbtn-iron'}" data-menu-sub="pacts">${icon('crown')} Pact Shrine (${state.pactMarks})</button>
    </div>
  `;
  if (sub === 'brigade') return subBar + renderBrigadeTab();
  if (sub === 'rituals') return subBar + renderRitualsView(state, uiState);
  return subBar + renderPactsTab();
}

function renderBrigadeTab() {
  const form = FORMATIONS_BY_ID[state.formationId] || FORMATIONS_BY_ID.skein_5;
  const activeInsts = getBrigadeInstances(state);
  const totalPower = activeInsts.reduce((s, f) => s + (f ? computePower(f) : 0), 0);
  const wl = state.roster.find((f) => f.uid === state.warlordUid);

  const filteredVault = state.roster
    .filter((f) => uiState.vaultFilter === 'all' || getEffectiveRarity(TEMPLATE_BY_ID[f.templateId], f.stars) === uiState.vaultFilter)
    .sort((a, b) => computePower(b) - computePower(a));

  return `
    <div class="tactical-mat">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:8px">
        <div>
          <span class="game-kicker">TACTICAL FORMATION MAT</span>
          <div class="game-headline">${form.name}</div>
        </div>
        <span class="hud-badge gold">POWER ${totalPower.toLocaleString()}</span>
      </div>

      <div class="tactical-slots-5">
        ${activeInsts
          .map((inst, idx) => {
            const row = form.rows[idx];
            const rowInfo = ROW_INFO[row];
            const tpl = inst ? TEMPLATE_BY_ID[inst.templateId] : null;
            return `
              <div class="tac-slot depth-${row} ${uiState.selectedBrigadeSlot === idx ? 'selected' : ''}" data-brigade-slot="${idx}">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:2px">
                  <span class="pos-pill ${rowInfo.cls}">${rowInfo.code}</span>
                  ${inst ? `<button class="gbtn gbtn-iron gbtn-sm" style="padding:2px 6px;font-size:9px" data-inspect-uid="${inst.uid}">INFO</button>` : ''}
                </div>
                ${
                  inst
                    ? `<div class="fam-card-art" style="height:86px"><img src="${tpl.img}" alt="${tpl.name}" style="max-height:82px" /></div>
                       <div style="font-weight:800;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${tpl.shortName}</div>
                       <div class="text-muted" style="font-size:10px">LV.${inst.level} · SK.${inst.skillLevel}</div>`
                    : `<div class="fam-card-art"><span class="text-muted">EMPTY</span></div>`
                }
              </div>`;
          })
          .join('')}
      </div>

      <div class="formation-grid">
        ${FORMATIONS.map((f) => {
          const unlocked = state.unlockedFormations.includes(f.id);
          return `
            <button class="formation-card ${f.id === state.formationId ? 'active' : ''} ${!unlocked ? 'locked' : ''}" data-pick-formation="${f.id}" ${!unlocked ? 'disabled' : ''}>
              <div style="display:flex;justify-content:space-between;font-family:var(--font-display);font-size:11px;font-weight:800">
                <span>${f.name}</span>
                <span class="text-muted" style="font-size:9.5px">${unlocked ? '' : `R${f.unlockRealm + 1}`}</span>
              </div>
              ${renderFormationDiagram(f)}
            </button>`;
        }).join('')}
      </div>
    </div>

    ${
      wl
        ? `<div class="game-section-label">WARLORD SKILL MEDALLIONS (TAP TO SWAP)</div>
           <div class="skill-altar-grid" style="margin-bottom:14px">
             ${['opening', 'active', 'reactive']
               .map((cat, idx) => {
                 const sk = SKILLS[(wl.customSkills || [])[idx]] || WARLORD_SKILLS_BY_CATEGORY[cat][0];
                 return `
                   <button class="skill-medallion-btn" data-open-skill-picker="${idx}">
                     <span class="game-kicker">${cat} SLOT</span>
                     <strong style="font-family:var(--font-display);color:var(--gold-bright);font-size:13px">${sk.name}</strong>
                     <span class="text-muted" style="font-size:11px">${sk.desc}</span>
                   </button>`;
               })
               .join('')}
           </div>`
        : ''
    }

    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px">
      <div class="game-section-label" style="margin:0;border:none">
        ${uiState.selectedBrigadeSlot !== null ? `TAP A FAMILIAR TO ASSIGN SLOT ${uiState.selectedBrigadeSlot + 1}` : `FAMILIAR VAULT (${state.roster.length})`}
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:4px">
        ${['all', 'warlord', 'mythic', 'legendary', 'epic', 'rare', 'uncommon', 'common']
          .map((r) => `<button class="btn-chip ${uiState.vaultFilter === r ? 'active' : ''}" data-vault-filter="${r}">${r === 'all' ? 'ALL' : RARITY_META[r].short}</button>`)
          .join('')}
      </div>
    </div>

    <div class="vault-grid">
      ${filteredVault
        .map((f) =>
          renderFamiliarTile(f, {
            inBrigade: state.brigade.includes(f.uid),
            extraTag: `<button class="gbtn gbtn-iron gbtn-sm" style="padding:2px 6px;font-size:9px" data-inspect-uid="${f.uid}">INFO</button>`,
          })
        )
        .join('')}
    </div>
  `;
}

function renderPactsTab() {
  return `
    <div style="display:grid;gap:14px">
      <div class="pact-cards">
        <div class="pact-card">
          <div>
            <span class="rarity-badge" style="background:#2b3038;color:#dbe4f0">SILVER PACT</span>
            <h3 style="margin:8px 0 4px;font-family:var(--font-display);font-size:16px">Pact of Iron</h3>
            <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:6px">
              <span class="meta-chip">C 54%</span><span class="meta-chip">UC 31%</span><span class="meta-chip">R 13%</span><span class="meta-chip">EP 2%</span>
            </div>
          </div>
          <div style="display:flex;gap:8px">
            <button class="gbtn gbtn-iron" style="flex:1" data-draw-pact="silver:1">1× (700G)</button>
            <button class="gbtn gbtn-gold" style="flex:1" data-draw-pact="silver:5">5× (3.5K)</button>
          </div>
        </div>

        <div class="pact-card">
          <div>
            <span class="rarity-badge" style="background:#423010;color:var(--gold-bright)">GOLD PACT</span>
            <h3 style="margin:8px 0 4px;font-family:var(--font-display);font-size:16px;color:var(--gold-bright)">Pact of Dawn</h3>
            <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:6px">
              <span class="meta-chip">UC 26%</span><span class="meta-chip">R 44%</span><span class="meta-chip">EP 24%</span><span class="meta-chip reward">L 6%</span>
            </div>
          </div>
          <div style="display:flex;gap:8px">
            <button class="gbtn gbtn-iron" style="flex:1" data-draw-pact="gold:1">1× (1 MK)</button>
            <button class="gbtn gbtn-gold" style="flex:1" data-draw-pact="gold:5">5× (5 MK)</button>
          </div>
        </div>

        <div class="pact-card pact-blood">
          <div>
            <span class="rarity-badge" style="background:#63141a;color:#ffb4b8">BLOOD PACT</span>
            <h3 style="margin:8px 0 4px;font-family:var(--font-display);font-size:16px;color:var(--crimson-bright)">Crimson Covenant</h3>
            <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:6px">
              <span class="meta-chip">EP 58%</span><span class="meta-chip reward">L 32%</span><span class="meta-chip" style="border-color:#eb434a;color:#ff9499">MYTHIC 10%</span>
            </div>
          </div>
          <div style="display:flex;gap:8px">
            <button class="gbtn gbtn-crimson" style="flex:1" data-draw-pact="blood:1">1× (15 BC)</button>
            <button class="gbtn gbtn-gold" style="flex:1" data-draw-pact="blood:3">3× (45 BC)</button>
          </div>
        </div>
      </div>

      ${
        uiState.pactReveal
          ? `<div class="panel panel-ornate">
               <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
                 <span class="game-headline">SUMMONED (${uiState.pactReveal.length})</span>
                 <button class="gbtn gbtn-iron gbtn-sm" id="btn-clear-reveal">DISMISS</button>
               </div>
               <div class="vault-grid">${uiState.pactReveal.map((inst) => renderFamiliarTile(inst)).join('')}</div>
             </div>`
          : ''
      }
    </div>
  `;
}

function renderRaidsSheet() {
  return `
    <div class="raid-grid">
      ${RAID_BOSSES.map((rb) => {
        const prog = state.raids[rb.id] || { currentHp: rb.maxHp, clears: 0 };
        const pct = Math.max(0, Math.round((prog.currentHp / rb.maxHp) * 100));
        const tpl = TEMPLATE_BY_ID[rb.templateId];
        return `
          <div class="raid-card">
            <div class="raid-banner" style="background-image:url('${rb.bg}')">
              <img src="${tpl.img}" alt="${rb.name}" />
            </div>
            <div class="raid-body">
              <div>
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <strong style="font-family:var(--font-display);font-size:15px;color:var(--gold-bright)">${rb.name}</strong>
                  <span class="meta-chip reward">SLAIN ${prog.clears}</span>
                </div>
                <div class="text-muted" style="font-size:11px;margin:2px 0 8px">${rb.title}</div>
                <div class="hp-bar-track" style="height:18px;margin-bottom:8px">
                  <div class="hp-bar-fill hp-enemy" style="width:${pct}%"></div>
                  <span class="hp-bar-text">${prog.currentHp.toLocaleString()} / ${rb.maxHp.toLocaleString()}</span>
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:5px">
                  <span class="meta-chip reward"><img src="./art/ui/icon_gold.webp" class="mini-wiki-ico" alt="" /> ${rb.rewards.gold.toLocaleString()}</span>
                  <span class="meta-chip reward">${icon('blood', 'svg-ico-sm')} ${rb.rewards.bloodCoins}</span>
                  <span class="meta-chip" style="border-color:#eb434a;color:#ff9c9f">MYTHIC ${tpl.shortName}</span>
                </div>
              </div>
              <div style="display:flex;gap:8px">
                <button class="gbtn gbtn-iron" style="flex:1" data-raid-atk="${rb.id}:normal">STRIKE (2E)</button>
                <button class="gbtn gbtn-crimson" style="flex:1" data-raid-atk="${rb.id}:allout">ALL-OUT 1.5× (5E)</button>
              </div>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderHomeSheet() {
  const wl = state.roster.find((f) => f.uid === state.warlordUid);
  const wlTpl = TEMPLATE_BY_ID[wl.templateId];
  const curRank = PVP_RANKS[Math.min(state.pvpRankIdx, PVP_RANKS.length - 1)];
  return `
    <div style="display:grid;gap:14px">
      <div class="panel panel-ornate" style="display:flex;flex-wrap:wrap;align-items:center;gap:16px">
        <img src="${wlTpl.img}" style="height:140px" alt="${wlTpl.name}" />
        <div style="flex:1;min-width:200px">
          <div class="game-kicker">${curRank.title}</div>
          <div class="game-headline">${wlTpl.name} · LV.${wl.level}</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px">
            <span class="meta-chip">WINS: ${state.battlesWon}</span>
            <span class="meta-chip">AREAS: ${state.clearedZones.length}/30</span>
            <span class="meta-chip reward">HORNS: ${state.horns}</span>
            <span class="meta-chip reward">GOLD HORNS: ${state.goldenHorns}</span>
            <span class="meta-chip">SHADES: ${state.shades}</span>
            <span class="meta-chip">SANGUINE: ${state.sanguineShades}</span>
          </div>
        </div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px">
        <button class="gbtn gbtn-gold" id="btn-home-rest">${icon('heal')} CAMP REST (FULL HEAL &amp; ENERGY)</button>
        <button class="gbtn gbtn-iron" id="btn-global-mute">${sfx.muted ? icon('soundOff') : icon('soundOn')} SFX: ${sfx.muted ? 'OFF' : 'ON'}</button>
        <button class="gbtn gbtn-crimson" id="btn-reset-save">NEW WARLORD</button>
      </div>
    </div>
  `;
}

// === VISUAL PORTRAIT PICKER & SKILL PICKER MODALS (ZERO <select>!) ===
function renderUnitPickerModal() {
  const pk = uiState.unitPicker;
  if (!pk) return '';
  const isRosterMode = pk.mode === 'bb_master' || pk.mode === 'emp';
  const filter = pk.filter || 'all';

  let itemsHtml = '';
  if (isRosterMode) {
    itemsHtml = state.roster
      .map((inst) => {
        const tpl = TEMPLATE_BY_ID[inst.templateId];
        return `
          <button class="picker-card" data-pick-unit-val="${inst.uid}">
            <img src="${tpl.img}" alt="${tpl.shortName}" />
            <strong style="font-size:11px">${tpl.shortName}</strong>
            <span class="text-muted" style="font-size:9.5px">LV.${inst.level} · SK.${inst.skillLevel}</span>
          </button>`;
      })
      .join('');
  } else {
    const list = ALL_TEMPLATES.filter((t) => filter === 'all' || t.rarity === filter);
    itemsHtml = list
      .map(
        (tpl) => `
        <button class="picker-card" data-pick-unit-val="${tpl.id}" style="border-color:${RARITY_META[tpl.rarity]?.color || '#666'}">
          <img src="${tpl.img}" alt="${tpl.shortName}" />
          <strong style="font-size:11px">${tpl.shortName}</strong>
          <span style="font-size:9px;color:${RARITY_META[tpl.rarity]?.color}">${RARITY_META[tpl.rarity]?.short}</span>
        </button>`
      )
      .join('');
  }

  return `
    <div class="modal-backdrop" id="picker-modal">
      <div class="modal-box">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
          <span class="game-headline">${isRosterMode ? 'SELECT UNIT' : 'DRAFT FAMILIAR'}</span>
          <button class="gbtn gbtn-iron gbtn-sm" id="btn-close-picker">${icon('close', 'svg-ico-sm')}</button>
        </div>
        ${
          !isRosterMode
            ? `<div style="display:flex;flex-wrap:wrap;gap:4px">
                 ${['all', 'warlord', 'mythic', 'legendary', 'epic', 'rare', 'uncommon', 'common']
                   .map((r) => `<button class="btn-chip ${filter === r ? 'active' : ''}" data-picker-filter="${r}">${r === 'all' ? 'ALL' : RARITY_META[r].short}</button>`)
                   .join('')}
               </div>`
            : ''
        }
        <div class="picker-grid">${itemsHtml}</div>
      </div>
    </div>
  `;
}

function renderSkillPickerModal() {
  if (uiState.skillPickerSlot === null) return '';
  const cats = ['opening', 'active', 'reactive'];
  const cat = cats[uiState.skillPickerSlot];
  const wl = state.roster.find((f) => f.uid === state.warlordUid);
  const curId = (wl?.customSkills || [])[uiState.skillPickerSlot];
  const list = WARLORD_SKILLS_BY_CATEGORY[cat];

  return `
    <div class="modal-backdrop" id="skill-picker-modal">
      <div class="modal-box">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
          <span class="game-headline">EQUIP ${cat.toUpperCase()} SKILL</span>
          <button class="gbtn gbtn-iron gbtn-sm" id="btn-close-skill-picker">${icon('close', 'svg-ico-sm')}</button>
        </div>
        <div style="display:grid;gap:8px">
          ${list
            .map(
              (sk) => `
              <button class="skill-medallion-btn" style="border-color:${sk.id === curId ? 'var(--gold-bright)' : '#554449'}" data-pick-wl-skill="${sk.id}">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <strong style="font-family:var(--font-display);color:var(--gold-bright)">${sk.name}</strong>
                  <span class="meta-chip">${sk.baseProb}% BASE</span>
                </div>
                <span class="text-muted" style="font-size:11.5px">${sk.desc}</span>
              </button>`
            )
            .join('')}
        </div>
      </div>
    </div>
  `;
}

function renderStoryOverlay() {
  const sq = uiState.storyQueue;
  if (!sq) return '';
  const line = sq.lines[sq.idx];
  if (!line) return '';

  const wl = state.roster.find((f) => f.uid === state.warlordUid);
  const wlTpl = TEMPLATE_BY_ID[wl.templateId];
  let speakerName = 'Chronicle';
  let portrait = wlTpl.img;

  if (line.speaker === 'warlord') {
    speakerName = wlTpl.name;
    portrait = wlTpl.img;
  } else if (line.speaker === 'boss' && sq.bossId && TEMPLATE_BY_ID[sq.bossId]) {
    speakerName = TEMPLATE_BY_ID[sq.bossId].name;
    portrait = TEMPLATE_BY_ID[sq.bossId].img;
  } else if (NPCS[line.speaker]) {
    speakerName = `${NPCS[line.speaker].name} · ${NPCS[line.speaker].title}`;
    portrait = NPCS[line.speaker].portrait;
  }

  return `
    <div class="story-overlay-bar">
      <img src="${portrait}" class="story-portrait" alt="${speakerName}" />
      <div>
        <div class="story-speaker">${speakerName}</div>
        <div class="story-text">${line.text}</div>
      </div>
      <div style="display:flex;justify-content:flex-end;gap:8px">
        <button class="gbtn gbtn-iron gbtn-sm" id="btn-story-skip">SKIP</button>
        <button class="gbtn gbtn-gold gbtn-sm" id="btn-story-next">${sq.idx + 1 >= sq.lines.length ? 'BEGIN' : 'NEXT'}</button>
      </div>
    </div>
  `;
}

function renderCaptureModal() {
  const offer = uiState.captureOffer;
  if (!offer) return '';
  const tpl = TEMPLATE_BY_ID[offer.templateId];
  const basePct = Math.round((RARITY_META[tpl.rarity]?.captureBase ?? 0.35) * 100);
  return `
    <div class="modal-backdrop">
      <div class="modal-box" style="text-align:center;max-width:460px">
        <span class="rarity-badge" style="background:#561318;color:var(--gold-bright)">BLOOD CAPTURE</span>
        <h2 style="margin:6px 0 4px;font-family:var(--font-display);color:var(--gold-bright)">Bind ${tpl.name}?</h2>
        <div style="margin:10px auto;height:165px;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle,#3d1d21,#120d0f 70%);border-radius:10px;border:2px solid var(--border-brass)">
          <img src="${tpl.img}" alt="${tpl.name}" style="max-height:155px" />
        </div>
        <div style="margin-bottom:14px">${renderRarityBadge(tpl.rarity)} · <span class="text-muted">${tpl.race} · ${tpl.role}</span></div>
        <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:8px">
          <button class="gbtn gbtn-gold" id="btn-cap-horn" ${state.horns < 1 ? 'disabled' : ''}>HORN (${basePct}% · ${state.horns})</button>
          <button class="gbtn gbtn-crimson" id="btn-cap-gold" ${state.goldenHorns < 1 ? 'disabled' : ''}>GOLD HORN (100% · ${state.goldenHorns})</button>
          <button class="gbtn gbtn-iron" id="btn-cap-skip">RELEASE</button>
        </div>
      </div>
    </div>
  `;
}

// === MAIN RENDER ===
function render() {
  if (!state) {
    renderAwakening();
    return;
  }

  const realm = REALMS[state.activeRealmIdx] || REALMS[0];
  const zone = realm.zones[state.activeZoneIdx] || realm.zones[0];
  const mapData = ensureZoneMap();
  const curNode = mapData.nodes.find((n) => n.id === state.zoneNodeId) || mapData.nodes[0];
  const nextIsBoss = curNode.next.length === 1 && mapData.nodes.find((n) => n.id === curNode.next[0])?.type === 'boss';

  const wl = state.roster.find((f) => f.uid === state.warlordUid);
  const wlTpl = TEMPLATE_BY_ID[wl.templateId];
  const activeInsts = getBrigadeInstances(state);
  const xpNeed = xpNeededForLevel(wl.level);
  const xpPct = Math.min(100, Math.round((wl.xp / xpNeed) * 100));
  const enPct = Math.min(100, Math.round((state.energy / state.maxEnergy) * 100));

  const sheetTitles = {
    menu: 'Command Hall',
    map: 'World of Arnashia',
    battle: 'Coliseum & Battle Simulator',
    event: 'Raid Boss Hunting Grounds',
    home: 'Warlord Camp',
  };

  let sheetHtml = '';
  if (uiState.sheet) {
    let body = '';
    if (uiState.sheet === 'menu') body = renderMenuSheet();
    else if (uiState.sheet === 'map') body = renderWorldMapSheet();
    else if (uiState.sheet === 'battle') body = renderPvpView(state, uiState);
    else if (uiState.sheet === 'event') body = renderRaidsSheet();
    else if (uiState.sheet === 'home') body = renderHomeSheet();

    sheetHtml = `
      <div class="sheet-backdrop" id="sheet-backdrop">
        <div class="sheet-window">
          <div class="sheet-header">
            <h2 class="sheet-title">${sheetTitles[uiState.sheet]}</h2>
            <button class="gbtn gbtn-gold gbtn-sm" id="btn-close-sheet">${icon('close', 'svg-ico-sm')} MAP</button>
          </div>
          <div class="sheet-body" id="sheet-body">${body}</div>
        </div>
      </div>
    `;
  }

  const inspectInst = uiState.inspectUid ? state.roster.find((f) => f.uid === uiState.inspectUid) : null;

  if (isoController) {
    isoController.destroy();
    isoController = null;
  }

  rootEl.innerHTML = `
    <div class="cabinet-backdrop">
      <div class="game-cabinet">
        <header class="bb-hud-top">
          <button class="hud-circle-btn" id="btn-open-home" title="Warlord Camp">${icon('home')}</button>

          <div class="hud-gauges-wrap">
            <div class="hud-row">
              <div class="hud-meter" title="Energy">
                <span class="hud-ico-gold">${icon('bolt', 'svg-ico-sm')}</span>
                <div class="hud-meter-bar">
                  <div class="hud-meter-fill fill-energy" style="width:${enPct}%"></div>
                  <span class="hud-meter-txt">${state.energy}/${state.maxEnergy}</span>
                </div>
              </div>
              <div class="hud-morale" title="Morale">
                ${Array.from({ length: Math.max(1, state.morale ?? 3) }, () => `<span class="hud-ico-flame">${icon('flame', 'svg-ico-sm')}</span>`).join('')}
              </div>
              <div class="hud-meter" title="Warlord XP">
                <span class="hud-ico-xp">${icon('xp', 'svg-ico-sm')}</span>
                <div class="hud-meter-bar">
                  <div class="hud-meter-fill fill-xp" style="width:${xpPct}%"></div>
                  <span class="hud-meter-txt">${wl.xp} XP</span>
                </div>
              </div>
            </div>
            <div class="hud-row">
              <span class="hud-stat-chip"><img src="./art/ui/icon_gold.webp" class="mini-wiki-ico" alt="" /> ${state.gold.toLocaleString()}</span>
              <div style="display:flex;gap:5px">
                <span class="hud-stat-chip" title="Chests Opened"><img src="./art/ui/chest.webp" class="mini-wiki-ico" alt="" /> ${(state.woodChests || 0) + (state.goldChests || 0)}</span>
                <span class="hud-stat-chip" style="border-color:#8a232a" title="Blood Coins"><span class="hud-ico-blood">${icon('blood', 'svg-ico-sm')}</span> ${state.bloodCoins}</span>
              </div>
            </div>
          </div>

          <button class="hud-circle-btn" id="btn-quick-camp" title="Camp Heal &amp; Refill Energy">${icon('heal')}</button>

          <div class="hud-level-shield">
            <span>LEVEL</span>
            <strong>${wl.level}</strong>
          </div>
        </header>

        <main class="world-viewport">
          <canvas class="iso-canvas" id="iso-canvas"></canvas>

          <div class="zone-float-pill">
            <div class="z-realm">${realm.name} · LV.${zone.levelRange[0]}–${zone.levelRange[1]}</div>
            <div class="z-name">${zone.name}</div>
          </div>

          <div class="zone-quick-actions">
            <button class="gbtn gbtn-iron gbtn-sm" id="btn-sfx-pill" title="Toggle Sound">${sfx.muted ? icon('soundOff', 'svg-ico-sm') : icon('soundOn', 'svg-ico-sm')}</button>
          </div>

          ${uiState.storyQueue ? renderStoryOverlay() : `<div class="map-hint-toast">${uiState.mapHint}</div>`}
        </main>

        <section class="party-stone-ledge" aria-label="Active Brigade">
          <div class="party-ledge-grid">
            ${activeInsts
              .map((inst) => {
                if (!inst) return `<div></div>`;
                const tpl = TEMPLATE_BY_ID[inst.templateId];
                const stats = computeFamiliarStats(inst);
                const curHp = inst.currentHp ?? stats.hp;
                const pct = Math.max(0, Math.min(100, Math.round((curHp / stats.hp) * 100)));
                return `
                  <div class="ledge-unit" data-inspect-uid="${inst.uid}" title="${getDisplayName(inst)}">
                    <img class="ledge-unit-img" src="${tpl.img}" alt="${tpl.name}" />
                    ${tpl.isWarlord ? '<div class="warlord-stamp">warlord</div>' : ''}
                    <div class="classic-hp-track">
                      <div class="classic-hp-fill" style="width:${pct}%"></div>
                    </div>
                  </div>`;
              })
              .join('')}
          </div>
        </section>

        <nav class="bb-bottom-bar" aria-label="Primary Controls">
          <button class="bb-nav-btn ${uiState.sheet === 'menu' ? 'active' : ''}" data-open-sheet="menu">
            ${icon('menu')}<span>Menu</span>
          </button>
          <button class="bb-nav-btn ${uiState.sheet === 'map' ? 'active' : ''}" data-open-sheet="map">
            ${icon('map')}<span>Map</span>
          </button>
          <div class="go-btn-slot">
            <button class="bb-go-btn ${nextIsBoss ? 'boss-ready' : ''}" id="btn-go-step">
              ${nextIsBoss ? 'BOSS!' : 'Go'}
            </button>
          </div>
          <button class="bb-nav-btn ${uiState.sheet === 'battle' ? 'active' : ''}" data-open-sheet="battle">
            ${icon('swords')}<span>Battle</span>
          </button>
          <button class="bb-nav-btn ${uiState.sheet === 'event' ? 'active' : ''}" data-open-sheet="event">
            ${icon('dragon')}<span>Event</span>
          </button>
        </nav>
      </div>
    </div>

    ${sheetHtml}
    ${inspectInst ? renderFamiliarInspectorModal(inspectInst) : ''}
    ${renderUnitPickerModal()}
    ${renderSkillPickerModal()}
    ${renderCaptureModal()}
  `;

  const canvasEl = rootEl.querySelector('#iso-canvas');
  if (canvasEl) {
    isoController = new IsometricZoneCanvas(canvasEl, {
      mapData,
      currentNodeId: state.zoneNodeId,
      clearedNodeIds: state.clearedNodeIds,
      warlordImgSrc: wlTpl.img,
      onSelectNextNode: (targetId) => stepToZoneNode(targetId),
    });
  }

  bindEvents();
}

// === ISOMETRIC MOVEMENT & ENCOUNTERS ===
function stepToZoneNode(targetNodeId) {
  if (uiState.storyQueue || !isoController || isoController.isAnimatingMove) return;
  const mapData = ensureZoneMap();
  const curNode = mapData.nodes.find((n) => n.id === state.zoneNodeId) || mapData.nodes[0];
  if (!curNode.next.includes(targetNodeId)) return;

  const targetNode = mapData.nodes.find((n) => n.id === targetNodeId);
  const cost = targetNode.type === 'boss' ? 2 : 1;
  if (state.energy < cost) return showToast(`Need ${cost} Energy! Tap the Heal button at top-right.`);

  state.energy -= cost;
  healReserveStep(state);
  sfx.step();

  isoController.animateStepTo(targetNodeId, (landedNode) => {
    state.zoneNodeId = landedNode.id;
    const realm = REALMS[state.activeRealmIdx];
    const zone = realm.zones[state.activeZoneIdx];

    if (landedNode.type === 'chest') {
      if (!state.clearedNodeIds.includes(landedNode.id)) state.clearedNodeIds.push(landedNode.id);
      isoController.markCleared(landedNode.id);
      const isGold = landedNode.chestTier === 'gold';
      const goldFound = Math.round(zone.gold * (isGold ? 0.85 : 0.45));
      state.gold += goldFound;
      if (isGold) {
        state.goldChests = (state.goldChests || 0) + 1;
        state.pactMarks += 1;
        state.horns += 1;
        uiState.mapHint = `Gold Chest! +${goldFound.toLocaleString()} G · +1 Pact Mark · +1 Horn`;
        isoController.spawnBurst(landedNode.nx, landedNode.ny, '#ffe066', 28);
        isoController.spawnFloat(landedNode.nx, landedNode.ny, `+${goldFound} G & MARK!`, '#ffe066');
      } else {
        state.woodChests = (state.woodChests || 0) + 1;
        const statK = ['hp', 'atk', 'def', 'wis', 'agi'][Math.floor(Math.random() * 5)];
        state.crystals[statK] += 2;
        state.shades += 1;
        uiState.mapHint = `Chest! +${goldFound.toLocaleString()} G · +2 ${statK.toUpperCase()} Crystals · +1 Shade`;
        isoController.spawnBurst(landedNode.nx, landedNode.ny, '#f2cf7e', 20);
        isoController.spawnFloat(landedNode.nx, landedNode.ny, `+${goldFound} G`, '#f2cf7e');
      }
      sfx.buff();
      saveGame(state);
      setTimeout(() => render(), 600);
    } else if (landedNode.type === 'shrine') {
      if (!state.clearedNodeIds.includes(landedNode.id)) state.clearedNodeIds.push(landedNode.id);
      isoController.markCleared(landedNode.id);
      healAllFamiliars(state);
      const xpGain = Math.round(zone.xp * 0.45);
      grantPartyXp(state, xpGain);
      sfx.heal();
      uiState.mapHint = `Blood Shrine restored Full HP & +${xpGain} XP!`;
      isoController.spawnBurst(landedNode.nx, landedNode.ny, '#6ee7b7', 26);
      isoController.spawnFloat(landedNode.nx, landedNode.ny, 'FULL HEAL!', '#6ee7b7');
      saveGame(state);
      setTimeout(() => render(), 600);
    } else if (landedNode.type === 'boss') {
      saveGame(state);
      triggerStory(`boss_${zone.id}`, zone.storyBoss, zone.boss, () => {
        startDungeonBattle(true, landedNode.monsterId, landedNode.id);
      });
    } else if (landedNode.type === 'enemy') {
      saveGame(state);
      startDungeonBattle(false, landedNode.monsterId, landedNode.id);
    } else {
      saveGame(state);
      render();
    }
  });
}

function handleGoPress() {
  if (uiState.storyQueue || !isoController || isoController.isAnimatingMove) return;
  const mapData = ensureZoneMap();
  const curNode = mapData.nodes.find((n) => n.id === state.zoneNodeId) || mapData.nodes[0];
  if (!curNode.next || curNode.next.length === 0) {
    advanceToNextZone();
    return;
  }
  stepToZoneNode(curNode.next[0]);
}

function advanceToNextZone() {
  const realm = REALMS[state.activeRealmIdx];
  if (state.activeZoneIdx < realm.zones.length - 1) state.activeZoneIdx += 1;
  else if (state.activeRealmIdx < REALMS.length - 1) {
    state.activeRealmIdx += 1;
    state.activeZoneIdx = 0;
  }
  state.zoneNodeId = 0;
  state.clearedNodeIds = [0];
  currentMapData = null;
  saveGame(state);
  const nextZ = REALMS[state.activeRealmIdx].zones[state.activeZoneIdx];
  uiState.mapHint = `Arrived at ${nextZ.name}! Tap an arrow or press Go.`;
  triggerStory(`intro_${nextZ.id}`, nextZ.storyIntro, nextZ.boss, () => render());
}

function startDungeonBattle(isBoss, monsterId, nodeId) {
  const realm = REALMS[state.activeRealmIdx];
  const zone = realm.zones[state.activeZoneIdx];
  const encounter = buildDungeonEncounter(state.activeRealmIdx, state.activeZoneIdx, isBoss, monsterId);
  const playerUnits = getBrigadeInstances(state).map((f) => (f ? toBattleUnit(f) : null));

  launchBattle(
    {
      playerUnits,
      playerFormationId: state.formationId,
      enemyUnits: isBoss ? [null, null, encounter.units[2], null, null] : encounter.units,
      enemyFormationId: encounter.formationId,
      bg: encounter.bg,
      title: encounter.title,
      isRaid: isBoss,
      titleBonus: getTitleBonus(state),
    },
    (res) => {
      for (const fp of res.finalPlayers) {
        if (!fp || !fp.uid) continue;
        const inst = state.roster.find((f) => f.uid === fp.uid);
        if (inst) inst.currentHp = Math.max(1, fp.hp);
      }

      if (res.winner === 'player') {
        state.battlesWon += 1;
        if (!state.clearedNodeIds.includes(nodeId)) state.clearedNodeIds.push(nodeId);
        const goldGain = isBoss ? zone.gold : Math.round(zone.gold * 0.45);
        const xpGain = isBoss ? zone.xp : Math.round(zone.xp * 0.45);
        state.gold += goldGain;
        grantPartyXp(state, xpGain);

        if (isBoss) {
          const firstClear = !state.clearedZones.includes(zone.id);
          if (firstClear) {
            state.clearedZones.push(zone.id);
            state.pactMarks += 1;
            state.bloodCoins += 10;
            if (zone.rewardFamiliar) {
              const drop = createFamiliarInstance(zone.rewardFamiliar, { level: 1, stars: 1 });
              state.roster.push(drop);
              showToast(`Area Cleared! Bound ${getDisplayName(drop)} + 10 Blood Coins!`);
            } else {
              showToast(`Area Cleared! +${goldGain.toLocaleString()} G · +10 Blood Coins!`);
            }
            if (realm.zones.every((z) => state.clearedZones.includes(z.id))) {
              const unlocked = unlockFormationsForRealm(state, state.activeRealmIdx);
              if (unlocked.length > 0) showToast(`Realm Conquered! Unlocked: ${unlocked.join(', ')}`);
            }
          }
          advanceToNextZone();
        } else {
          uiState.mapHint = `Victory! +${goldGain.toLocaleString()} G · +${xpGain} XP.`;
          if (Math.random() < 0.7) uiState.captureOffer = { templateId: encounter.capturableTemplateId };
        }
      } else {
        state.zoneNodeId = Math.max(0, state.zoneNodeId - 1);
        healAllFamiliars(state);
        uiState.mapHint = 'Retreated & healed! Open Menu to upgrade Brigade or Evolve.';
      }
      saveGame(state);
    }
  );
}

// === EVENT HANDLERS ===
function bindEvents() {
  rootEl.querySelector('#btn-go-step')?.addEventListener('click', handleGoPress);

  // Story dialogue progression
  rootEl.querySelector('#btn-story-next')?.addEventListener('click', () => {
    const sq = uiState.storyQueue;
    if (!sq) return;
    if (sq.idx + 1 < sq.lines.length) {
      sq.idx += 1;
      render();
    } else {
      const done = sq.onDone;
      uiState.storyQueue = null;
      render();
      if (done) done();
    }
  });
  rootEl.querySelector('#btn-story-skip')?.addEventListener('click', () => {
    const done = uiState.storyQueue?.onDone;
    uiState.storyQueue = null;
    render();
    if (done) done();
  });

  rootEl.querySelector('#btn-open-home')?.addEventListener('click', () => {
    uiState.sheet = uiState.sheet === 'home' ? null : 'home';
    render();
  });
  rootEl.querySelector('#btn-quick-camp')?.addEventListener('click', () => {
    healAllFamiliars(state);
    state.energy = state.maxEnergy;
    sfx.heal();
    saveGame(state);
    showToast('Camp Rest: Full Brigade HP & Energy restored!');
    render();
  });
  rootEl.querySelector('#btn-sfx-pill')?.addEventListener('click', () => {
    sfx.toggleMute();
    render();
  });

  rootEl.querySelectorAll('[data-open-sheet]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.openSheet;
      uiState.sheet = uiState.sheet === target ? null : target;
      if (uiState.sheet === 'map') uiState.mapSelectedRealm = state.activeRealmIdx;
      uiState.selectedBrigadeSlot = null;
      render();
      const sb = rootEl.querySelector('#sheet-body');
      if (sb) sb.scrollTop = 0;
    });
  });

  rootEl.querySelector('#btn-close-sheet')?.addEventListener('click', () => {
    uiState.sheet = null;
    uiState.selectedBrigadeSlot = null;
    render();
  });
  rootEl.querySelector('#sheet-backdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'sheet-backdrop') {
      uiState.sheet = null;
      render();
    }
  });

  // World Map Pin & Travel
  rootEl.querySelectorAll('[data-pick-map-realm]').forEach((btn) => {
    btn.addEventListener('click', () => {
      uiState.mapSelectedRealm = Number(btn.dataset.pickMapRealm);
      sfx.step();
      render();
    });
  });
  rootEl.querySelectorAll('[data-travel-zone]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [rIdx, zIdx] = btn.dataset.travelZone.split(':').map(Number);
      state.activeRealmIdx = rIdx;
      state.activeZoneIdx = zIdx;
      state.zoneNodeId = 0;
      state.clearedNodeIds = [0];
      currentMapData = null;
      uiState.sheet = null;
      const z = REALMS[rIdx].zones[zIdx];
      uiState.mapHint = `Deployed to ${z.name}! Tap an arrow or press Go.`;
      saveGame(state);
      sfx.step();
      triggerStory(`intro_${z.id}`, z.storyIntro, z.boss, () => render());
    });
  });

  // Menu Subtabs
  rootEl.querySelectorAll('[data-menu-sub]').forEach((btn) => {
    btn.addEventListener('click', () => {
      uiState.menuSubtab = btn.dataset.menuSub;
      uiState.selectedBrigadeSlot = null;
      render();
      const sb = rootEl.querySelector('#sheet-body');
      if (sb) sb.scrollTop = 0;
    });
  });

  // Home Controls
  rootEl.querySelector('#btn-home-rest')?.addEventListener('click', () => {
    healAllFamiliars(state);
    state.energy = state.maxEnergy;
    sfx.heal();
    saveGame(state);
    showToast('Rested at camp! HP & Energy restored.');
    render();
  });
  rootEl.querySelector('#btn-global-mute')?.addEventListener('click', () => {
    sfx.toggleMute();
    render();
  });
  rootEl.querySelector('#btn-reset-save')?.addEventListener('click', () => {
    if (confirm('Start a fresh campaign with another Warlord?')) {
      clearSave();
      state = null;
      uiState.sheet = null;
      render();
    }
  });

  // Inspector & Capture Modals
  rootEl.querySelectorAll('[data-inspect-uid]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      uiState.inspectUid = btn.dataset.inspectUid;
      render();
    });
  });
  rootEl.querySelector('#btn-close-inspector')?.addEventListener('click', () => {
    uiState.inspectUid = null;
    render();
  });
  rootEl.querySelector('#inspector-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'inspector-modal') {
      uiState.inspectUid = null;
      render();
    }
  });

  rootEl.querySelector('#btn-cap-horn')?.addEventListener('click', () => handleCapture(false));
  rootEl.querySelector('#btn-cap-gold')?.addEventListener('click', () => handleCapture(true));
  rootEl.querySelector('#btn-cap-skip')?.addEventListener('click', () => {
    uiState.captureOffer = null;
    render();
  });

  // Visual Unit Picker Modal
  rootEl.querySelector('#btn-close-picker')?.addEventListener('click', () => {
    uiState.unitPicker = null;
    render();
  });
  rootEl.querySelector('#picker-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'picker-modal') {
      uiState.unitPicker = null;
      render();
    }
  });
  rootEl.querySelectorAll('[data-picker-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (uiState.unitPicker) uiState.unitPicker.filter = btn.dataset.pickerFilter;
      render();
    });
  });
  rootEl.querySelectorAll('[data-pick-unit-val]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.pickUnitVal;
      const pk = uiState.unitPicker;
      if (!pk) return;
      if (pk.mode === 'sim') {
        const [side, idxStr] = pk.target.split(':');
        if (side === 'p1') uiState.sim.p1Slots[Number(idxStr)] = val;
        else uiState.sim.p2Slots[Number(idxStr)] = val;
        uiState.sim.lastMc = null;
      } else if (pk.mode === 'bb_master') {
        uiState.bbMasterUid = val;
        uiState.bbSacrificeUids = uiState.bbSacrificeUids.filter((id) => id !== val);
      } else if (pk.mode === 'emp') {
        uiState.empUid = val;
      }
      uiState.unitPicker = null;
      sfx.step();
      render();
    });
  });

  // Visual Skill Picker Modal
  rootEl.querySelectorAll('[data-open-skill-picker]').forEach((btn) => {
    btn.addEventListener('click', () => {
      uiState.skillPickerSlot = Number(btn.dataset.openSkillPicker);
      render();
    });
  });
  rootEl.querySelector('#btn-close-skill-picker')?.addEventListener('click', () => {
    uiState.skillPickerSlot = null;
    render();
  });
  rootEl.querySelector('#skill-picker-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'skill-picker-modal') {
      uiState.skillPickerSlot = null;
      render();
    }
  });
  rootEl.querySelectorAll('[data-pick-wl-skill]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const wl = state.roster.find((f) => f.uid === state.warlordUid);
      if (wl && uiState.skillPickerSlot !== null) {
        if (!wl.customSkills) wl.customSkills = [...TEMPLATE_BY_ID[wl.templateId].defaultSkills];
        wl.customSkills[uiState.skillPickerSlot] = btn.dataset.pickWlSkill;
        saveGame(state);
        sfx.buff();
        showToast(`Equipped ${SKILLS[btn.dataset.pickWlSkill].name}!`);
      }
      uiState.skillPickerSlot = null;
      render();
    });
  });

  // Brigade & Formations
  rootEl.querySelectorAll('[data-brigade-slot]').forEach((slotEl) => {
    slotEl.addEventListener('click', () => {
      const idx = Number(slotEl.dataset.brigadeSlot);
      if (uiState.selectedBrigadeSlot === null) uiState.selectedBrigadeSlot = idx;
      else if (uiState.selectedBrigadeSlot === idx) uiState.selectedBrigadeSlot = null;
      else {
        const a = uiState.selectedBrigadeSlot;
        [state.brigade[a], state.brigade[idx]] = [state.brigade[idx], state.brigade[a]];
        uiState.selectedBrigadeSlot = null;
        saveGame(state);
        showToast('Swapped Brigade positions!');
      }
      render();
    });
  });
  rootEl.querySelectorAll('[data-pick-formation]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.formationId = btn.dataset.pickFormation;
      saveGame(state);
      sfx.step();
      showToast(`Formation: ${FORMATIONS_BY_ID[state.formationId].name}`);
      render();
    });
  });
  rootEl.querySelectorAll('[data-vault-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      uiState.vaultFilter = btn.dataset.vaultFilter;
      render();
    });
  });
  rootEl.querySelectorAll('.fam-tile[data-fam-uid]').forEach((tile) => {
    tile.addEventListener('click', () => {
      const uid = tile.dataset.famUid;
      if (uiState.sheet === 'menu' && uiState.menuSubtab === 'brigade') {
        if (uiState.selectedBrigadeSlot !== null) {
          const existingIdx = state.brigade.indexOf(uid);
          if (existingIdx !== -1) {
            [state.brigade[existingIdx], state.brigade[uiState.selectedBrigadeSlot]] = [
              state.brigade[uiState.selectedBrigadeSlot],
              state.brigade[existingIdx],
            ];
          } else {
            state.brigade[uiState.selectedBrigadeSlot] = uid;
          }
          uiState.selectedBrigadeSlot = null;
          saveGame(state);
          showToast('Brigade updated!');
          render();
        } else {
          uiState.inspectUid = uid;
          render();
        }
      } else if (uiState.sheet === 'menu' && uiState.menuSubtab === 'rituals' && uiState.ritualMode === 'evolution') {
        if (!uiState.evoSpawnUid) {
          uiState.evoSpawnUid = uid;
          uiState.evoSeedUid = null;
        } else if (uid !== uiState.evoSpawnUid) {
          uiState.evoSeedUid = uid;
        }
        render();
      } else if (uiState.sheet === 'menu' && uiState.menuSubtab === 'rituals' && uiState.ritualMode === 'blood_brothers') {
        const idx = uiState.bbSacrificeUids.indexOf(uid);
        if (idx >= 0) uiState.bbSacrificeUids.splice(idx, 1);
        else uiState.bbSacrificeUids.push(uid);
        render();
      } else {
        uiState.inspectUid = uid;
        render();
      }
    });
  });

  // Rituals Events
  rootEl.querySelectorAll('[data-ritual-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      uiState.ritualMode = btn.dataset.ritualMode;
      render();
    });
  });
  rootEl.querySelector('#btn-clear-spawn')?.addEventListener('click', () => {
    uiState.evoSpawnUid = null;
    uiState.evoSeedUid = null;
    render();
  });
  rootEl.querySelector('#btn-clear-seed')?.addEventListener('click', () => {
    uiState.evoSeedUid = null;
    render();
  });
  rootEl.querySelector('#btn-do-evolve')?.addEventListener('click', () => {
    const res = performEvolution(state, uiState.evoSpawnUid, uiState.evoSeedUid);
    if (!res.ok) return showToast(res.error);
    sfx.ritual();
    showToast(`Evolved ${getDisplayName(res.result)} (${'★'.repeat(res.result.stars)})${res.preview.isMaxSeed ? ' — PE!' : ''}`);
    uiState.evoSpawnUid = null;
    uiState.evoSeedUid = null;
    render();
  });
  rootEl.querySelector('#btn-pick-bb-master')?.addEventListener('click', () => {
    uiState.unitPicker = { mode: 'bb_master' };
    render();
  });
  rootEl.querySelector('#btn-pick-emp-target')?.addEventListener('click', () => {
    uiState.unitPicker = { mode: 'emp' };
    render();
  });
  rootEl.querySelector('#btn-shade-plus')?.addEventListener('click', () => {
    if (uiState.bbShades < state.shades) uiState.bbShades += 1;
    render();
  });
  rootEl.querySelector('#btn-shade-minus')?.addEventListener('click', () => {
    if (uiState.bbShades > 0) uiState.bbShades -= 1;
    render();
  });
  rootEl.querySelector('#btn-sang-plus')?.addEventListener('click', () => {
    if (uiState.bbSanguineShades < state.sanguineShades) uiState.bbSanguineShades += 1;
    render();
  });
  rootEl.querySelector('#btn-sang-minus')?.addEventListener('click', () => {
    if (uiState.bbSanguineShades > 0) uiState.bbSanguineShades -= 1;
    render();
  });
  rootEl.querySelector('#btn-bb-clear')?.addEventListener('click', () => {
    uiState.bbSacrificeUids = [];
    uiState.bbShades = 0;
    uiState.bbSanguineShades = 0;
    render();
  });
  rootEl.querySelector('#btn-do-bb-ritual')?.addEventListener('click', () => {
    const masterUid = uiState.bbMasterUid || state.roster[0].uid;
    const res = performBloodBrothersRitual(state, masterUid, {
      sacrificeUids: uiState.bbSacrificeUids,
      shades: uiState.bbShades,
      sanguineShades: uiState.bbSanguineShades,
    });
    if (!res.ok) return showToast(res.error);
    sfx.ritual();
    showToast(`Ritual Complete! +${res.gainXp} XP (Sk Lv.${res.oldLv} → ${res.newLv})`);
    uiState.bbSacrificeUids = [];
    uiState.bbShades = 0;
    uiState.bbSanguineShades = 0;
    render();
  });
  rootEl.querySelectorAll('[data-emp-stat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const uid = uiState.empUid || state.roster[0].uid;
      const res = empowerFamiliar(state, uid, btn.dataset.empStat, Number(btn.dataset.empAmt));
      if (!res.ok) return showToast(res.error);
      sfx.buff();
      showToast(`Empowered +${res.applied * 10} ${btn.dataset.empStat.toUpperCase()}!`);
      render();
    });
  });
  rootEl.querySelectorAll('[data-train-uid]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = trainFamiliarToNextOrMax(state, btn.dataset.trainUid, btn.dataset.trainMax === '1');
      if (!res.ok) return showToast(res.error);
      sfx.buff();
      showToast(`Trained to Lv.${res.newLevel}!`);
      render();
    });
  });

  // Pacts
  rootEl.querySelectorAll('[data-draw-pact]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [tier, cnt] = btn.dataset.drawPact.split(':');
      const res = drawPact(state, tier, Number(cnt));
      if (!res.ok) return showToast(res.error);
      sfx.ritual();
      uiState.pactReveal = res.drawn;
      const best = res.drawn.reduce((a, b) =>
        RARITY_ORDER.indexOf(TEMPLATE_BY_ID[b.templateId].rarity) > RARITY_ORDER.indexOf(TEMPLATE_BY_ID[a.templateId].rarity) ? b : a
      );
      showToast(`Summoned ${res.drawn.length}! Highlight: ${getDisplayName(best)}`);
      render();
    });
  });
  rootEl.querySelector('#btn-clear-reveal')?.addEventListener('click', () => {
    uiState.pactReveal = null;
    render();
  });

  // Raids
  rootEl.querySelectorAll('[data-raid-atk]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [raidId, mode] = btn.dataset.raidAtk.split(':');
      startRaidBattle(raidId, mode === 'allout');
    });
  });

  // Coliseum & Deck-Style Simulator
  rootEl.querySelectorAll('[data-pvp-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      uiState.pvpMode = btn.dataset.pvpMode;
      render();
    });
  });
  rootEl.querySelectorAll('[data-pvp-challenge]').forEach((btn) => {
    btn.addEventListener('click', () => startRankedPvp(Number(btn.dataset.pvpChallenge)));
  });
  rootEl.querySelectorAll('[data-open-sim-picker]').forEach((btn) => {
    btn.addEventListener('click', () => {
      uiState.unitPicker = { mode: 'sim', target: btn.dataset.openSimPicker, filter: 'all' };
      render();
    });
  });
  rootEl.querySelectorAll('[data-cycle-sim-form]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const side = btn.dataset.cycleSimForm;
      const curId = side === 'p1' ? uiState.sim.p1Form : uiState.sim.p2Form;
      const idx = FORMATIONS.findIndex((f) => f.id === curId);
      const next = FORMATIONS[(idx + 1) % FORMATIONS.length].id;
      if (side === 'p1') uiState.sim.p1Form = next;
      else uiState.sim.p2Form = next;
      uiState.sim.lastMc = null;
      sfx.step();
      render();
    });
  });
  rootEl.querySelector('#btn-sim-watch')?.addEventListener('click', () => launchBattle(buildSandboxBattleConfig()));
  rootEl.querySelector('#btn-sim-mc')?.addEventListener('click', () => {
    uiState.sim.lastMc = runMonteCarloSim(buildSandboxBattleConfig(), 100);
    sfx.ritual();
    showToast(`100× Sim Complete: Your Side ${uiState.sim.lastMc.playerWinRate}% Win Rate!`);
    render();
  });
  rootEl.querySelector('#btn-sim-random')?.addEventListener('click', () => {
    const pick5 = () => {
      const wl = WARLORDS[Math.floor(Math.random() * WARLORDS.length)].id;
      const pool = FAMILIARS.filter((f) => ['epic', 'legendary', 'mythic'].includes(f.rarity));
      const fams = Array.from({ length: 4 }, () => pool[Math.floor(Math.random() * pool.length)].id);
      return [fams[0], fams[1], wl, fams[2], fams[3]];
    };
    uiState.sim.p1Slots = pick5();
    uiState.sim.p2Slots = pick5();
    uiState.sim.p1Form = FORMATIONS[Math.floor(Math.random() * FORMATIONS.length)].id;
    uiState.sim.p2Form = FORMATIONS[Math.floor(Math.random() * FORMATIONS.length)].id;
    uiState.sim.lastMc = null;
    sfx.step();
    render();
  });
}

function handleCapture(useGolden) {
  const offer = uiState.captureOffer;
  if (!offer) return;
  const tpl = TEMPLATE_BY_ID[offer.templateId];
  if (useGolden) {
    if (state.goldenHorns < 1) return;
    state.goldenHorns -= 1;
  } else {
    if (state.horns < 1) return;
    state.horns -= 1;
  }
  const chance = useGolden ? 1.0 : RARITY_META[tpl.rarity]?.captureBase ?? 0.35;
  if (Math.random() <= chance) {
    state.roster.push(createFamiliarInstance(tpl.id, { level: 1, stars: 1 }));
    sfx.ritual();
    showToast(`Bound ${tpl.name} into your Vault!`);
  } else {
    sfx.defeat();
    showToast(`${tpl.name} broke free!`);
  }
  uiState.captureOffer = null;
  saveGame(state);
  render();
}

function startRaidBattle(raidId, allOut) {
  const cost = allOut ? 5 : 2;
  if (state.energy < cost) return showToast(`Need ${cost} Energy. Tap the Heal button at top-right!`);
  state.energy -= cost;
  healAllFamiliars(state);

  const raidDef = RAID_BOSSES.find((r) => r.id === raidId);
  const prog = state.raids[raidId];
  const bossUnit = buildRaidBossUnit(raidDef, prog.currentHp);
  const playerUnits = getBrigadeInstances(state).map((f) => (f ? toBattleUnit(f) : null));

  launchBattle(
    {
      playerUnits,
      playerFormationId: state.formationId,
      enemyUnits: [null, null, bossUnit, null, null],
      enemyFormationId: 'front_5',
      bg: raidDef.bg,
      title: `Raid Boss: ${raidDef.name}`,
      isRaid: true,
      allOut,
      titleBonus: getTitleBonus(state),
      maxRounds: 8,
    },
    (res) => {
      const remHp = res.finalEnemies[2]?.hp ?? 0;
      prog.totalDamage += res.totalPlayerDamage;
      prog.currentHp = remHp;
      grantPartyXp(state, Math.max(300, Math.round(res.totalPlayerDamage / 45)));

      if (remHp <= 0) {
        prog.clears += 1;
        prog.currentHp = raidDef.maxHp;
        state.gold += raidDef.rewards.gold;
        state.bloodCoins += raidDef.rewards.bloodCoins;
        state.sanguineShades += raidDef.rewards.sanguineShades;
        for (const k of ['hp', 'atk', 'def', 'wis', 'agi']) {
          state.crystals[k] += Math.ceil(raidDef.rewards.crystals / 5);
        }
        const drop = createFamiliarInstance(raidDef.rewards.dropId, { level: 1, stars: 1 });
        state.roster.push(drop);
        showToast(`BOSS SLAIN! Mythic ${getDisplayName(drop)} + ${raidDef.rewards.bloodCoins} Coins!`);
      } else {
        showToast(`Dealt ${res.totalPlayerDamage.toLocaleString()} dmg! (${remHp.toLocaleString()} HP left)`);
      }
      saveGame(state);
    }
  );
}

function startRankedPvp(rankIdx) {
  const rank = PVP_RANKS[rankIdx];
  healAllFamiliars(state);
  launchBattle(
    {
      playerUnits: getBrigadeInstances(state).map((f) => (f ? toBattleUnit(f) : null)),
      playerFormationId: state.formationId,
      enemyUnits: buildPvpRivalBrigade(rank),
      enemyFormationId: rank.formation,
      bg: rank.bg,
      title: `Coliseum — vs ${rank.enemyName}`,
      titleBonus: getTitleBonus(state),
    },
    (res) => {
      if (res.winner === 'player') {
        state.pvpWins += 1;
        state.bloodCoins += rank.rewardCoins;
        state.gold += rank.rewardGold;
        if (rankIdx === state.pvpRankIdx && state.pvpRankIdx < PVP_RANKS.length - 1) {
          state.pvpRankIdx += 1;
          showToast(`RANK UP! ${PVP_RANKS[state.pvpRankIdx].title}!`);
        } else {
          showToast(`Coliseum Victory! +${rank.rewardCoins} Blood Coins!`);
        }
      } else {
        showToast('Defeated in the Coliseum! Upgrade your Brigade or Formation.');
      }
      saveGame(state);
    }
  );
}

function buildSandboxBattleConfig() {
  const makePopeUnit = (tplId) => {
    const tpl = TEMPLATE_BY_ID[tplId];
    const inst = createFamiliarInstance(tplId, {
      level: tpl.isWarlord ? 99 : RARITY_META[getEffectiveRarity(tpl, tpl.maxStars)]?.maxLv ?? 99,
      stars: tpl.maxStars,
      skillLevel: 20,
      crystals: { hp: 40, atk: 40, def: 40, wis: 40, agi: 40 },
      isPE: true,
    });
    return toBattleUnit(inst);
  };

  return {
    playerUnits: uiState.sim.p1Slots.map(makePopeUnit),
    playerFormationId: uiState.sim.p1Form,
    enemyUnits: uiState.sim.p2Slots.map(makePopeUnit),
    enemyFormationId: uiState.sim.p2Form,
    bg: './art/bg/road01.webp',
    title: '5v5 Blood Brothers PvP Simulator',
    maxRounds: 12,
  };
}

render();
