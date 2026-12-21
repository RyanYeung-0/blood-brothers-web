import './styles/main.css';
import './styles/design-system.css';
import './styles/screens.css';
import './styles/bb-classic.css';
import './styles/bb-replica.css';
import { WARLORDS, FAMILIARS, ALL_TEMPLATES, TEMPLATE_BY_ID, RARITY_META, RARITY_ORDER } from './data/roster.js';
import { FORMATIONS, FORMATIONS_BY_ID, ROW_INFO } from './data/formations.js';
import { SKILLS, WARLORD_SKILLS_BY_CATEGORY, getEffectiveProcRate } from './data/skills.js';
import { REALMS, RAID_BOSSES, NPCS } from './data/campaign.js';
import {
  COLISEUM_LEAGUES,
  COLISEUM_RIVALS,
  RAID_EVENT_MILESTONES,
  WARLORD_LORE,
  getLeagueForTrophies,
} from './data/coliseum.js';
import {
  buildDungeonEncounter,
  buildPvpRivalBrigade,
  buildRaidBossUnit,
  claimRewardBundle,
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
import { playEvoCeremony } from './ui/evoCeremony.js';
import { playPactCeremony } from './ui/pactCeremony.js';

const rootEl = document.getElementById('app');

let state = loadGame();
if (state) {
  if (state.zoneNodeId === undefined) {
    state.zoneNodeId = 0;
    state.clearedNodeIds = [0];
    state.woodChests = 0;
    state.goldChests = 0;
    state.morale = 3;
    state.maxMorale = 3;
  }
  if (state.trophies === undefined) state.trophies = 80;
  if (!Array.isArray(state.claimedLeagueChests)) state.claimedLeagueChests = [];
  if (state.raidEventPoints === undefined) state.raidEventPoints = 0;
  if (!Array.isArray(state.claimedRaidMilestones)) state.claimedRaidMilestones = [];
  if (state.freePactDraws === undefined) state.freePactDraws = 2;
  if (!Array.isArray(state.seenStories)) state.seenStories = [];
}

const STAGE_PIN_LAYOUTS = [
  // 0: West Midlands — sweeping valley road
  [{ x: 16, y: 74 }, { x: 35, y: 54 }, { x: 52, y: 66 }, { x: 70, y: 40 }, { x: 85, y: 26 }],
  // 1: West Lowlands — marshland S-curve
  [{ x: 15, y: 30 }, { x: 32, y: 62 }, { x: 51, y: 46 }, { x: 68, y: 72 }, { x: 86, y: 34 }],
  // 2: West Underworld — cavern descent
  [{ x: 18, y: 28 }, { x: 38, y: 42 }, { x: 28, y: 72 }, { x: 64, y: 62 }, { x: 84, y: 30 }],
  // 3: East Midlands — high ridge march
  [{ x: 14, y: 68 }, { x: 33, y: 36 }, { x: 53, y: 52 }, { x: 72, y: 28 }, { x: 86, y: 64 }],
  // 4: Netherworld — abyssal spiral
  [{ x: 16, y: 58 }, { x: 36, y: 74 }, { x: 52, y: 38 }, { x: 70, y: 60 }, { x: 85, y: 26 }],
  // 5: East Underworld — citadel ascent
  [{ x: 16, y: 72 }, { x: 34, y: 48 }, { x: 50, y: 68 }, { x: 69, y: 44 }, { x: 85, y: 24 }],
];

const uiState = {
  selectedWarlordId: WARLORDS[0].id,
  showHomeLanding: true,
  sheet: null, // null | 'menu' | 'map' | 'battle' | 'event' | 'home'
  menuView: 'hub', // 'hub' | 'brigade' | 'pacts' | 'evolution' | 'blood_brothers' | 'empower' | 'train' | 'skills' | 'camp'
  mapSelectedRealm: 0,
  mapSelectedZone: 0,
  mapWorldMode: false,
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
  coliseumLeagueFilter: 'auto',
  rivalScoutSeed: 0,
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
function showToast(msg, kind = 'auto') {
  let el = document.querySelector('.toast-banner');
  if (!el) {
    el = document.createElement('div');
    el.className = 'toast-banner';
    document.body.appendChild(el);
  }
  const isErr = kind === 'error' || (kind === 'auto' && /^(Need |Not enough|Cannot|Already|Select |Must |No |Locked|Max )/i.test(msg));
  el.className = `toast-banner ${isErr ? 'toast-error' : 'toast-parchment'}`;
  const ico = isErr
    ? `<span class="toast-ico toast-ico-err">!</span>`
    : /Gold| G\b|\d+G/i.test(msg)
    ? `<img src="./art/ui/icon_gold.webp" class="toast-ico-img" alt="" />`
    : /Crystal|Empower/i.test(msg)
    ? `<img src="./art/ui/crystal_hp.webp" class="toast-ico-img" alt="" />`
    : /Blood|Pact|Bound|Ritual/i.test(msg)
    ? `<span class="toast-ico toast-ico-blood">${icon('blood', 'svg-ico-sm')}</span>`
    : /Heal|Rest|Energy/i.test(msg)
    ? `<span class="toast-ico toast-ico-gold">${icon('heal', 'svg-ico-sm')}</span>`
    : `<span class="toast-ico toast-ico-gold">${icon('sparkles', 'svg-ico-sm')}</span>`;
  el.innerHTML = `${ico}<span class="toast-msg">${msg}</span>`;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.remove(), 3200);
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
  const wlLore = WARLORD_LORE[chosen.id] || { title: chosen.archetype, lore: chosen.desc };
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
        <div style="display:flex;flex-direction:column;gap:10px">
          <div>
            <span class="rarity-badge" style="background:#561318;color:var(--gold-bright)">${chosen.race} · ${chosen.archetype}</span>
            <h2 style="margin:4px 0 2px;font-family:var(--font-display);font-size:1.7rem;color:var(--gold-bright);text-shadow:0 3px 8px #000">${chosen.name}</h2>
            <div class="awakening-lore-title">${wlLore.title}</div>
            <p class="awakening-lore-quote">"${wlLore.lore}"</p>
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

// === INTERACTIVE ILLUSTRATED REGION STAGE MAP SHEET ===
function renderWorldMapSheet() {
  const clearedSet = new Set(state.clearedZones);
  const selIdx = uiState.mapSelectedRealm ?? state.activeRealmIdx;
  const selRealm = REALMS[selIdx] || REALMS[0];
  const prevRealmCleared = selIdx === 0 || REALMS[selIdx - 1].zones.every((z) => clearedSet.has(z.id));
  const selZoneIdx = Math.max(0, Math.min(selRealm.zones.length - 1, uiState.mapSelectedZone ?? 0));
  const selZone = selRealm.zones[selZoneIdx];
  const selZoneUnlocked = prevRealmCleared && (selZoneIdx === 0 || clearedSet.has(selRealm.zones[selZoneIdx - 1].id));
  const selZoneCleared = clearedSet.has(selZone.id);
  const isCurrentActive = state.activeRealmIdx === selIdx && state.activeZoneIdx === selZoneIdx;

  const topStrip = `
    <div class="map-top-bar">
      <div class="region-pill-scroll">
        ${REALMS.map((r, idx) => {
          const unlocked = idx === 0 || REALMS[idx - 1].zones.every((z) => clearedSet.has(z.id));
          const cCount = r.zones.filter((z) => clearedSet.has(z.id)).length;
          return `
            <button class="region-pill-btn ${!uiState.mapWorldMode && idx === selIdx ? 'active' : ''} ${!unlocked ? 'locked' : ''}" data-pick-map-realm="${idx}">
              ${!unlocked ? `<img src="./art/ui/icon_lock.webp" class="mini-wiki-ico" alt="" />` : ''}
              <span>${r.name}</span>
              <span class="region-pill-prog">${cCount}/5</span>
            </button>`;
        }).join('')}
      </div>
      <button class="gbtn ${uiState.mapWorldMode ? 'gbtn-gold' : 'gbtn-iron'} gbtn-sm map-world-toggle" id="btn-toggle-world-map">
        ${icon('map', 'svg-ico-sm')} ${uiState.mapWorldMode ? 'REGION VIEW' : 'WORLD MAP'}
      </button>
    </div>
  `;

  if (uiState.mapWorldMode) {
    return `
      ${topStrip}
      <div class="world-atlas-stage">
        <div class="arnashia-parchment-box world-atlas-frame">
          <img src="./art/maps/arnashia_worldmap.webp" alt="World Map of Arnashia" />
          ${REALMS.map((r, idx) => {
            const unlocked = idx === 0 || REALMS[idx - 1].zones.every((z) => clearedSet.has(z.id));
            const cCount = r.zones.filter((z) => clearedSet.has(z.id)).length;
            return `
              <button
                class="map-pin-btn ${idx === selIdx ? 'active' : ''} ${!unlocked ? 'locked' : ''}"
                style="left:${r.pin.x}%;top:${r.pin.y}%"
                data-pick-map-realm="${idx}"
              >
                ${r.name} (${cCount}/5)
              </button>`;
          }).join('')}
        </div>
      </div>
    `;
  }

  const coords = STAGE_PIN_LAYOUTS[selIdx % STAGE_PIN_LAYOUTS.length];
  const polylinePts = coords.map((p) => `${p.x},${p.y}`).join(' ');
  const bossTpl = TEMPLATE_BY_ID[selZone.boss];
  const mobs = (selZone.encounterTable || []).slice(0, 4).map((id) => TEMPLATE_BY_ID[id]).filter(Boolean);

  return `
    ${topStrip}
    <div class="region-stage-canvas" style="background-image:url('${selRealm.regionMap}')">
      <div class="region-stage-vignette"></div>

      <div class="region-stage-badge">
        <span class="game-kicker">${selRealm.subtitle}</span>
        <div class="region-stage-title">${selRealm.name}</div>
        <div style="display:flex;gap:6px;margin-top:3px">
          <span class="meta-chip reward">LV. ${selRealm.levelRange[0]}–${selRealm.levelRange[1]}</span>
          <span class="meta-chip">${selRealm.zones.filter((z) => clearedSet.has(z.id)).length}/5 CLEARED</span>
        </div>
      </div>

      <svg class="stage-trail-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <polyline points="${polylinePts}" class="stage-trail-shadow" />
        <polyline points="${polylinePts}" class="stage-trail-gold" />
      </svg>

      ${selRealm.zones
        .map((z, zIdx) => {
          const pt = coords[zIdx] || { x: 18 + zIdx * 16, y: 50 };
          const zCleared = clearedSet.has(z.id);
          const zUnlocked = prevRealmCleared && (zIdx === 0 || clearedSet.has(selRealm.zones[zIdx - 1].id));
          const isSelected = zIdx === selZoneIdx;
          const isHere = state.activeRealmIdx === selIdx && state.activeZoneIdx === zIdx;
          const zBoss = TEMPLATE_BY_ID[z.boss];
          return `
            <button
              class="stage-node-pin ${isSelected ? 'selected' : ''} ${zCleared ? 'cleared' : ''} ${!zUnlocked ? 'locked' : ''} ${isHere ? 'is-here' : ''}"
              style="left:${pt.x}%;top:${pt.y}%"
              data-select-stage="${zIdx}"
              title="${zIdx + 1}. ${z.name} (LV.${z.levelRange[0]}-${z.levelRange[1]})"
            >
              <span class="stage-num-badge">${zIdx + 1}</span>
              <div class="stage-boss-medallion">
                ${
                  zUnlocked
                    ? `<img src="${zBoss.img}" alt="${z.name}" />`
                    : `<img src="./art/ui/icon_lock.webp" class="stage-lock-ico" alt="Locked" />`
                }
              </div>
              ${zCleared ? `<span class="stage-clear-tick">${icon('check', 'svg-ico-sm')}</span>` : ''}
              <span class="stage-lv-pill">LV.${z.levelRange[0]}–${z.levelRange[1]}</span>
            </button>
          `;
        })
        .join('')}
    </div>

    <div class="stage-launch-bar">
      <img src="${selZone.areaArt}" alt="${selZone.name}" class="stage-launch-banner" />
      <div class="stage-launch-info">
        <div class="stage-launch-title-row">
          <strong class="stage-launch-name">${selZoneIdx + 1}. ${selZone.name}</strong>
          <span class="meta-chip reward">LV.${selZone.levelRange[0]}–${selZone.levelRange[1]}</span>
          ${selZoneCleared ? '<span class="cleared-seal">CLEARED</span>' : ''}
        </div>
        <div class="stage-launch-quote">"${selZone.wikiFlavor}"</div>
        <div class="area-mob-strip" title="Encounter Monsters & Area Boss">
          ${mobs.map((m) => `<div class="area-mob-chip" title="${m.name}"><img src="${m.img}" alt="${m.shortName}" /></div>`).join('')}
          <div class="area-mob-chip boss" title="Area Boss: ${bossTpl.name}"><img src="${bossTpl.img}" alt="${bossTpl.shortName}" /></div>
        </div>
      </div>
      <div class="stage-launch-cta">
        <button class="gbtn ${selZoneUnlocked ? (isCurrentActive ? 'gbtn-gold' : 'gbtn-crimson') : 'gbtn-iron'}" data-travel-zone="${selIdx}:${selZoneIdx}" ${!selZoneUnlocked ? 'disabled' : ''}>
          ${!selZoneUnlocked ? `<img src="./art/ui/icon_lock.webp" class="btn-wiki-ico" alt="" /> LOCKED` : isCurrentActive ? 'CONTINUE' : 'ENTER AREA'}
        </button>
      </div>
    </div>
  `;
}

// === VISUAL ICON-TILE MENU HUB & FOCUSED SUB-VIEWS ===
function countEvolvablePairs() {
  const counts = {};
  for (const f of state.roster) {
    const tpl = TEMPLATE_BY_ID[f.templateId];
    if (!tpl || tpl.isWarlord || f.stars >= tpl.maxStars) continue;
    counts[f.templateId] = (counts[f.templateId] || 0) + 1;
  }
  return Object.values(counts).filter((c) => c >= 2).length;
}

function renderMenuHub() {
  const wl = state.roster.find((f) => f.uid === state.warlordUid);
  const evoPairs = countEvolvablePairs();
  const totalCrystals = Object.values(state.crystals || {}).reduce((a, b) => a + b, 0);
  const freeDraws = state.freePactDraws || 0;
  const pactBadge = freeDraws > 0 ? freeDraws : (state.pactMarks || 0);

  const items = [
    { id: 'brigade', label: 'Band', ico: 'shield', badge: '' },
    { id: 'pacts', label: 'Forge Pact', ico: 'crown', badge: pactBadge > 0 ? String(pactBadge) : '' },
    { id: 'evolution', label: 'Evolution', ico: 'sparkles', badge: evoPairs > 0 ? String(evoPairs) : '' },
    { id: 'blood_brothers', label: 'Sacrifice', ico: 'blood', badge: '' },
    { id: 'empower', label: 'Empower', ico: 'flame', badge: totalCrystals > 0 ? String(totalCrystals) : '' },
    { id: 'train', label: 'Merge XP', ico: 'xp', badge: '' },
    { id: 'skills', label: 'Skills', ico: 'sword', badge: '' },
    { id: 'camp', label: 'Profile', ico: 'home', badge: `Lv${wl.level}` },
    { id: 'landing', label: 'Home', ico: 'scroll', badge: '' },
  ];

  return `
    <div class="bbr-screen">
      <div class="bbr-stage is-full bbr-more-stage">
        <div class="bbr-more-grid">
          ${items
            .map(
              (t) => `
              <button class="bbr-more-item" data-menu-tile="${t.id}">
                ${t.badge ? `<span class="bbr-more-badge">${t.badge}</span>` : ''}
                <span class="bbr-more-ico">${icon(t.ico)}</span>
                <span class="bbr-more-lbl">${t.label}</span>
              </button>`
            )
            .join('')}
        </div>
        <div class="bbr-wordmark">BLOOD BROTHERS</div>
      </div>
    </div>
  `;
}

function renderMenuSheet() {
  const view = uiState.menuView || 'hub';
  if (view === 'hub') return renderMenuHub();
  if (view === 'brigade') return renderBrigadeTab();
  if (view === 'pacts') return renderPactsTab();
  if (view === 'skills') return renderWarlordSkillsSubView();
  if (view === 'camp') return renderHomeSheet();
  // Ritual views: evolution | blood_brothers | empower | train
  uiState.ritualMode = view;
  return renderRitualsView(state, uiState);
}

function renderWarlordSkillsSubView() {
  const wl = state.roster.find((f) => f.uid === state.warlordUid);
  const wlTpl = TEMPLATE_BY_ID[wl.templateId];
  const lore = WARLORD_LORE[wl.templateId] || { title: wlTpl.archetype };
  const catMeta = {
    opening: { label: 'Opening', ico: 'bolt', color: '#60a5fa' },
    active: { label: 'Warlord', ico: 'sword', color: '#e5b94c' },
    reactive: { label: 'Reactive', ico: 'shield', color: '#a855f7' },
  };

  return `
    <div class="wl-skills-scene">
      <div class="wl-skills-hero">
        <img src="${wlTpl.img}" class="wl-skills-fig" alt="${wlTpl.name}" />
        <div class="wl-skills-head">
          <div class="wl-skills-name">${wlTpl.name}</div>
          <div class="wl-skills-sub">${lore.title} · Skill Lv ${wl.skillLevel}/20</div>
        </div>
      </div>

      <div class="wl-medallion-row">
        ${['opening', 'active', 'reactive']
          .map((cat, idx) => {
            const sk = SKILLS[(wl.customSkills || [])[idx]] || WARLORD_SKILLS_BY_CATEGORY[cat][0];
            const cm = catMeta[cat];
            const proc = getEffectiveProcRate(sk, wl.skillLevel);
            return `
              <button class="wl-medallion-card" data-open-skill-picker="${idx}" style="--med-c:${cm.color}">
                <div class="wl-medallion-disc">
                  <span class="wl-medallion-ico">${icon(cm.ico)}</span>
                  <span class="wl-medallion-proc">${proc}%</span>
                </div>
                <div class="wl-medallion-info">
                  <span class="wl-medallion-slot">${cm.label}</span>
                  <strong class="wl-medallion-title">${sk.name}</strong>
                  <span class="wl-medallion-desc">${sk.desc}</span>
                </div>
                <span class="wl-medallion-tap">Swap</span>
              </button>`;
          })
          .join('')}
      </div>
    </div>
  `;
}

function renderBrigadeTab() {
  const form = FORMATIONS_BY_ID[state.formationId] || FORMATIONS_BY_ID.skein_5;
  const activeInsts = getBrigadeInstances(state);
  const totalPower = activeInsts.reduce((s, f) => s + (f ? computePower(f) : 0), 0);

  const reserves = state.roster
    .filter((f) => !state.brigade.includes(f.uid))
    .sort((a, b) => computePower(b) - computePower(a));

  const filteredVault = state.roster
    .filter((f) => uiState.vaultFilter === 'all' || getEffectiveRarity(TEMPLATE_BY_ID[f.templateId], f.stars) === uiState.vaultFilter)
    .sort((a, b) => computePower(b) - computePower(a));

  // Build authentic black-dot + black-line SVG formation diagram (Ref 1 & 5)
  const xs = [26, 98, 170, 242, 314];
  const ys = { 1: 14, 2: 39, 3: 64 };
  const pts = form.rows.map((r, i) => [xs[i], ys[r] ?? 39]);
  const linePts = pts.map(([x, y]) => `${x},${y}`).join(' ');
  const formSvg = `
    <svg class="bbr-form-svg" viewBox="0 0 340 78" aria-label="${form.name}">
      <polyline points="${linePts}" fill="none" stroke="#140d08" stroke-width="2.2" />
      ${pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7.5" fill="#080605" />`).join('')}
    </svg>`;

  const renderUnitCell = (inst, { isReserve = false, slotIdx = null } = {}) => {
    if (!inst) {
      return `<div class="bbr-unit-cell ${isReserve ? 'is-reserve' : ''}" ${slotIdx !== null ? `data-brigade-slot="${slotIdx}"` : ''}><div class="bbr-oval-pad" style="height:68px;justify-content:flex-end"><span class="tac-empty">+</span></div></div>`;
    }
    const tpl = TEMPLATE_BY_ID[inst.templateId];
    const rar = getEffectiveRarity(tpl, inst.stars);
    const rarMeta = RARITY_META[rar] || RARITY_META.common;
    const isSel = slotIdx !== null && uiState.selectedBrigadeSlot === slotIdx;
    const attr = slotIdx !== null ? `data-brigade-slot="${slotIdx}"` : `data-fam-uid="${inst.uid}"`;
    return `
      <div class="bbr-unit-cell ${isReserve ? 'is-reserve' : ''} ${isSel ? 'selected' : ''}" ${attr} style="--ft-c:${rarMeta.color}" title="${getDisplayName(inst)} · Lv ${inst.level}">
        <div class="bbr-oval-pad">
          <img src="${tpl.img}" alt="${tpl.name}" />
        </div>
        ${tpl.isWarlord ? '<span class="bbr-warlord-sash">WARLORD</span>' : ''}
        <span class="bbr-unit-orb">${rarMeta.short}</span>
        <span class="bbr-unit-lv">LV${inst.level}</span>
      </div>`;
  };

  const showFullVault = uiState.showBrigadeVault || uiState.selectedBrigadeSlot !== null;

  return `
    <div class="bbr-screen">
      <div class="bbr-stage ${showFullVault ? '' : 'is-full'}">
        <div class="bbr-form-header">
          <button class="bbr-form-arrow" data-cycle-formation="-1" title="Previous formation">◀</button>
          <div class="bbr-form-title">${form.name}</div>
          <button class="bbr-form-arrow" data-cycle-formation="1" title="Next formation">▶</button>
        </div>
        <div class="bbr-brigade-pwr">Power ${totalPower.toLocaleString()}</div>
        <div class="bbr-form-svg-wrap">${formSvg}</div>

        <div class="bbr-brigade-cols">
          ${Array.from({ length: 5 }, (_, i) => `
            <div class="bbr-col">
              <div class="bbr-swap-glyph">▲<br/>▼</div>
              ${renderUnitCell(activeInsts[i], { slotIdx: i })}
              ${renderUnitCell(reserves[i] || null, { isReserve: true })}
            </div>
          `).join('')}
        </div>

        <div class="bbr-brigade-actions">
          <button class="gbtn gbtn-crimson" id="btn-brigade-auto">Auto</button>
          <button class="gbtn gbtn-crimson" id="btn-toggle-vault">${showFullVault ? 'Hide Vault' : `Reserves (${state.roster.length})`}</button>
        </div>
      </div>

      ${
        showFullVault
          ? `<div class="bbr-tray">
               <div class="brigade-vault-bar">
                 <div class="brigade-vault-title">
                   ${uiState.selectedBrigadeSlot !== null ? `Tap familiar for Slot ${uiState.selectedBrigadeSlot + 1}` : `All Familiars (${state.roster.length})`}
                 </div>
                 <div class="brigade-filter-row">
                   ${['all', 'warlord', 'mythic', 'legendary', 'epic', 'rare', 'uncommon', 'common']
                     .map((r) => `<button class="btn-chip ${uiState.vaultFilter === r ? 'active' : ''}" data-vault-filter="${r}">${r === 'all' ? 'All' : RARITY_META[r].short}</button>`)
                     .join('')}
                 </div>
               </div>
               <div class="bbr-face-grid">
                 ${filteredVault
                   .map((f) => {
                     const tpl = TEMPLATE_BY_ID[f.templateId];
                     const rar = getEffectiveRarity(tpl, f.stars);
                     const rarMeta = RARITY_META[rar] || RARITY_META.common;
                     const inParty = state.brigade.includes(f.uid);
                     return `
                       <div class="bbr-face-card ${inParty ? 'is-base' : ''}" data-fam-uid="${f.uid}" style="--ft-c:${rarMeta.color}" title="${getDisplayName(f)}">
                         <img src="${tpl.img}" alt="${tpl.name}" class="bbr-face-img" loading="lazy" />
                         <span class="bbr-face-orb">${rarMeta.short}</span>
                         <span class="bbr-face-lv">LV${f.level}</span>
                         ${inParty ? '<span class="bbr-face-tag">PARTY</span>' : ''}
                       </div>`;
                   })
                   .join('')}
               </div>
             </div>`
          : ''
      }
    </div>
  `;
}

function renderPactsTab() {
  const freeDraws = state.freePactDraws || 0;
  const F = (n) => `./art/familiars/${n}.webp`;
  const silverAvail = Math.floor(state.gold / 700);
  const goldAvail = state.pactMarks || 0;
  const bloodAvail = Math.floor((state.bloodCoins || 0) / 15);

  const PACT_DEFS = {
    free: {
      id: 'free',
      cls: 'bbr-pb-blessed',
      title: 'Blessed Pact',
      tagline: 'Guaranteed Epic or higher!',
      availLabel: freeDraws > 0 ? `Only ${freeDraws} Chance${freeDraws > 1 ? 's' : ''}!` : 'Claimed',
      costTag: 'FREE',
      badge: 'FREE',
      coinIco: 'crown',
      heroId: 'princeps_angel_of_doom_ii',
      featured: ['princeps_angel_of_doom_ii', 'achilles_fallen_hero_ii', 'tiamat_mother_of_dragons_ii'],
      odds: [['EP', 58, '#a855f7'], ['L', 32, '#e5b94c'], ['M', 10, '#e04248']],
      singleBtn: `<button class="gbtn gbtn-gold bbr-pd-cta" data-draw-free-pact="1" ${freeDraws < 1 ? 'disabled' : ''}>Open Free Pact</button>`,
      multiBtn: '',
      purse: `Free Gifts: <strong>${freeDraws}</strong>`,
    },
    blood: {
      id: 'blood',
      cls: 'bbr-pb-scarlet',
      title: 'Scarlet Pact',
      tagline: 'High-tier covenant · 10% Mythic!',
      availLabel: `Available: ${bloodAvail}`,
      costTag: '15 BC',
      coinIco: 'blood',
      heroId: 'ares_god_of_ruin_ii',
      featured: ['ares_god_of_ruin_ii', 'moloch_soul_reaper_ii', 'nergal_abyssal_overseer_ii'],
      odds: [['EP', 58, '#a855f7'], ['L', 32, '#e5b94c'], ['M', 10, '#e04248']],
      singleBtn: `<button class="gbtn gbtn-crimson bbr-pd-cta" data-draw-pact="blood:1" ${bloodAvail < 1 ? 'disabled' : ''}>1× · 15 BC</button>`,
      multiBtn: `<button class="gbtn gbtn-gold bbr-pd-cta" data-draw-pact="blood:3" ${bloodAvail < 3 ? 'disabled' : ''}>3× · 45 BC</button>`,
      purse: `Blood Coins: <strong>${state.bloodCoins}</strong>`,
    },
    gold: {
      id: 'gold',
      cls: 'bbr-pb-gold',
      title: 'Gold Pact',
      tagline: 'Pact of Dawn · Guaranteed Uncommon+',
      availLabel: `Available: ${goldAvail}`,
      costTag: '1 MK',
      coinIco: 'crown',
      heroId: 'fafnir_fireclad_dragon_ii',
      featured: ['fafnir_fireclad_dragon_ii', 'danniel_golden_paladin_ii', 'sekhmet_aflame_ii'],
      odds: [['UC', 26, '#4ade80'], ['R', 44, '#60a5fa'], ['EP', 24, '#a855f7'], ['L', 6, '#e5b94c']],
      singleBtn: `<button class="gbtn gbtn-crimson bbr-pd-cta" data-draw-pact="gold:1" ${goldAvail < 1 ? 'disabled' : ''}>1× · 1 MK</button>`,
      multiBtn: `<button class="gbtn gbtn-gold bbr-pd-cta" data-draw-pact="gold:5" ${goldAvail < 5 ? 'disabled' : ''}>5× · 5 MK</button>`,
      purse: `Pact Marks: <strong>${state.pactMarks}</strong>`,
    },
    silver: {
      id: 'silver',
      cls: 'bbr-pb-silver',
      title: 'Silver Pact',
      tagline: 'Pact of Iron · Gold Summon',
      availLabel: `Available: ${silverAvail}`,
      costTag: '700 G',
      coinIco: 'shield',
      heroId: 'infested_minotaur_ii',
      featured: ['infested_minotaur_ii', 'gargoyle_gatekeeper_ii', 'rustom_zombie_ape_ii'],
      odds: [['C', 54, '#9ca3af'], ['UC', 31, '#4ade80'], ['R', 13, '#60a5fa'], ['EP', 2, '#a855f7']],
      singleBtn: `<button class="gbtn gbtn-crimson bbr-pd-cta" data-draw-pact="silver:1" ${silverAvail < 1 ? 'disabled' : ''}>1× · 700 G</button>`,
      multiBtn: `<button class="gbtn gbtn-gold bbr-pd-cta" data-draw-pact="silver:5" ${silverAvail < 5 ? 'disabled' : ''}>5× · 3,500 G</button>`,
      purse: `Gold: <strong>${state.gold.toLocaleString()} G</strong>`,
    },
  };

  // === PACT DETAIL SHOWCASE (before opening coffin, modeled on august_tier_pact.png) ===
  const activeDef = uiState.selectedPactId ? PACT_DEFS[uiState.selectedPactId] : null;
  if (activeDef) {
    const heroTpl = TEMPLATE_BY_ID[activeDef.heroId] || TEMPLATE_BY_ID.fafnir_fireclad_dragon_ii;
    const heroRar = RARITY_META[heroTpl.rarity] || RARITY_META.epic;
    const heroStats = heroTpl.baseStats || { hp: 0, atk: 0, def: 0, wis: 0, agi: 0 };
    const skId = (heroTpl.defaultSkills || [])[0];
    const sk = skId ? SKILLS[skId] : null;
    const stars = '★'.repeat(Math.min(4, heroTpl.maxStars || 2));

    return `
      <div class="bbr-screen bbr-pact-detail">
        <div class="bbr-stage bbr-pd-stage">
          <div class="bbr-pd-banner-strip ${activeDef.cls}">
            <span class="bbr-pd-title">${activeDef.title}</span>
            <span class="bbr-pd-sub">${activeDef.tagline}</span>
          </div>

          <div class="bbr-pd-hero">
            <img src="${heroTpl.img}" alt="${heroTpl.name}" class="bbr-pd-hero-fig" />
            <div class="bbr-pd-orb" style="--ft-c:${heroRar.color}">${heroRar.short}</div>
            <div class="bbr-pd-stars">${stars}</div>
            <div class="bbr-pd-stats">
              <div class="bbr-pd-hero-name">${heroTpl.name}</div>
              ${sk ? `<div class="bbr-pd-skill"><b>${sk.name}</b><span>${sk.desc}</span></div>` : ''}
              <div class="bbr-pd-statgrid">
                <div><span>HP</span><b>${heroStats.hp.toLocaleString()}~</b></div>
                <div><span>ATK</span><b>${heroStats.atk.toLocaleString()}~</b></div>
                <div><span>DEF</span><b>${heroStats.def.toLocaleString()}~</b></div>
                <div><span>WIS</span><b>${heroStats.wis.toLocaleString()}~</b></div>
                <div><span>AGI</span><b>${heroStats.agi.toLocaleString()}~</b></div>
              </div>
            </div>
          </div>

          <div class="bbr-pd-pool-lbl">Featured Familiars</div>
          <div class="bbr-pd-pool">
            ${activeDef.featured
              .map((id) => {
                const t = TEMPLATE_BY_ID[id];
                if (!t) return '';
                const rm = RARITY_META[t.rarity] || RARITY_META.rare;
                return `
                  <div class="bbr-pd-face" style="--ft-c:${rm.color}">
                    <img src="${t.img}" alt="${t.name}" />
                    <span class="bbr-face-orb">${rm.short}</span>
                    <span class="bbr-pd-facename">${t.shortName || t.name}</span>
                  </div>`;
              })
              .join('')}
          </div>

          <div class="bbr-pd-rates">
            <div class="bbr-pd-rate-bar">
              ${activeDef.odds.map(([, pct, col]) => `<i style="width:${pct}%;background:${col}"></i>`).join('')}
            </div>
            <div class="bbr-pd-rate-legend">
              ${activeDef.odds.map(([lbl, pct, col]) => `<span><em style="background:${col}"></em>${lbl} <b>${pct}%</b></span>`).join('')}
            </div>
          </div>
        </div>

        <div class="bbr-tray bbr-pd-footer">
          <div class="bbr-pd-purse-row">
            <span>${activeDef.purse}</span>
            <button class="gbtn gbtn-iron gbtn-sm" id="btn-pact-back">← All Pacts</button>
          </div>
          <div class="bbr-pd-btns">
            ${activeDef.singleBtn}
            ${activeDef.multiBtn}
          </div>
        </div>
      </div>
    `;
  }

  // === CLEAN CEMETERY BANNER LIST (modeled on hdcemetary.png) ===
  const list = [
    ...(freeDraws > 0 ? [PACT_DEFS.free] : []),
    PACT_DEFS.blood,
    PACT_DEFS.gold,
    PACT_DEFS.silver,
  ];

  return `
    <div class="bbr-screen bbr-cemetery" style="background-image:url('./art/bg/cave02.webp')">
      <div class="bbr-cem-list">
        ${list
          .map(
            (p) => `
            <button class="bbr-pb ${p.cls}" data-open-pact="${p.id}">
              <div class="bbr-pb-art">
                ${p.featured
                  .slice(0, 2)
                  .map((id, i) => `<img src="${F(id)}" class="bbr-pb-fig-${i}" alt="" loading="lazy" />`)
                  .join('')}
              </div>
              <div class="bbr-pb-coin">${icon(p.coinIco)}</div>
              <div class="bbr-pb-title">${p.title}</div>
              ${p.badge ? `<span class="bbr-pb-ribbon">${p.badge}</span>` : ''}
              <div class="bbr-pb-bar">
                <span class="bbr-pb-avail">${p.availLabel}</span>
                <span class="bbr-pb-cost">${p.costTag}</span>
              </div>
            </button>`
          )
          .join('')}
      </div>

      <div class="bbr-cem-npc">
        <img src="${F('goblin_king_ii')}" class="bbr-cem-gruk" alt="Gruk the Coffin-Monger" />
        <div class="bbr-cem-bubble">
          ${
            state.pactMarks > 0 || freeDraws > 0
              ? 'Tap a pact to inspect its familiars. Got a coffin waiting with your name on it!'
              : 'No marks, no coffins. Clear stages and raids, then come back to Gruk.'
          }
        </div>
      </div>

      ${
        uiState.pactReveal
          ? `<div class="bbr-tray bbr-cem-recent">
               <div class="pact-recent-head">
                 <span class="bbr-pd-pool-lbl" style="margin:0;color:#ffe7a1">Recently Bound (${uiState.pactReveal.length})</span>
                 <button class="gbtn gbtn-iron gbtn-sm" id="btn-clear-reveal">Dismiss</button>
               </div>
               <div class="bbr-face-grid">
                 ${uiState.pactReveal
                   .map((inst) => {
                     const tpl = TEMPLATE_BY_ID[inst.templateId];
                     const rm = RARITY_META[getEffectiveRarity(tpl, inst.stars)] || RARITY_META.common;
                     return `<div class="bbr-face-card" data-fam-uid="${inst.uid}" style="--ft-c:${rm.color}"><img src="${tpl.img}" class="bbr-face-img" alt="" /><span class="bbr-face-orb">${rm.short}</span><span class="bbr-face-lv">LV${inst.level}</span></div>`;
                   })
                   .join('')}
               </div>
             </div>`
          : ''
      }
    </div>
  `;
}

// === ABYSSAL RIFT RAID EVENT HUB ===
function renderRaidsSheet() {
  const pts = state.raidEventPoints || 0;
  const claimedSet = new Set(state.claimedRaidMilestones || []);
  const maxPts = RAID_EVENT_MILESTONES[RAID_EVENT_MILESTONES.length - 1].points;
  const pctTotal = Math.min(100, Math.round((pts / maxPts) * 100));

  return `
    <div class="raid-event-poster" style="background-image:linear-gradient(96deg, rgba(16,8,11,0.92) 32%, rgba(28,10,14,0.62) 100%), url('./art/bg/abyss_cathedral.webp')">
      <div class="raid-poster-top">
        <div>
          <span class="rarity-badge" style="background:#8a1820;color:#ffe499;border:1px solid #f3c65f">WORLD RAID EVENT</span>
          <h3 class="raid-poster-title">ABYSSAL RIFT: DRAGON HUNT</h3>
          <div class="raid-poster-sub">Deal Raid damage &amp; slay Mythic Titans to claim Tiamat &amp; Azi Dahaka!</div>
        </div>
        <div class="raid-pts-box">
          <span class="game-kicker">EVENT POINTS</span>
          <strong class="raid-pts-val">${pts.toLocaleString()}</strong>
          <span class="text-muted" style="font-size:10px">/ ${maxPts.toLocaleString()} PTS</span>
        </div>
      </div>
      <div class="league-progress-track" style="margin-top:10px;height:12px">
        <div class="league-progress-fill" style="width:${pctTotal}%;background:linear-gradient(90deg, #b81f27, #f59e0b, #ffe08a)"></div>
      </div>
    </div>

    <div class="game-section-label">MILESTONE REWARD TRACK</div>
    <div class="raid-ms-track">
      ${RAID_EVENT_MILESTONES.map((ms) => {
        const reached = pts >= ms.points;
        const claimed = claimedSet.has(ms.id);
        const famTpl = ms.rewards.rewardFamiliar ? TEMPLATE_BY_ID[ms.rewards.rewardFamiliar] : null;
        const ptsShort = ms.points >= 1000 ? `${(ms.points / 1000).toFixed(ms.points % 1000 === 0 ? 0 : 1)}K` : ms.points;
        return `
          <div class="raid-ms-card ${reached && !claimed ? 'claimable' : ''} ${claimed ? 'claimed' : ''} ${famTpl ? 'is-hero-ms' : ''}">
            <div class="raid-ms-pts">${ptsShort} PTS</div>
            <div class="raid-ms-art">
              ${
                famTpl
                  ? `<img src="${famTpl.img}" alt="${famTpl.name}" class="raid-ms-fam" title="${famTpl.name}" />`
                  : `<img src="./art/ui/chest.webp" alt="${ms.title}" class="raid-ms-chest" />`
              }
            </div>
            <div class="raid-ms-name">${famTpl ? famTpl.shortName : ms.title}</div>
            <div class="raid-ms-loot">${ms.rewards.bloodCoins} BC · ${ms.rewards.pactMarks} MK</div>
            ${
              claimed
                ? `<span class="cleared-seal">${icon('check', 'svg-ico-sm')} DONE</span>`
                : reached
                ? `<button class="gbtn gbtn-gold gbtn-sm promo-claim-btn" data-claim-raid-ms="${ms.id}">CLAIM</button>`
                : `<span class="promo-lock-tag"><img src="./art/ui/icon_lock.webp" class="mini-wiki-ico" alt="" /> LOCKED</span>`
            }
          </div>
        `;
      }).join('')}
    </div>

    <div class="game-section-label">ACTIVE TITAN BOUNTIES</div>
    <div class="raid-grid">
      ${RAID_BOSSES.map((rb, rbIdx) => {
        const prog = state.raids[rb.id] || { currentHp: rb.maxHp, clears: 0 };
        const pct = Math.max(0, Math.round((prog.currentHp / rb.maxHp) * 100));
        const tpl = TEMPLATE_BY_ID[rb.templateId];
        const killPts = 1000 + rbIdx * 1000;
        return `
          <div class="raid-card">
            <div class="raid-banner" style="background-image:url('${rb.bg}')">
              <img src="${tpl.img}" alt="${rb.name}" />
              <span class="raid-kill-pts-badge">+${killPts.toLocaleString()} KILL PTS</span>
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
                <button class="gbtn gbtn-gold" style="flex:1" data-raid-atk="${rb.id}:normal">STRIKE · 2E</button>
                <button class="gbtn gbtn-iron" style="flex:1" data-raid-atk="${rb.id}:allout">ALL-OUT 1.5× · 5E</button>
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
  const curLeague = getLeagueForTrophies(state.trophies || 0);
  const lore = WARLORD_LORE[wl.templateId] || { title: wlTpl.archetype, lore: wlTpl.desc };
  return `
    <div style="display:grid;gap:14px">
      <div class="panel panel-ornate" style="display:flex;flex-wrap:wrap;align-items:center;gap:16px">
        <img src="${wlTpl.img}" style="height:152px;filter:drop-shadow(0 10px 14px #000)" alt="${wlTpl.name}" />
        <div style="flex:1;min-width:210px">
          <div class="game-kicker" style="color:${curLeague.badgeColor}">${curLeague.name} · ${(state.trophies || 0).toLocaleString()} BP</div>
          <div class="game-headline">${wlTpl.name} · LV.${wl.level}</div>
          <div class="awakening-lore-title" style="margin-top:2px">${lore.title}</div>
          <p class="awakening-lore-quote" style="margin:6px 0 8px">"${lore.lore}"</p>
          <div class="camp-inv-grid">
            <div class="camp-inv-slot" title="Battles Won"><span>${icon('trophy', 'svg-ico-sm')}</span><b>${state.battlesWon}</b><small>Wins</small></div>
            <div class="camp-inv-slot" title="Areas Cleared"><span>${icon('map', 'svg-ico-sm')}</span><b>${state.clearedZones.length}/30</b><small>Areas</small></div>
            <div class="camp-inv-slot is-gold" title="Horns of Binding"><span>${icon('sparkles', 'svg-ico-sm')}</span><b>${state.horns}</b><small>Horns</small></div>
            <div class="camp-inv-slot is-gold" title="Golden Horns"><span>${icon('crown', 'svg-ico-sm')}</span><b>${state.goldenHorns}</b><small>G. Horns</small></div>
            <div class="camp-inv-slot" title="Shades"><span>${icon('blood', 'svg-ico-sm')}</span><b>${state.shades}</b><small>Shades</small></div>
            <div class="camp-inv-slot is-red" title="Sanguine Shades"><span>${icon('flame', 'svg-ico-sm')}</span><b>${state.sanguineShades}</b><small>Sanguine</small></div>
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
    <div class="story-overlay-bar story-parch">
      <div class="story-bust-wrap">
        <img src="${portrait}" class="story-portrait" alt="${speakerName}" />
      </div>
      <div class="story-copy">
        <div class="story-speaker">${speakerName}</div>
        <div class="story-text">${line.text}</div>
        <div class="story-actions">
          <button class="gbtn gbtn-iron gbtn-sm" id="btn-story-skip">Skip</button>
          <button class="gbtn gbtn-gold gbtn-sm" id="btn-story-next">${sq.idx + 1 >= sq.lines.length ? 'Begin' : 'Next'}</button>
        </div>
      </div>
    </div>
  `;
}

function renderCaptureModal() {
  const offer = uiState.captureOffer;
  if (!offer) return '';
  const tpl = TEMPLATE_BY_ID[offer.templateId];
  const rarMeta = RARITY_META[tpl.rarity] || RARITY_META.common;
  const basePct = Math.round((rarMeta.captureBase ?? 0.35) * 100);
  return `
    <div class="modal-backdrop">
      <div class="capture-card-modal">
        <div class="capture-banner">
          <span class="capture-kicker">BLOOD BINDING</span>
          <h2 class="capture-title">${tpl.name}</h2>
        </div>
        <div class="capture-stage">
          <span class="ft-seal capture-seal" style="--ft-c:${rarMeta.color}">${rarMeta.short}</span>
          <img src="${tpl.img}" alt="${tpl.name}" class="capture-fig" />
          <div class="capture-meta">${rarMeta.label} · ${tpl.race} · ${tpl.role}</div>
        </div>
        <div class="capture-odds-wrap">
          <div class="capture-odds-head">
            <span>Bind Chance (Horn)</span>
            <strong>${basePct}%</strong>
          </div>
          <div class="capture-odds-bar"><i style="width:${basePct}%"></i></div>
        </div>
        <div class="capture-btns">
          <button class="gbtn gbtn-gold capture-horn-btn" id="btn-cap-horn" ${state.horns < 1 ? 'disabled' : ''}>
            ${icon('sparkles', 'svg-ico-sm')} HORN · ${basePct}% <span class="cap-cnt">${state.horns}</span>
          </button>
          <button class="gbtn gbtn-crimson capture-horn-btn" id="btn-cap-gold" ${state.goldenHorns < 1 ? 'disabled' : ''}>
            ${icon('crown', 'svg-ico-sm')} GOLD HORN · 100% <span class="cap-cnt">${state.goldenHorns}</span>
          </button>
          <button class="gbtn gbtn-iron gbtn-sm" id="btn-cap-skip">Release</button>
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

  const menuSubTitles = {
    hub: 'Command Hub',
    brigade: 'Brigade & Formations',
    pacts: 'Pact Summoning Shrine',
    evolution: 'Evolution Altar',
    blood_brothers: 'Blood Brothers Ritual',
    empower: 'Crystal Empowerment',
    train: 'Merge XP Training',
    skills: 'Warlord Skills',
    camp: 'Warlord Lore & Camp',
  };

  const sheetTitles = {
    menu: menuSubTitles[uiState.menuView || 'hub'] || 'Command Hub',
    map: 'World of Arnashia',
    battle: 'Coliseum & Battle Simulator',
    event: 'Abyssal Rift Raid Event',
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

    const showMenuBack = uiState.sheet === 'menu' && (uiState.menuView || 'hub') !== 'hub';

    sheetHtml = `
      <div class="sheet-backdrop" id="sheet-backdrop">
        <div class="sheet-window">
          <div class="sheet-header bb-banner">
            ${
              showMenuBack
                ? `<button class="bb-sq-btn" id="btn-menu-back" title="Back to menu">${icon('arrowLeft', 'svg-ico-sm')}</button>`
                : `<button class="bb-sq-btn" data-close-sheet-home="1" title="Return to map">${icon('home', 'svg-ico-sm')}</button>`
            }
            <h2 class="sheet-title">${sheetTitles[uiState.sheet]}</h2>
            <button class="bb-x-btn" id="btn-close-sheet" title="Close" aria-label="Close"></button>
          </div>
          <div class="sheet-body" id="sheet-body">${body}</div>
        </div>
      </div>
    `;
  }

  const anyBrigadeDamaged = activeInsts.some((inst) => {
    if (!inst || inst.currentHp === null) return false;
    return inst.currentHp < computeFamiliarStats(inst).hp;
  });
  const needsHeal = state.energy < state.maxEnergy || anyBrigadeDamaged;

  const inspectInst = uiState.inspectUid ? state.roster.find((f) => f.uid === uiState.inspectUid) : null;

  if (isoController) {
    isoController.destroy();
    isoController = null;
  }

  const sceneBg = zone?.bg || realm?.bg || './art/bg/road01.webp';

  if (uiState.showHomeLanding && !uiState.sheet) {
    const freeDraws = state.freePactDraws || 0;
    const pactCount = freeDraws > 0 ? freeDraws : (state.pactMarks || 0);
    const evoCount = countEvolvablePairs();
    const morale = Math.max(0, Math.min(3, state.morale ?? 3));
    const rarMeta = RARITY_META[wlTpl.rarity] || RARITY_META.warlord;

    // Detailed Blood-Brothers-style inline SVG icons
    const svgXpMedal = `
      <svg class="bbr-ico-svg" viewBox="0 0 36 36" aria-hidden="true">
        <defs>
          <linearGradient id="xpHex" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#3a527a"/>
            <stop offset="50%" stop-color="#17243b"/>
            <stop offset="100%" stop-color="#0b101b"/>
          </linearGradient>
          <linearGradient id="xpRim" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#dce8f7"/>
            <stop offset="50%" stop-color="#6b82a3"/>
            <stop offset="100%" stop-color="#2a384f"/>
          </linearGradient>
        </defs>
        <polygon points="18,2 32,10 32,26 18,34 4,26 4,10" fill="url(#xpRim)" stroke="#080a0f" stroke-width="2"/>
        <polygon points="18,5 29,11.5 29,24.5 18,31 7,24.5 7,11.5" fill="url(#xpHex)" stroke="#0d1524" stroke-width="1"/>
        <text x="18" y="22.5" text-anchor="middle" font-family="Cinzel, Alegreya SC, Georgia, serif" font-weight="900" font-size="13" fill="#e6f0ff" stroke="#08101f" stroke-width="0.6">XP</text>
      </svg>`;

    const svgBolt = `
      <svg class="bbr-ico-svg" viewBox="0 0 36 36" aria-hidden="true">
        <defs>
          <linearGradient id="enGrad" x1="0" y1="0" x2="0.6" y2="1">
            <stop offset="0%" stop-color="#fff8b0"/>
            <stop offset="48%" stop-color="#f5c928"/>
            <stop offset="100%" stop-color="#a66f04"/>
          </linearGradient>
        </defs>
        <path d="M21 2 L7 20 H16 L13 34 L29 14 H19 Z" fill="url(#enGrad)" stroke="#1b1204" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M19.5 6.5 L11 18 H17.2 L16.2 26.5" fill="none" stroke="rgba(255,255,230,0.7)" stroke-width="1.3" stroke-linecap="round"/>
      </svg>`;

    const svgFlame = `
      <svg class="bbr-ico-svg" viewBox="0 0 36 36" aria-hidden="true">
        <defs>
          <radialGradient id="flOuter" cx="50%" cy="68%" r="55%">
            <stop offset="0%" stop-color="#fff07a"/>
            <stop offset="45%" stop-color="#ff6b14"/>
            <stop offset="85%" stop-color="#b81d0a"/>
            <stop offset="100%" stop-color="#4a0602"/>
          </radialGradient>
        </defs>
        <path d="M19 3 C20 10 27 12 29 20 C31 28 24 33 18 33 C11 33 6 27 8 20 C9 15 12 13 12 10 C15 12 15 15 15 16 C16 11 15 6 19 3 Z" fill="url(#flOuter)" stroke="#1a0603" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M18 15 C21 19 23 22 22.5 26 C22 29.5 19.8 31 18 31 C15.8 31 13.5 29 13.5 25.5 C13.5 22 16 19.5 18 15 Z" fill="#ffe066" opacity="0.9"/>
        <ellipse cx="18" cy="27.5" rx="2.6" ry="3.2" fill="#fffbe0"/>
      </svg>`;

    // Engraved dark silhouette watermarks inside the 4 crimson buttons
    const wmResume = `<svg class="bbr-btn-wm" viewBox="0 0 60 44" aria-hidden="true"><path d="M14 40 L26 8 L38 40 M20 28 H32" fill="none" stroke="#1d0201" stroke-width="5" stroke-linecap="round"/><circle cx="26" cy="8" r="4" fill="#1d0201"/></svg>`;
    const wmCoffin = `<svg class="bbr-btn-wm" viewBox="0 0 60 48" aria-hidden="true"><polygon points="18,4 32,4 40,16 32,44 18,44 10,16" fill="#220201" stroke="#3c0805" stroke-width="2"/><polygon points="20,8 30,8 36,17 30,40 20,40 14,17" fill="none" stroke="#120100" stroke-width="1.8"/><path d="M25 13 V33 M19 20 H31" stroke="#3c0805" stroke-width="2.2"/></svg>`;
    const wmCircle = `<svg class="bbr-btn-wm" viewBox="0 0 60 48" aria-hidden="true"><circle cx="24" cy="24" r="17" fill="none" stroke="#220201" stroke-width="3.2"/><polygon points="24,9 37,32 11,32" fill="none" stroke="#220201" stroke-width="2.2"/><circle cx="24" cy="24" r="5" fill="#220201"/></svg>`;
    const wmMore = `<svg class="bbr-btn-wm" viewBox="0 0 60 44" aria-hidden="true"><rect x="10" y="7" width="8" height="8" rx="1" fill="#220201"/><rect x="22" y="7" width="8" height="8" rx="1" fill="#220201"/><rect x="34" y="7" width="8" height="8" rx="1" fill="#220201"/><rect x="10" y="19" width="8" height="8" rx="1" fill="#220201"/><rect x="22" y="19" width="8" height="8" rx="1" fill="#220201"/><rect x="34" y="19" width="8" height="8" rx="1" fill="#220201"/><rect x="10" y="31" width="8" height="8" rx="1" fill="#220201"/><rect x="22" y="31" width="8" height="8" rx="1" fill="#220201"/><rect x="34" y="31" width="8" height="8" rx="1" fill="#220201"/></svg>`;

    rootEl.innerHTML = `
      <div class="cabinet-backdrop">
        <div class="cabinet-bg-fill" style="background-image:url('${sceneBg}')"></div>
        <div class="game-cabinet bbr-home-cabinet">
          <header class="sheet-header bb-banner bbr-home-hdr">
            <span style="width:38px"></span>
            <h2 class="sheet-title bbr-home-title">HOME</h2>
            <button class="bb-sq-btn" id="btn-home-sfx" title="Toggle Sound">${sfx.muted ? icon('soundOff', 'svg-ico-sm') : icon('soundOn', 'svg-ico-sm')}</button>
          </header>

          <div class="bbr-stage bbr-home-stage">
            <div class="bbr-home-cols">
              <div class="bbr-home-hero" data-inspect-uid="${wl.uid}">
                <div class="bbr-oval-pad">
                  <img src="${wlTpl.img}" alt="${wlTpl.name}" class="bbr-home-fig" />
                </div>
                <span class="bbr-home-orb" style="--orb-c:${rarMeta.color}">WL</span>
                <div class="bbr-home-stars">★★★★</div>
              </div>

              <div class="bbr-home-right">
                <div class="bbr-profile-box">
                  <div class="bbr-prof-kicker">Profile</div>
                  <div class="bbr-prof-plate">${wlTpl.shortName}</div>
                  <div class="bbr-prof-lv">Level: <strong>${wl.level}</strong></div>

                  <div class="bbr-prof-stat">
                    ${svgXpMedal}
                    <div class="bbr-prof-meter">
                      <span class="bbr-prof-val">${wl.xp.toLocaleString()}/${xpNeed.toLocaleString()}</span>
                      <div class="bbr-prof-bar"><i class="is-xp" style="width:${xpPct}%"></i></div>
                    </div>
                  </div>

                  <div class="bbr-prof-stat">
                    ${svgBolt}
                    <div class="bbr-prof-meter">
                      <span class="bbr-prof-val">${state.energy}/${state.maxEnergy}</span>
                      <div class="bbr-prof-bar"><i class="is-en" style="width:${enPct}%"></i></div>
                      <span class="bbr-prof-sub">${state.energy >= state.maxEnergy ? 'Full recover [00:00]' : 'Recovering…'}</span>
                    </div>
                  </div>

                  <div class="bbr-prof-stat">
                    ${svgFlame}
                    <div class="bbr-prof-meter">
                      <div class="bbr-morale-pips">
                        ${[0, 1, 2].map((i) => `<i class="${i < morale ? 'lit' : ''}"></i>`).join('')}
                      </div>
                      <span class="bbr-prof-sub">${morale >= 3 ? 'Full recover [00:00]' : `${morale}/3 morale`}</span>
                    </div>
                  </div>
                </div>

                <div class="bbr-home-stack">
                  <button class="bbr-home-btn" data-home-action="resume">
                    ${wmResume}<span>Resume</span>
                  </button>
                  <button class="bbr-home-btn" data-home-action="pacts">
                    ${wmCoffin}<span>Forge Pact</span>${pactCount > 0 ? `<b class="bbr-home-badge">${pactCount}</b>` : ''}
                  </button>
                  <button class="bbr-home-btn" data-home-action="rituals">
                    ${wmCircle}<span>Blood Brothers</span>${evoCount > 0 ? `<b class="bbr-home-badge">${evoCount}</b>` : ''}
                  </button>
                  <button class="bbr-home-btn" data-home-action="more">
                    ${wmMore}<span>More</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div class="bbr-home-footer">
            <button class="bbr-evo-peek" data-home-action="rituals" title="Evolution">
              <span class="bbr-evo-peek-lbl">Evolution</span>
              <svg viewBox="0 0 88 38" class="bbr-evo-peek-svg" aria-hidden="true">
                <line x1="20" y1="24" x2="62" y2="14" stroke="#e8dcc8" stroke-width="1.5" opacity="0.8"/>
                <ellipse cx="22" cy="25" rx="14" ry="5" fill="#1b0504" stroke="#d8c8b0" stroke-width="1.4"/>
                <ellipse cx="62" cy="14" rx="12" ry="4" fill="#1b0504" stroke="#d8c8b0" stroke-width="1.4"/>
                <ellipse cx="22" cy="19" rx="5" ry="9" fill="#0d0403" opacity="0.9"/>
                <ellipse cx="62" cy="9" rx="4" ry="7" fill="#0d0403" opacity="0.9"/>
              </svg>
              ${evoCount > 0 ? `<b class="bbr-home-badge bbr-evo-badge">${evoCount}</b>` : ''}
            </button>
            <button class="bbr-home-tab" data-home-action="info">${icon('scroll', 'svg-ico-sm')} Info</button>
            <button class="bbr-home-tab" data-home-action="wagon">${icon('shield', 'svg-ico-sm')} Band</button>
            <button class="bbr-home-tab" data-home-action="resume">${icon('map', 'svg-ico-sm')} Board</button>
          </div>
          <div class="bbr-wordmark-bar">BLOOD BROTHERS</div>
        </div>
        ${inspectInst ? renderFamiliarInspectorModal(inspectInst) : ''}
      </div>
    `;
    bindEvents();
    return;
  }

  rootEl.innerHTML = `
    <div class="cabinet-backdrop">
      <div class="cabinet-bg-fill" style="background-image:url('${sceneBg}')"></div>
      <div class="game-cabinet">
        <header class="bb-hud-top">
          <div class="hud-action-col">
            <button class="hud-circle-btn" id="btn-open-home" title="Warlord Camp &amp; Lore">${icon('home')}</button>
            <span class="hud-micro-lbl">CAMP</span>
          </div>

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

          <div class="hud-action-col">
            <button class="hud-circle-btn ${needsHeal ? 'needs-heal' : ''}" id="btn-quick-camp" title="Camp Heal: Restore Full Brigade HP &amp; Refill Energy">${icon('heal')}</button>
            <span class="hud-micro-lbl ${needsHeal ? 'lbl-heal-glow' : ''}">HEAL</span>
          </div>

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
      if (uiState.sheet === 'menu') {
        uiState.menuView = 'hub';
      } else if (uiState.sheet === 'map') {
        uiState.mapSelectedRealm = state.activeRealmIdx;
        uiState.mapSelectedZone = state.activeZoneIdx;
        uiState.mapWorldMode = false;
      }
      uiState.selectedBrigadeSlot = null;
      render();
      const sb = rootEl.querySelector('#sheet-body');
      if (sb) sb.scrollTop = 0;
    });
  });

  rootEl.querySelector('#btn-menu-back')?.addEventListener('click', () => {
    uiState.menuView = 'hub';
    uiState.selectedBrigadeSlot = null;
    sfx.step();
    render();
    const sb = rootEl.querySelector('#sheet-body');
    if (sb) sb.scrollTop = 0;
  });

  rootEl.querySelectorAll('#btn-close-sheet, [data-close-sheet-home]').forEach((b) => b.addEventListener('click', () => {
    uiState.sheet = null;
    uiState.selectedBrigadeSlot = null;
    render();
  }));
  rootEl.querySelector('#sheet-backdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'sheet-backdrop') {
      uiState.sheet = null;
      render();
    }
  });

  // World Map & Region Stage Node Controls
  rootEl.querySelector('#btn-toggle-world-map')?.addEventListener('click', () => {
    uiState.mapWorldMode = !uiState.mapWorldMode;
    sfx.step();
    render();
  });
  rootEl.querySelectorAll('[data-pick-map-realm]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const rIdx = Number(btn.dataset.pickMapRealm);
      uiState.mapSelectedRealm = rIdx;
      uiState.mapWorldMode = false;
      // Pick active zone if current realm, else first uncleared unlocked zone or 0
      if (rIdx === state.activeRealmIdx) {
        uiState.mapSelectedZone = state.activeZoneIdx;
      } else {
        const r = REALMS[rIdx];
        const firstUncleared = r.zones.findIndex((z) => !state.clearedZones.includes(z.id));
        uiState.mapSelectedZone = firstUncleared >= 0 ? firstUncleared : 0;
      }
      sfx.step();
      render();
    });
  });
  rootEl.querySelectorAll('[data-select-stage]').forEach((btn) => {
    btn.addEventListener('click', () => {
      uiState.mapSelectedZone = Number(btn.dataset.selectStage);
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

  // HOME Landing actions (r01.jpg)
  rootEl.querySelector('#btn-home-sfx')?.addEventListener('click', () => {
    sfx.muted = !sfx.muted;
    render();
  });
  rootEl.querySelectorAll('[data-home-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const act = btn.dataset.homeAction;
      sfx.step();
      uiState.showHomeLanding = false;
      if (act === 'resume') {
        uiState.sheet = null;
      } else if (act === 'pacts') {
        uiState.sheet = 'menu';
        uiState.menuView = 'pacts';
      } else if (act === 'rituals') {
        uiState.sheet = 'menu';
        uiState.menuView = 'evolution';
        uiState.ritualMode = 'evolution';
      } else if (act === 'more') {
        uiState.sheet = 'menu';
        uiState.menuView = 'hub';
      } else if (act === 'info') {
        uiState.sheet = 'home';
      } else if (act === 'wagon') {
        uiState.sheet = 'menu';
        uiState.menuView = 'brigade';
      }
      render();
    });
  });

  // Icon-Tile Menu Hub (3x3 parchment menu)
  rootEl.querySelectorAll('[data-menu-tile]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tileId = btn.dataset.menuTile;
      if (tileId === 'landing') {
        uiState.sheet = null;
        uiState.showHomeLanding = true;
        sfx.step();
        render();
        return;
      }
      uiState.menuView = tileId;
      if (['evolution', 'blood_brothers', 'empower', 'train'].includes(tileId)) {
        uiState.ritualMode = tileId;
      }
      uiState.selectedBrigadeSlot = null;
      sfx.step();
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
  rootEl.querySelectorAll('[data-inspect-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [action, uid] = btn.dataset.inspectAction.split(':');
      uiState.inspectUid = null;
      uiState.sheet = 'menu';
      uiState.menuView = action;
      if (action === 'evolution') {
        uiState.ritualMode = 'evolution';
        uiState.evoSpawnUid = uid;
        uiState.evoSeedUid = null;
      } else if (action === 'blood_brothers') {
        uiState.ritualMode = 'blood_brothers';
        uiState.bbMasterUid = uid;
        uiState.bbSacrificeUids = uiState.bbSacrificeUids.filter((id) => id !== uid);
      } else if (action === 'empower') {
        uiState.ritualMode = 'empower';
        uiState.empUid = uid;
      } else if (action === 'train') {
        uiState.ritualMode = 'train';
      }
      sfx.step();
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
  rootEl.querySelectorAll('[data-cycle-formation]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const unlocked = state.unlockedFormations.length ? state.unlockedFormations : ['skein_5'];
      const curIdx = Math.max(0, unlocked.indexOf(state.formationId));
      const delta = Number(btn.dataset.cycleFormation);
      state.formationId = unlocked[(curIdx + delta + unlocked.length) % unlocked.length];
      saveGame(state);
      sfx.step();
      showToast(`Formation: ${FORMATIONS_BY_ID[state.formationId].name}`);
      render();
    });
  });
  rootEl.querySelector('#btn-brigade-auto')?.addEventListener('click', () => {
    const others = state.roster
      .filter((f) => f.uid !== state.warlordUid)
      .sort((a, b) => computePower(b) - computePower(a))
      .slice(0, 4)
      .map((f) => f.uid);
    state.brigade = [others[0] || null, others[1] || null, state.warlordUid, others[2] || null, others[3] || null];
    uiState.selectedBrigadeSlot = null;
    saveGame(state);
    sfx.buff();
    showToast('Auto-assigned strongest Brigade!');
    render();
  });
  rootEl.querySelector('#btn-toggle-vault')?.addEventListener('click', () => {
    uiState.showBrigadeVault = !uiState.showBrigadeVault;
    if (!uiState.showBrigadeVault) uiState.selectedBrigadeSlot = null;
    render();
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
      if (uiState.sheet === 'menu' && uiState.menuView === 'brigade') {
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
      } else if (uiState.sheet === 'menu' && uiState.menuView === 'evolution') {
        if (!uiState.evoSpawnUid) {
          uiState.evoSpawnUid = uid;
          uiState.evoSeedUid = null;
        } else if (uid !== uiState.evoSpawnUid) {
          uiState.evoSeedUid = uid;
        }
        render();
      } else if (uiState.sheet === 'menu' && uiState.menuView === 'blood_brothers') {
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
      const m = btn.dataset.ritualMode;
      uiState.ritualMode = m;
      uiState.menuView = m;
      sfx.step();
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
    const spawnBefore = state.roster.find((f) => f.uid === uiState.evoSpawnUid);
    const seedInst = state.roster.find((f) => f.uid === uiState.evoSeedUid);
    const beforeSnap = spawnBefore ? JSON.parse(JSON.stringify(spawnBefore)) : null;
    const seedSnap = seedInst ? JSON.parse(JSON.stringify(seedInst)) : null;
    const res = performEvolution(state, uiState.evoSpawnUid, uiState.evoSeedUid);
    if (!res.ok) return showToast(res.error);
    uiState.evoSpawnUid = null;
    uiState.evoSeedUid = null;
    playEvoCeremony({ before: beforeSnap, seed: seedSnap, after: res.result, isPE: res.preview.isMaxSeed }).then(() => {
      uiState.evoSpawnUid = res.result.uid;
      render();
    });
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
  rootEl.querySelectorAll('[data-emp-stage]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [stat, deltaStr] = btn.dataset.empStage.split(':');
      const delta = Number(deltaStr);
      const uid = uiState.empUid || state.roster[0].uid;
      const target = state.roster.find((f) => f.uid === uid);
      if (!target) return;
      uiState.empStaged = uiState.empStaged || {};
      const cur = target.crystals?.[stat] || 0;
      const avail = state.crystals?.[stat] || 0;
      const next = Math.max(0, Math.min(avail, 100 - cur, (uiState.empStaged[stat] || 0) + delta));
      uiState.empStaged[stat] = next;
      sfx.step();
      render();
    });
  });
  rootEl.querySelector('#btn-emp-clear')?.addEventListener('click', () => {
    uiState.empStaged = {};
    render();
  });
  rootEl.querySelector('#btn-emp-confirm')?.addEventListener('click', () => {
    const uid = uiState.empUid || state.roster[0].uid;
    const staged = uiState.empStaged || {};
    const gains = [];
    for (const [stat, amt] of Object.entries(staged)) {
      if (!amt || amt <= 0) continue;
      const res = empowerFamiliar(state, uid, stat, amt);
      if (res.ok && res.applied > 0) gains.push(`+${res.applied * 10} ${stat.toUpperCase()}`);
    }
    uiState.empStaged = {};
    if (gains.length > 0) {
      sfx.ritual();
      showToast(`Empowered ${gains.join(' · ')}!`);
    }
    render();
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

  // Pacts: Cemetery banners -> Pact Detail -> Animated Coffin Reveal
  rootEl.querySelectorAll('[data-open-pact]').forEach((btn) => {
    btn.addEventListener('click', () => {
      uiState.selectedPactId = btn.dataset.openPact;
      sfx.step();
      render();
      const sb = rootEl.querySelector('#sheet-body');
      if (sb) sb.scrollTop = 0;
    });
  });
  rootEl.querySelector('#btn-pact-back')?.addEventListener('click', () => {
    uiState.selectedPactId = null;
    sfx.step();
    render();
  });
  rootEl.querySelectorAll('[data-draw-free-pact]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cnt = Number(btn.dataset.drawFreePact || 1);
      const res = drawPact(state, 'blood', cnt, true);
      if (!res.ok) return showToast(res.error);
      uiState.pactReveal = res.drawn;
      playPactCeremony(res.drawn, () => {
        if ((state.freePactDraws || 0) <= 0) uiState.selectedPactId = null;
        const best = res.drawn.reduce((a, b) =>
          RARITY_ORDER.indexOf(TEMPLATE_BY_ID[b.templateId].rarity) > RARITY_ORDER.indexOf(TEMPLATE_BY_ID[a.templateId].rarity) ? b : a
        );
        showToast(`Free Blood Pact! Bound ${getDisplayName(best)}!`);
        render();
      });
    });
  });
  rootEl.querySelectorAll('[data-draw-pact]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [tier, cnt] = btn.dataset.drawPact.split(':');
      const res = drawPact(state, tier, Number(cnt), false);
      if (!res.ok) return showToast(res.error);
      uiState.pactReveal = res.drawn;
      playPactCeremony(res.drawn, () => {
        const best = res.drawn.reduce((a, b) =>
          RARITY_ORDER.indexOf(TEMPLATE_BY_ID[b.templateId].rarity) > RARITY_ORDER.indexOf(TEMPLATE_BY_ID[a.templateId].rarity) ? b : a
        );
        showToast(`Summoned ${res.drawn.length}! Highlight: ${getDisplayName(best)}`);
        render();
      });
    });
  });
  rootEl.querySelector('#btn-clear-reveal')?.addEventListener('click', () => {
    uiState.pactReveal = null;
    render();
  });

  // Raid Event Hub & Milestones
  rootEl.querySelectorAll('[data-raid-atk]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [raidId, mode] = btn.dataset.raidAtk.split(':');
      startRaidBattle(raidId, mode === 'allout');
    });
  });
  rootEl.querySelectorAll('[data-claim-raid-ms]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const msId = btn.dataset.claimRaidMs;
      const ms = RAID_EVENT_MILESTONES.find((m) => m.id === msId);
      if (!ms || state.claimedRaidMilestones.includes(msId)) return;
      if ((state.raidEventPoints || 0) < ms.points) return;
      state.claimedRaidMilestones.push(msId);
      const res = claimRewardBundle(state, ms.rewards);
      sfx.victory();
      showToast(`Claimed ${ms.title}! ${res.summary}`);
      render();
    });
  });

  // Coliseum Ladder & Deck-Style Simulator
  rootEl.querySelectorAll('[data-pvp-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      uiState.pvpMode = btn.dataset.pvpMode;
      render();
    });
  });
  rootEl.querySelectorAll('[data-coliseum-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      uiState.coliseumLeagueFilter = btn.dataset.coliseumFilter;
      sfx.step();
      render();
    });
  });
  rootEl.querySelector('#btn-scout-rivals')?.addEventListener('click', () => {
    uiState.rivalScoutSeed = (uiState.rivalScoutSeed || 0) + 1;
    uiState.rivalPick = 0;
    sfx.step();
    render();
  });
  rootEl.querySelectorAll('[data-pick-rival]').forEach((btn) => {
    btn.addEventListener('click', () => {
      uiState.rivalPick = Number(btn.dataset.pickRival) || 0;
      sfx.step();
      render();
    });
  });
  rootEl.querySelector('#btn-toggle-chests')?.addEventListener('click', () => {
    uiState.showChestTrack = !uiState.showChestTrack;
    sfx.step();
    render();
  });
  rootEl.querySelectorAll('[data-claim-league-chest]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const chestId = btn.dataset.claimLeagueChest;
      const lg = COLISEUM_LEAGUES.find((l) => l.promotionChest.id === chestId);
      if (!lg || state.claimedLeagueChests.includes(chestId)) return;
      if ((state.trophies || 0) < lg.promotionChest.claimAtTrophies) return;
      state.claimedLeagueChests.push(chestId);
      const res = claimRewardBundle(state, lg.promotionChest.rewards);
      sfx.victory();
      showToast(`Opened ${lg.promotionChest.name}! ${res.summary}`);
      render();
    });
  });
  rootEl.querySelectorAll('[data-duel-rival]').forEach((btn) => {
    btn.addEventListener('click', () => startColiseumDuel(btn.dataset.duelRival));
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
  if (state.energy < cost) return showToast(`Need ${cost} Energy. Tap the HEAL button at top-right!`);
  state.energy -= cost;
  healAllFamiliars(state);

  const raidIdx = RAID_BOSSES.findIndex((r) => r.id === raidId);
  const raidDef = RAID_BOSSES[raidIdx];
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

      const dmgPts = Math.max(150, Math.round(res.totalPlayerDamage / 80));
      let killPts = 0;

      if (remHp <= 0) {
        killPts = 1000 + Math.max(0, raidIdx) * 1000;
        state.raidEventPoints = (state.raidEventPoints || 0) + dmgPts + killPts;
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
        showToast(`BOSS SLAIN! +${(dmgPts + killPts).toLocaleString()} Event Pts · Mythic ${getDisplayName(drop)}!`);
      } else {
        state.raidEventPoints = (state.raidEventPoints || 0) + dmgPts;
        showToast(`Dealt ${res.totalPlayerDamage.toLocaleString()} dmg · +${dmgPts.toLocaleString()} Event Pts!`);
      }
      saveGame(state);
    }
  );
}

function startColiseumDuel(rivalId) {
  const rival = COLISEUM_RIVALS.find((r) => r.id === rivalId);
  if (!rival) return;
  const lg = COLISEUM_LEAGUES[rival.leagueIdx] || COLISEUM_LEAGUES[0];
  healAllFamiliars(state);

  launchBattle(
    {
      playerUnits: getBrigadeInstances(state).map((f) => (f ? toBattleUnit(f) : null)),
      playerFormationId: state.formationId,
      enemyUnits: buildPvpRivalBrigade(rival),
      enemyFormationId: rival.formation,
      bg: lg.bg,
      title: `Coliseum — vs ${rival.playerName}`,
      titleBonus: getTitleBonus(state),
    },
    (res) => {
      if (res.winner === 'player') {
        const oldLeague = getLeagueForTrophies(state.trophies || 0);
        state.pvpWins = (state.pvpWins || 0) + 1;
        state.trophies = (state.trophies || 0) + rival.winTrophies;
        state.bloodCoins += rival.rewardCoins;
        state.gold += rival.rewardGold;
        const newLeague = getLeagueForTrophies(state.trophies);
        state.pvpRankIdx = newLeague.leagueIdx;
        if (newLeague.leagueIdx > oldLeague.leagueIdx) {
          sfx.victory();
          showToast(`PROMOTED TO ${newLeague.name.toUpperCase()}! +${rival.winTrophies} BP & New Chest!`);
        } else {
          showToast(`Coliseum Victory! +${rival.winTrophies} BP · +${rival.rewardCoins} Blood Coins!`);
        }
      } else {
        showToast(`Defeated by ${rival.playerName}! Upgrade your Brigade or switch Formation.`);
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
