// Authentic Blood Brothers Diorama Battle Stage & 60fps Canvas 2D VFX Engine
// Clean freestanding miniature figurines on classic painterly battle roads/caverns (no boxy card clutter!),
// boss entrance sequence, dynamic camera zoom-pulse & spotlight, arcing Canvas 2D projectiles with trails,
// dash afterimages & speed-lines, impact cracks & hit-stop, live multi-hit combo counter,
// bold serif damage popups, and dramatic end-of-battle parchment seal banner.

import { sfx } from './sfx.js';

export class BattleStagePlayer {
  constructor(mountEl, battleResult, onComplete) {
    this.mountEl = mountEl;
    this.battle = battleResult;
    this.onComplete = onComplete;
    this.speed = 1;
    this.skipped = false;
    this.destroyed = false;

    // 60fps Canvas 2D VFX pools
    this.particles = [];
    this.slashes = [];
    this.bolts = [];
    this.rings = [];
    this.shockwaves = [];
    this.beams = [];
    this.projectiles = [];
    this.cracks = [];
    this.speedLines = [];

    this.unitEls = new Map();
    this.unitState = new Map();
    this.rafId = null;
    this.lastTime = 0;
    this._arcFlip = 1;

    // Combat choreography state
    this.activeSkillFocus = false;
    this.activeComboOwner = null;
    this.comboCount = 0;
    this.comboDamage = 0;
    this.comboHideTimer = null;
    this._justDashedUid = null;

    this.renderShell();
    this.setupCanvas();
    this.startLoop();
    this.playTimeline();
  }

  destroy() {
    this.destroyed = true;
    this.skipped = true;
    this.flushProjectiles();
    if (this.comboHideTimer) clearTimeout(this.comboHideTimer);
    if (this._onResize) window.removeEventListener('resize', this._onResize);
    if (this.rafId) cancelAnimationFrame(this.rafId);
  }

  flushProjectiles() {
    while (this.projectiles.length > 0) {
      const p = this.projectiles.pop();
      if (p && typeof p.onArrive === 'function') p.onArrive();
    }
  }

  delay(ms) {
    if (this.skipped || this.destroyed) return Promise.resolve();
    const scaled = Math.max(22, Math.round(ms / this.speed));
    return new Promise((resolve) => setTimeout(resolve, scaled));
  }

  renderShell() {
    const init = this.battle.initial;
    const isRaid = init.isRaid;

    const renderUnit = (u, side) => {
      if (!u) return `<div class="diorama-slot empty"></div>`;
      this.unitState.set(u.uid, { ...u });
      const pct = Math.max(0, Math.min(100, Math.round((u.hp / u.maxHp) * 100)));
      const depthClass = side === 'enemy' ? `enemy-row-${u.row}` : `player-row-${u.row}`;
      const bossEnterClass = u.isRaidBoss ? 'boss-pre-enter' : '';

      const shortLbl = (u.shortName || u.name || '').split(',')[0].slice(0, 14);
      return `
        <div class="diorama-slot ${depthClass} ${u.isRaidBoss ? 'diorama-boss-slot' : ''}" data-uid="${u.uid}">
          <div class="diorama-unit ${bossEnterClass}" id="unit-${u.uid}">
            <div class="unit-status-badges" id="badges-${u.uid}"></div>
            <div class="diorama-sprite-wrap">
              <img class="diorama-sprite" src="${u.img}" alt="${u.name}" draggable="false" />
              <div class="unit-ward-overlay" id="ward-${u.uid}"></div>
            </div>
            ${u.isWarlord ? '<div class="warlord-stamp">warlord</div>' : ''}
            <div class="unit-mini-name">${shortLbl}</div>
            <div class="classic-hp-track ${u.isRaidBoss ? 'boss-hp-track' : ''}">
              <div class="classic-hp-fill" id="hpfill-${u.uid}" style="width:${pct}%"></div>
              <span class="${u.isRaidBoss ? 'boss-hp-txt' : 'unit-hp-txt'}" id="hptxt-${u.uid}">${u.hp.toLocaleString()}${u.isRaidBoss ? ` / ${u.maxHp.toLocaleString()}` : ''}</span>
            </div>
          </div>
        </div>
      `;
    };

    const enemyHtml = isRaid
      ? `<div class="diorama-row enemy-row raid-row">${renderUnit(init.enemies[2] || init.enemies.find(Boolean), 'enemy')}</div>`
      : `<div class="diorama-row enemy-row">${init.enemies.map((u) => renderUnit(u, 'enemy')).join('')}</div>`;

    const playerHtml = `<div class="diorama-row player-row">${init.players.map((u) => renderUnit(u, 'player')).join('')}</div>`;

    this.mountEl.innerHTML = `
      <div class="battle-modal-backdrop">
        <div class="battle-cabinet-shell">
          <div class="battle-arena diorama-arena" id="battle-arena">
            <div class="arena-camera" id="arena-camera" style="background-image: url('${init.bg}')">
              <div class="arena-vignette"></div>
              <div class="arena-spotlight-dim" id="arena-spotlight-dim"></div>
              <div class="arena-crimson-flash" id="arena-crimson-flash"></div>

              <div class="afterimage-layer" id="afterimage-layer"></div>
              <canvas class="vfx-canvas" id="vfx-canvas"></canvas>
              <div class="float-layer" id="float-layer"></div>

              <div class="diorama-units-layer">
                ${enemyHtml}
                ${playerHtml}
              </div>
            </div>

            <header class="battle-overlay-bar">
              <div class="battle-title-group">
                <span class="battle-round-pill" id="battle-round-pill">${isRaid ? 'RAID BOSS' : 'OPENING'}</span>
                <span class="battle-form-pill">${init.playerFormation.name}${isRaid ? ' vs BOSS' : ` vs ${init.enemyFormation.name}`}</span>
              </div>
              <div class="battle-controls">
                <button class="btn-chip" id="btn-speed">1x</button>
                <button class="btn-chip" id="btn-mute">${sfx.muted ? 'Mute' : 'SFX'}</button>
                <button class="btn-chip btn-accent-gold" id="btn-skip">Skip</button>
              </div>
            </header>

            <div class="skill-ribbon-top" id="cutin-banner"></div>
            <div class="combo-badge-wrap" id="combo-badge"></div>
            <div class="battle-result-overlay hidden" id="battle-result-overlay"></div>
          </div>

          <div class="battle-footer">
            <div class="battle-log-live" id="battle-log-live">${init.title}${init.allOut ? ' · ALL-OUT 1.5x!' : ''}</div>
            <div class="battle-result-actions hidden" id="battle-result-actions"></div>
          </div>
        </div>
      </div>
    `;

    for (const uid of this.unitState.keys()) {
      const el = this.mountEl.querySelector(`#unit-${CSS.escape(uid)}`);
      if (el) this.unitEls.set(uid, el);
    }

    this.arenaEl = this.mountEl.querySelector('#battle-arena');
    this.cameraEl = this.mountEl.querySelector('#arena-camera');
    this.crimsonFlashEl = this.mountEl.querySelector('#arena-crimson-flash');
    this.afterimageLayer = this.mountEl.querySelector('#afterimage-layer');
    this.canvas = this.mountEl.querySelector('#vfx-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.floatLayer = this.mountEl.querySelector('#float-layer');
    this.cutinEl = this.mountEl.querySelector('#cutin-banner');
    this.comboEl = this.mountEl.querySelector('#combo-badge');
    this.resultOverlayEl = this.mountEl.querySelector('#battle-result-overlay');
    this.logEl = this.mountEl.querySelector('#battle-log-live');
    this.roundPill = this.mountEl.querySelector('#battle-round-pill');
    this.resultActionsEl = this.mountEl.querySelector('#battle-result-actions');

    this.mountEl.querySelector('#btn-speed').addEventListener('click', (e) => {
      this.speed = this.speed === 1 ? 2 : this.speed === 2 ? 3 : 1;
      e.currentTarget.textContent = `${this.speed}x`;
    });

    this.mountEl.querySelector('#btn-mute').addEventListener('click', (e) => {
      const muted = sfx.toggleMute();
      e.currentTarget.textContent = muted ? 'Mute' : 'SFX';
    });

    this.mountEl.querySelector('#btn-skip').addEventListener('click', () => {
      this.skipped = true;
      this.flushProjectiles();
      this.setSkillSpotlight(false);
      this.hideComboBadge(true);
      for (const el of this.unitEls.values()) {
        el.classList.remove('boss-pre-enter');
      }
    });
  }

  setupCanvas() {
    const resize = () => {
      if (!this.arenaEl || !this.canvas) return;
      // Measure unscaled outer arena container so camera zoom never skews logical canvas size
      const rect = this.arenaEl.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      this.canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.stageW = rect.width;
      this.stageH = rect.height;
    };
    resize();
    this._onResize = resize;
    window.addEventListener('resize', resize);

    // Subtle rising battlefield embers
    for (let i = 0; i < 20; i++) {
      this.particles.push({
        ambient: true,
        x: Math.random() * (this.stageW || 560),
        y: Math.random() * (this.stageH || 600),
        vx: (Math.random() - 0.5) * 10,
        vy: -10 - Math.random() * 18,
        size: 1.2 + Math.random() * 2,
        color: Math.random() > 0.4 ? '#f2cf7e' : '#e03c42',
        alpha: 0.22 + Math.random() * 0.38,
        life: 999,
        maxLife: 999,
      });
    }
  }

  // Maps DOM unit position into unscaled .arena-camera / canvas logical coordinates
  getUnitCenter(uid) {
    const el = this.unitEls.get(uid);
    const refEl = this.cameraEl || this.arenaEl;
    if (!el || !refEl) return { x: (this.stageW || 480) / 2, y: (this.stageH || 540) / 2 };
    const cRect = refEl.getBoundingClientRect();
    const uRect = el.getBoundingClientRect();
    const scaleX = cRect.width ? (this.stageW || cRect.width) / cRect.width : 1;
    const scaleY = cRect.height ? (this.stageH || cRect.height) / cRect.height : 1;
    return {
      x: (uRect.left - cRect.left + uRect.width / 2) * scaleX,
      y: (uRect.top - cRect.top + uRect.height * 0.46) * scaleY,
    };
  }

  // === BOSS ENTRANCE SEQUENCE ===
  triggerCrimsonFlash() {
    if (!this.crimsonFlashEl || this.skipped) return;
    this.crimsonFlashEl.classList.remove('active');
    void this.crimsonFlashEl.offsetWidth;
    this.crimsonFlashEl.classList.add('active');
  }

  async playBossEntrance() {
    const boss = this.battle.initial.enemies.find((u) => u && u.isRaidBoss);
    if (!boss) return;
    const bossEl = this.unitEls.get(boss.uid);
    if (!bossEl) return;

    if (this.skipped || this.destroyed) {
      bossEl.classList.remove('boss-pre-enter');
      return;
    }

    if (this.roundPill) this.roundPill.textContent = 'BOSS APPROACHES';
    if (this.logEl) this.logEl.textContent = `${boss.name} descends upon the battlefield!`;

    sfx.bossRoar();
    this.triggerCrimsonFlash();

    const dropDur = Math.max(220, Math.round(540 / this.speed));
    bossEl.classList.remove('boss-pre-enter');
    bossEl.animate(
      [
        {
          transform: 'translateY(-240px) scale(0.82)',
          opacity: 0,
          filter: 'brightness(2.2) drop-shadow(0 0 32px rgba(220, 38, 38, 0.95))',
        },
        {
          transform: 'translateY(-150px) scale(0.9)',
          opacity: 1,
          offset: 0.22,
        },
        {
          transform: 'translateY(12px) scale(1.07)',
          opacity: 1,
          filter: 'brightness(1.55) drop-shadow(0 0 38px rgba(239, 68, 68, 0.9))',
          offset: 0.62,
        },
        {
          transform: 'translateY(-5px) scale(0.99)',
          opacity: 1,
          offset: 0.82,
        },
        {
          transform: 'translateY(0px) scale(1)',
          opacity: 1,
          filter: 'none',
        },
      ],
      { duration: dropDur, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    );

    // Impact beat as the boss slams into the arena floor
    await this.delay(330);
    if (this.skipped || this.destroyed) return;

    const pos = this.getUnitCenter(boss.uid);
    const feetY = pos.y + 62;
    this.shakeArena(true);
    this.triggerCrimsonFlash();
    this.spawnGroundShockwave(pos.x, feetY, '#ef4444', 155, 0.56);
    this.spawnGroundShockwave(pos.x, feetY, '#fbbf24', 105, 0.44);
    this.spawnRing(pos.x, pos.y, '#dc2626', 118, 0.52);
    this.spawnImpactCracks(pos.x, feetY, '#f87171', 1.55);
    this.spawnParticles(pos.x, feetY, '#ef4444', 34, 260, 0.72, 110);
    this.spawnParticles(pos.x, feetY, '#fde047', 18, 220, 0.58, 40);

    await this.delay(340);
    if (this.roundPill && !this.skipped) this.roundPill.textContent = 'OPENING';
  }

  // === DYNAMIC CAMERA ZOOM-PULSE & SPOTLIGHT ===
  setSkillSpotlight(active, casterUid = null, targetUids = []) {
    this.activeSkillFocus = !!active;
    if (this.cameraEl) {
      this.cameraEl.classList.toggle('camera-zoom', !!active && !this.skipped);
    }
    if (this.arenaEl) {
      this.arenaEl.classList.toggle('spotlight-active', !!active && !this.skipped);
    }
    for (const [uid, el] of this.unitEls.entries()) {
      const isTarget = active && targetUids.includes(uid);
      el.classList.toggle('is-skill-target', isTarget);
      if (active && casterUid) {
        el.classList.toggle('is-acting', uid === casterUid);
      }
    }
  }

  markSpotlightTarget(uid) {
    if (!this.activeSkillFocus || !uid) return;
    const el = this.unitEls.get(uid);
    if (el) el.classList.add('is-skill-target');
  }

  // === LIVE MULTI-HIT COMBO COUNTER ===
  showComboBadge(count, totalDmg) {
    if (!this.comboEl || this.skipped || count < 2) return;
    if (this.comboHideTimer) clearTimeout(this.comboHideTimer);

    const tierClass = count >= 4 ? 'combo-tier-4' : count === 3 ? 'combo-tier-3' : 'combo-tier-2';
    this.comboEl.innerHTML = `
      <div class="combo-badge-inner ${tierClass}">
        <div class="combo-headline">
          <span class="combo-num">${count}</span>
          <span class="combo-lbl">HITS!</span>
        </div>
        <div class="combo-dmg">${totalDmg.toLocaleString()} DMG</div>
      </div>
    `;
    this.comboEl.classList.remove('active', 'combo-pop');
    void this.comboEl.offsetWidth;
    this.comboEl.classList.add('active', 'combo-pop');

    this.comboHideTimer = setTimeout(() => {
      this.hideComboBadge();
    }, Math.max(520, Math.round(980 / this.speed)));
  }

  hideComboBadge(immediate = false) {
    if (this.comboHideTimer) {
      clearTimeout(this.comboHideTimer);
      this.comboHideTimer = null;
    }
    if (!this.comboEl) return;
    this.comboEl.classList.remove('active', 'combo-pop');
    if (immediate) this.comboEl.innerHTML = '';
  }

  // === CANVAS 2D VFX SPAWNERS ===
  spawnParticles(x, y, color, count = 20, speed = 190, life = 0.55, gravity = 120) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.85) * speed;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        gravity,
        size: 2 + Math.random() * 3.8,
        color,
        alpha: 1,
        life,
        maxLife: life,
      });
    }
  }

  spawnSlash(x, y, color = '#fff5dc', accent = '#e02424', scale = 1) {
    const angle = -0.8 + Math.random() * 1.6;
    this.slashes.push({ x, y, angle, color, accent, scale, life: 0.32, maxLife: 0.32 });
  }

  spawnRing(x, y, color = '#f2cf7e', maxR = 68, life = 0.44) {
    this.rings.push({ x, y, color, maxR, life, maxLife: life });
  }

  spawnGroundShockwave(x, y, color = '#fbbf24', maxR = 82, life = 0.44) {
    this.shockwaves.push({ x, y, color, maxR, life, maxLife: life });
  }

  spawnImpactCracks(x, y, color = '#fde68a', scale = 1) {
    const branches = 6 + Math.floor(Math.random() * 3);
    const lines = [];
    for (let i = 0; i < branches; i++) {
      const baseAng = (i / branches) * Math.PI * 2 + (Math.random() - 0.5) * 0.42;
      const len = (24 + Math.random() * 26) * scale;
      const midLen = len * 0.52;
      const jitter = (Math.random() - 0.5) * 0.45;
      lines.push([
        { x, y },
        {
          x: x + Math.cos(baseAng + jitter) * midLen,
          y: y + Math.sin(baseAng + jitter) * midLen,
        },
        {
          x: x + Math.cos(baseAng) * len,
          y: y + Math.sin(baseAng) * len,
        },
      ]);
    }
    this.cracks.push({ x, y, lines, color, scale, life: 0.34, maxLife: 0.34 });
  }

  spawnSpeedLines(from, to, color = '#fff3c4') {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dist = Math.hypot(dx, dy) || 1;
    const ux = dx / dist;
    const uy = dy / dist;
    const nx = -uy;
    const ny = ux;

    for (let i = 0; i < 6; i++) {
      const lateral = (Math.random() - 0.5) * 44;
      const startFrac = Math.random() * 0.25;
      const segLen = Math.min(dist * 0.72, 48 + Math.random() * 52);
      const sx = from.x + ux * dist * startFrac + nx * lateral;
      const sy = from.y + uy * dist * startFrac + ny * lateral;
      this.speedLines.push({
        x1: sx,
        y1: sy,
        x2: sx + ux * segLen,
        y2: sy + uy * segLen,
        color: i % 2 === 0 ? '#ffffff' : color,
        width: 1.6 + Math.random() * 2.1,
        life: 0.18,
        maxLife: 0.18,
      });
    }
  }

  spawnBolt(x1, y1, x2, y2, color = '#9ee7ff') {
    const pts = [{ x: x1, y: y1 }];
    const segs = 8;
    for (let i = 1; i < segs; i++) {
      const t = i / segs;
      pts.push({
        x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * 34,
        y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * 24,
      });
    }
    pts.push({ x: x2, y: y2 });
    this.bolts.push({ pts, color, life: 0.36, maxLife: 0.36 });
  }

  spawnBeam(x1, y1, x2, y2, color = '#ff6b35') {
    this.beams.push({ x1, y1, x2, y2, color, life: 0.32, maxLife: 0.32 });
  }

  // === ARCING PROJECTILES ===
  getProjectileStyle(vfx) {
    if (!vfx) return null;
    if (vfx.includes('fire')) return 'fire';
    if (vfx.includes('frost')) return 'frost';
    if (vfx.includes('poison')) return 'poison';
    if (vfx.includes('drain')) return 'drain';
    if (vfx.includes('shadow')) return 'shadow';
    return null;
  }

  launchProjectile(style, fromPos, toPos, opts = {}) {
    if (this.skipped || this.destroyed || !fromPos || !toPos) return Promise.resolve();
    if (!opts.silent) sfx.projectile(style);

    const dx = toPos.x - fromPos.x;
    const dy = toPos.y - fromPos.y;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = -dy / dist;
    const ny = dx / dist;
    this._arcFlip = -this._arcFlip;
    const curveMag = Math.min(96, Math.max(36, dist * 0.32)) * (opts.arcSign || this._arcFlip);

    const cx = (fromPos.x + toPos.x) * 0.5 + nx * curveMag;
    const cy = (fromPos.y + toPos.y) * 0.5 + ny * curveMag;
    const duration = Math.max(0.06, (opts.duration || 0.165) / this.speed);

    return new Promise((resolve) => {
      this.projectiles.push({
        x0: fromPos.x,
        y0: fromPos.y,
        cx,
        cy,
        x1: toPos.x,
        y1: toPos.y,
        t: 0,
        duration,
        style,
        trail: [{ x: fromPos.x, y: fromPos.y }],
        onArrive: resolve,
      });
    });
  }

  triggerVfxEffect(vfx, fromUid, targetUid, fromProjectile = false) {
    const from = fromUid ? this.getUnitCenter(fromUid) : null;
    const to = this.getUnitCenter(targetUid);
    const key = vfx || 'slash';

    if (key.includes('fire')) {
      if (from && !fromProjectile) this.spawnBeam(from.x, from.y, to.x, to.y, '#ff7324');
      if (key.includes('slash')) this.spawnSlash(to.x, to.y, '#fef08a', '#f97316', 1.35);
      this.spawnRing(to.x, to.y, '#ff5e1a', 80, 0.46);
      this.spawnGroundShockwave(to.x, to.y + 24, '#ff7324', 76, 0.42);
      this.spawnImpactCracks(to.x, to.y, '#fb923c', 1.05);
      this.spawnParticles(to.x, to.y, '#ff9d2e', 28, 225, 0.62, -60);
      this.spawnParticles(to.x, to.y, '#dc2626', 16, 155, 0.55, -20);
    } else if (key.includes('lightning')) {
      this.spawnBolt(to.x + (Math.random() - 0.5) * 55, 0, to.x, to.y, '#a5f3fc');
      this.spawnBolt(to.x + (Math.random() - 0.5) * 75, 0, to.x + (Math.random() - 0.5) * 14, to.y, '#fde047');
      if (from) this.spawnBolt(from.x, from.y, to.x, to.y, '#7dd3fc');
      this.spawnRing(to.x, to.y, '#7dd3fc', 72, 0.38);
      this.spawnGroundShockwave(to.x, to.y + 22, '#a5f3fc', 74, 0.36);
      this.spawnImpactCracks(to.x, to.y, '#bae6fd', 1.0);
      this.spawnParticles(to.x, to.y, '#e0f2fe', 24, 255, 0.45, 40);
    } else if (key.includes('frost')) {
      if (from && !fromProjectile) this.spawnBeam(from.x, from.y, to.x, to.y, '#7dd3fc');
      this.spawnRing(to.x, to.y, '#bae6fd', 76, 0.45);
      this.spawnGroundShockwave(to.x, to.y + 22, '#7dd3fc', 70, 0.42);
      this.spawnImpactCracks(to.x, to.y, '#e0f2fe', 1.0);
      this.spawnParticles(to.x, to.y, '#bae6fd', 26, 195, 0.58, 90);
      this.spawnParticles(to.x, to.y, '#38bdf8', 12, 145, 0.5, 40);
    } else if (key.includes('shadow')) {
      if (key.includes('slash')) this.spawnSlash(to.x, to.y, '#f5d0fe', '#9333ea', 1.38);
      this.spawnRing(to.x, to.y, '#c026d3', 74, 0.46);
      this.spawnImpactCracks(to.x, to.y, '#e879f9', 1.15);
      this.spawnParticles(to.x, to.y, '#a855f7', 24, 190, 0.58, -35);
      this.spawnParticles(to.x, to.y, '#1e1b4b', 14, 125, 0.62, -15);
    } else if (key.includes('poison') || key.includes('debuff')) {
      this.spawnRing(to.x, to.y, '#65a30d', 68, 0.52);
      this.spawnGroundShockwave(to.x, to.y + 22, '#84cc16', 64, 0.46);
      this.spawnParticles(to.x, to.y, '#84cc16', 24, 130, 0.72, -55);
      this.spawnParticles(to.x, to.y, '#bef264', 10, 100, 0.55, -80);
    } else if (key.includes('heal') || key.includes('survive')) {
      this.spawnRing(to.x, to.y, '#fde047', 66, 0.52);
      this.spawnParticles(to.x, to.y, '#86efac', 22, 120, 0.7, -110);
    } else if (key.includes('drain')) {
      this.spawnRing(to.x, to.y, '#e11d48', 66, 0.44);
      this.spawnImpactCracks(to.x, to.y, '#fb7185', 0.95);
      this.spawnParticles(to.x, to.y, '#f43f5e', 22, 175, 0.55, -40);
      // Launch visual crimson life-siphon orb streaming back to caster!
      if (from && fromUid !== targetUid) {
        this.launchProjectile('drain', to, from, { duration: 0.21, silent: true, arcSign: -this._arcFlip });
      }
    } else if (key.includes('ward')) {
      this.spawnRing(to.x, to.y, key.includes('magical') ? '#60a5fa' : '#eab308', 68, 0.52);
      this.spawnParticles(to.x, to.y, '#fef08a', 14, 95, 0.52, -70);
    } else if (key.includes('buff')) {
      const col = key.includes('wind')
        ? '#67e8f9'
        : key.includes('crimson')
        ? '#f87171'
        : key.includes('emerald')
        ? '#4ade80'
        : '#fbbf24';
      this.spawnRing(to.x, to.y, col, 64, 0.48);
      this.spawnParticles(to.x, to.y, col, 18, 120, 0.62, -130);
    } else if (key.includes('counter')) {
      this.spawnSlash(to.x, to.y, '#fef08a', '#f59e0b', 1.38);
      this.spawnRing(to.x, to.y, '#f59e0b', 68, 0.36);
      this.spawnImpactCracks(to.x, to.y, '#fde047', 1.15);
      this.spawnParticles(to.x, to.y, '#fde047', 26, 255, 0.46, 160);
    } else if (key.includes('wind')) {
      this.spawnSlash(to.x, to.y, '#ecfeff', '#22d3ee', 1.25);
      this.spawnRing(to.x, to.y, '#67e8f9', 62, 0.34);
      this.spawnImpactCracks(to.x, to.y, '#a5f3fc', 0.95);
      this.spawnParticles(to.x, to.y, '#67e8f9', 20, 240, 0.44, 80);
    } else {
      const isHeavy = key.includes('heavy') || key.includes('aoe');
      const scale = isHeavy ? 1.45 : 1.08;
      this.spawnSlash(to.x, to.y, '#fff5dc', '#dc2626', scale);
      if (isHeavy) {
        this.spawnRing(to.x, to.y, '#dc2626', 72, 0.38);
        this.spawnGroundShockwave(to.x, to.y + 24, '#f87171', 78, 0.4);
      }
      this.spawnImpactCracks(to.x, to.y, isHeavy ? '#fca5a5' : '#fde68a', isHeavy ? 1.25 : 0.9);
      this.spawnParticles(to.x, to.y, '#f87171', isHeavy ? 24 : 18, 225, 0.46, 180);
      this.spawnParticles(to.x, to.y, '#fef08a', 10, 260, 0.34, 120);
    }
  }

  // === 60FPS CANVAS 2D LOOP ===
  startLoop() {
    this.lastTime = performance.now();
    const tick = (now) => {
      if (this.destroyed) return;
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      this.drawVfx(dt);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  drawProjectile(ctx, p, x, y, angle) {
    const palette = {
      fire: { trail: '#ff6b1a', core: '#fff7d6', glow: '#ff4500', smoke: '#fb923c' },
      frost: { trail: '#38bdf8', core: '#f0f9ff', glow: '#7dd3fc', smoke: '#bae6fd' },
      poison: { trail: '#65a30d', core: '#ecfccb', glow: '#84cc16', smoke: '#a3e635' },
      drain: { trail: '#be123c', core: '#ffe4e6', glow: '#f43f5e', smoke: '#9f1239' },
      shadow: { trail: '#9333ea', core: '#1e0933', glow: '#e879f9', smoke: '#c026d3' },
    }[p.style] || { trail: '#fbbf24', core: '#ffffff', glow: '#f59e0b', smoke: '#fde047' };

    // Tapered glowing ribbon trail
    if (p.trail.length >= 2) {
      for (let i = 1; i < p.trail.length; i++) {
        const frac = i / p.trail.length;
        const a = p.trail[i - 1];
        const b = p.trail[i];
        ctx.save();
        ctx.globalAlpha = frac * 0.78;
        ctx.strokeStyle = palette.trail;
        ctx.shadowColor = palette.glow;
        ctx.shadowBlur = 14;
        ctx.lineCap = 'round';
        ctx.lineWidth = Math.max(1.5, 11 * frac);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        ctx.strokeStyle = palette.core;
        ctx.lineWidth = Math.max(0.8, 3.8 * frac);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Styled projectile head
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.shadowColor = palette.glow;
    ctx.shadowBlur = 20;

    if (p.style === 'frost') {
      // Razor crystalline ice spear
      ctx.fillStyle = palette.glow;
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(-4, -7);
      ctx.lineTo(-14, 0);
      ctx.lineTo(-4, 7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = palette.core;
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(-2, -3);
      ctx.lineTo(-8, 0);
      ctx.lineTo(-2, 3);
      ctx.closePath();
      ctx.fill();
    } else if (p.style === 'shadow') {
      // Dark void eclipse orb with radiant magenta rim
      ctx.fillStyle = palette.glow;
      ctx.beginPath();
      ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = palette.core;
      ctx.beginPath();
      ctx.arc(0, 0, 6.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.style === 'fire') {
      // Blazing comet fireball
      ctx.fillStyle = palette.trail;
      ctx.beginPath();
      ctx.ellipse(-2, 0, 14, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = palette.core;
      ctx.beginPath();
      ctx.arc(3, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.style === 'poison') {
      // Venomous dart orb
      ctx.fillStyle = palette.glow;
      ctx.beginPath();
      ctx.ellipse(0, 0, 11, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = palette.core;
      ctx.beginPath();
      ctx.arc(2, -1, 4.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Sanguine drain orb
      ctx.fillStyle = palette.glow;
      ctx.beginPath();
      ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = palette.core;
      ctx.beginPath();
      ctx.arc(1.5, 0, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawVfx(dt) {
    const ctx = this.ctx;
    if (!ctx) return;
    ctx.clearRect(0, 0, this.stageW || 600, this.stageH || 600);

    // 1. Elliptical ground impact shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        this.shockwaves.splice(i, 1);
        continue;
      }
      const p = 1 - sw.life / sw.maxLife;
      const rx = 14 + sw.maxR * p;
      const ry = rx * 0.34;
      ctx.save();
      ctx.globalAlpha = Math.max(0, (1 - p) * 0.85);
      ctx.strokeStyle = sw.color;
      ctx.shadowColor = sw.color;
      ctx.shadowBlur = 12;
      ctx.lineWidth = Math.max(1.5, 6 * (1 - p));
      ctx.beginPath();
      ctx.ellipse(sw.x, sw.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Impact cracks
    for (let i = this.cracks.length - 1; i >= 0; i--) {
      const c = this.cracks[i];
      c.life -= dt;
      if (c.life <= 0) {
        this.cracks.splice(i, 1);
        continue;
      }
      const a = Math.max(0, c.life / c.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      // Dark fracture core
      ctx.strokeStyle = '#12080a';
      ctx.lineWidth = 3.8 * a * c.scale;
      for (const pts of c.lines) {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        ctx.lineTo(pts[1].x, pts[1].y);
        ctx.lineTo(pts[2].x, pts[2].y);
        ctx.stroke();
      }
      // Glowing inner edge
      ctx.strokeStyle = c.color;
      ctx.shadowColor = c.color;
      ctx.shadowBlur = 10;
      ctx.lineWidth = 1.6 * a * c.scale;
      for (const pts of c.lines) {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        ctx.lineTo(pts[1].x, pts[1].y);
        ctx.lineTo(pts[2].x, pts[2].y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. Expanding rings
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.rings.splice(i, 1);
        continue;
      }
      const p = 1 - r.life / r.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = Math.max(1.5, 5 * (1 - p));
      ctx.beginPath();
      ctx.arc(r.x, r.y, 12 + r.maxR * p, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Dash speed-lines
    for (let i = this.speedLines.length - 1; i >= 0; i--) {
      const sl = this.speedLines[i];
      sl.life -= dt;
      if (sl.life <= 0) {
        this.speedLines.splice(i, 1);
        continue;
      }
      const a = Math.max(0, sl.life / sl.maxLife);
      ctx.save();
      ctx.globalAlpha = a * 0.85;
      ctx.strokeStyle = sl.color;
      ctx.shadowColor = sl.color;
      ctx.shadowBlur = 8;
      ctx.lineCap = 'round';
      ctx.lineWidth = sl.width * a;
      ctx.beginPath();
      ctx.moveTo(sl.x1, sl.y1);
      ctx.lineTo(sl.x2, sl.y2);
      ctx.stroke();
      ctx.restore();
    }

    // 5. Arcing Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.t += dt / p.duration;
      const u = Math.min(1, p.t);
      const inv = 1 - u;

      // Quadratic Bezier position
      const x = inv * inv * p.x0 + 2 * inv * u * p.cx + u * u * p.x1;
      const y = inv * inv * p.y0 + 2 * inv * u * p.cy + u * u * p.y1;

      // Derivative tangent for oriented projectiles (e.g. frost spear)
      const tx = 2 * inv * (p.cx - p.x0) + 2 * u * (p.x1 - p.cx);
      const ty = 2 * inv * (p.cy - p.y0) + 2 * u * (p.y1 - p.cy);
      const angle = Math.atan2(ty, tx);

      p.trail.push({ x, y });
      if (p.trail.length > 10) p.trail.shift();

      // Emit trailing smoke/spark particles each frame
      const trailCol =
        p.style === 'fire'
          ? Math.random() > 0.35
            ? '#fb923c'
            : '#fef08a'
          : p.style === 'frost'
          ? '#bae6fd'
          : p.style === 'poison'
          ? '#a3e635'
          : p.style === 'drain'
          ? '#fb7185'
          : '#d946ef';

      for (let k = 0; k < 2; k++) {
        this.particles.push({
          x: x + (Math.random() - 0.5) * 8,
          y: y + (Math.random() - 0.5) * 8,
          vx: (Math.random() - 0.5) * 46,
          vy: (Math.random() - 0.5) * 46 - 14,
          gravity: p.style === 'fire' ? -45 : 25,
          size: 1.8 + Math.random() * 2.8,
          color: trailCol,
          alpha: 0.9,
          life: 0.24 + Math.random() * 0.14,
          maxLife: 0.36,
        });
      }

      this.drawProjectile(ctx, p, x, y, angle);

      if (p.t >= 1) {
        this.projectiles.splice(i, 1);
        if (typeof p.onArrive === 'function') p.onArrive();
      }
    }

    // 6. Beams
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.beams.splice(i, 1);
        continue;
      }
      const alpha = b.life / b.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = b.color;
      ctx.lineCap = 'round';
      ctx.lineWidth = 10 * alpha;
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3 * alpha;
      ctx.stroke();
      ctx.restore();
    }

    // 7. Lightning bolts
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.bolts.splice(i, 1);
        continue;
      }
      const alpha = b.life / b.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = b.color;
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 18;
      ctx.lineWidth = 4.5 * alpha;
      ctx.beginPath();
      b.pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6 * alpha;
      ctx.stroke();
      ctx.restore();
    }

    // 8. Blade slashes
    for (let i = this.slashes.length - 1; i >= 0; i--) {
      const s = this.slashes[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.slashes.splice(i, 1);
        continue;
      }
      const p = 1 - s.life / s.maxLife;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.globalAlpha = Math.max(0, 1 - p * 0.95);
      ctx.strokeStyle = s.accent;
      ctx.shadowColor = s.accent;
      ctx.shadowBlur = 14;
      ctx.lineWidth = 10 * (1 - p * 0.7) * s.scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, 44 * s.scale, -0.9 + p * 0.6, 0.9 + p * 0.5);
      ctx.stroke();
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 3.5 * (1 - p * 0.6) * s.scale;
      ctx.stroke();
      ctx.restore();
    }

    // 9. Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      if (pt.ambient) {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.y < -8) {
          pt.y = (this.stageH || 600) + 8;
          pt.x = Math.random() * (this.stageW || 560);
        }
        ctx.save();
        ctx.globalAlpha = pt.alpha;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        continue;
      }
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += (pt.gravity || 0) * dt;
      const a = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * (0.4 + 0.6 * a), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // === DASH AFTERIMAGES + SPEED-LINES + HIT-STOP LUNGE ===
  spawnDashAfterimages(attackerUid, dx, dy) {
    const unitEl = this.unitEls.get(attackerUid);
    const refEl = this.cameraEl || this.arenaEl;
    if (!unitEl || !this.afterimageLayer || !refEl || this.skipped) return;

    const imgEl = unitEl.querySelector('.diorama-sprite');
    if (!imgEl) return;

    const cRect = refEl.getBoundingClientRect();
    const iRect = imgEl.getBoundingClientRect();
    const scaleX = cRect.width ? (this.stageW || cRect.width) / cRect.width : 1;
    const scaleY = cRect.height ? (this.stageH || cRect.height) / cRect.height : 1;

    const baseLeft = (iRect.left - cRect.left) * scaleX;
    const baseTop = (iRect.top - cRect.top) * scaleY;
    const width = iRect.width * scaleX;
    const height = iRect.height * scaleY;

    const unitData = this.unitState.get(attackerUid);
    const tintCls = unitData?.side === 'enemy' ? 'afterimage-crimson' : 'afterimage-gold';
    const fracs = [0.16, 0.42, 0.68];

    fracs.forEach((f, idx) => {
      setTimeout(() => {
        if (this.destroyed || this.skipped || !this.afterimageLayer) return;
        const ghost = document.createElement('img');
        ghost.src = imgEl.src;
        ghost.alt = '';
        ghost.draggable = false;
        ghost.className = `dash-afterimage ${tintCls}`;
        ghost.style.left = `${baseLeft + dx * f}px`;
        ghost.style.top = `${baseTop + dy * f}px`;
        ghost.style.width = `${width}px`;
        ghost.style.height = `${height}px`;
        ghost.style.opacity = `${0.56 - idx * 0.12}`;
        this.afterimageLayer.appendChild(ghost);
        setTimeout(() => ghost.remove(), Math.max(120, Math.round(250 / this.speed)));
      }, Math.round((idx * 22) / this.speed));
    });
  }

  // True vector dash toward exact target position with afterimages & hit-stop apex
  async animateDashTo(attackerUid, targetUid, accentColor = '#fde68a') {
    const el = this.unitEls.get(attackerUid);
    if (!el || this.skipped) return;
    const from = this.getUnitCenter(attackerUid);
    const to = targetUid ? this.getUnitCenter(targetUid) : { x: from.x, y: from.y - 60 };
    const dx = (to.x - from.x) * 0.46;
    const dy = (to.y - from.y) * 0.46;
    const dur = Math.max(95, Math.round(235 / this.speed));

    sfx.dash();
    this.spawnDashAfterimages(attackerUid, dx, dy);
    this.spawnSpeedLines(from, { x: from.x + dx * 1.15, y: from.y + dy * 1.15 }, accentColor);

    el.animate(
      [
        { transform: 'translate(0px, 0px) scale(1)' },
        { transform: `translate(${dx}px, ${dy}px) scale(1.16)`, offset: 0.4 },
        // Brief apex hit-stop hold for tactile impact weight
        { transform: `translate(${dx}px, ${dy}px) scale(1.16)`, offset: 0.56 },
        { transform: 'translate(0px, 0px) scale(1)' },
      ],
      { duration: dur, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    );
    await this.delay(130);
  }

  animateHit(uid, heavy = false) {
    const el = this.unitEls.get(uid);
    if (!el || this.skipped) return;
    const cls = heavy ? 'anim-hit-heavy' : 'anim-hit';
    el.classList.remove('anim-hit', 'anim-hit-heavy');
    void el.offsetWidth;
    el.classList.add(cls);
  }

  spawnFloatingText(uid, text, cls = 'float-dmg') {
    if (!this.floatLayer || this.skipped) return;
    const pos = this.getUnitCenter(uid);
    const el = document.createElement('div');
    el.className = `battle-float ${cls}`;
    el.textContent = text;
    el.style.left = `${pos.x + (Math.random() - 0.5) * 22}px`;
    el.style.top = `${pos.y - 12}px`;
    this.floatLayer.appendChild(el);
    setTimeout(() => el.remove(), Math.max(450, 920 / this.speed));
  }

  shakeArena(heavy = false) {
    if (!this.arenaEl || this.skipped) return;
    const cls = heavy ? 'arena-shake-heavy' : 'arena-shake';
    this.arenaEl.classList.remove('arena-shake', 'arena-shake-heavy');
    void this.arenaEl.offsetWidth;
    this.arenaEl.classList.add(cls);
  }

  async showSkillCutIn(unit, skillName, category) {
    if (!this.cutinEl || this.skipped) return;
    const catLabel = category === 'opening' ? 'OPENING' : category === 'reactive' ? 'COUNTER' : 'SKILL';
    this.cutinEl.innerHTML = `
      <div class="skill-ribbon-inner cutin-${category}">
        <img class="skill-ribbon-portrait" src="${unit.img}" alt="${unit.shortName}" />
        <div class="skill-ribbon-text">
          <span class="cutin-cat">${catLabel} · ${unit.shortName}</span>
          <strong class="skill-ribbon-name">${skillName}</strong>
        </div>
      </div>
    `;
    this.cutinEl.classList.add('active');
    await this.delay(440);
    if (this.cutinEl) this.cutinEl.classList.remove('active');
  }

  updateHpBar(uid, hp, maxHp) {
    const st = this.unitState.get(uid);
    if (st) st.hp = hp;
    const fill = this.mountEl.querySelector(`#hpfill-${CSS.escape(uid)}`);
    const txt = this.mountEl.querySelector(`#hptxt-${CSS.escape(uid)}`);
    if (fill) fill.style.width = `${Math.max(0, Math.min(100, Math.round((hp / maxHp) * 100)))}%`;
    if (txt) txt.textContent = st?.isRaidBoss ? `${hp.toLocaleString()} / ${maxHp.toLocaleString()}` : hp.toLocaleString();
  }

  setBadge(uid, id, label, cls) {
    const box = this.mountEl.querySelector(`#badges-${CSS.escape(uid)}`);
    if (!box) return;
    let badge = box.querySelector(`[data-badge="${id}"]`);
    if (!badge) {
      badge = document.createElement('span');
      badge.dataset.badge = id;
      badge.className = `status-pip ${cls}`;
      box.appendChild(badge);
    }
    badge.textContent = label;
  }

  setWardIcon(uid, wardType) {
    const box = this.mountEl.querySelector(`#ward-${CSS.escape(uid)}`);
    if (!box) return;
    const imgSrc = wardType === 'magical' ? './art/ui/magical_ward.webp' : './art/ui/physical_ward.webp';
    box.innerHTML = `<img src="${imgSrc}" alt="${wardType} ward" class="ward-emblem" />`;
  }

  markDead(uid) {
    const el = this.unitEls.get(uid);
    if (el) el.classList.add('unit-dead');
    const pos = this.getUnitCenter(uid);
    if (!this.skipped) {
      sfx.death();
      this.spawnParticles(pos.x, pos.y, '#b51d24', 26, 150, 0.8, -30);
      this.spawnParticles(pos.x, pos.y, '#52525b', 16, 95, 0.85, -55);
    }
  }

  highlightTurn(uid) {
    for (const [k, el] of this.unitEls.entries()) {
      el.classList.toggle('is-acting', k === uid);
    }
  }

  // === DRAMATIC END-OF-BATTLE PARCHMENT SEAL BANNER ===
  showResultBanner(ev) {
    if (this.logEl) this.logEl.classList.add('hidden');
    const won = ev.winner === 'player';
    const isRaid = this.battle.initial.isRaid;
    const title = won ? 'VICTORY' : 'DEFEAT';
    const subtitle = won
      ? isRaid
        ? 'RAID BOSS VANQUISHED'
        : 'ENEMY BRIGADE ROUTED'
      : isRaid
      ? 'RAID ASSAULT CONCLUDED'
      : 'YOUR BRIGADE HAS FALLEN';

    // Celebratory / dramatic canvas flourish behind the parchment seal
    const cx = (this.stageW || 480) / 2;
    const cy = (this.stageH || 540) * 0.44;
    if (won) {
      this.spawnRing(cx, cy, '#ffe08a', 175, 0.72);
      this.spawnParticles(cx, cy, '#ffe08a', 36, 240, 0.95, 70);
      this.spawnParticles(cx, cy, '#f59e0b', 22, 180, 0.88, 50);
    } else {
      this.spawnRing(cx, cy, '#b81f27', 155, 0.7);
      this.spawnParticles(cx, cy, '#dc2626', 24, 150, 0.95, 45);
    }

    const sealSvg = won
      ? `<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="currentColor" d="M24 5l5.2 10.6L41 17.3l-8.5 8.2 2 11.7L24 31.6 13.5 37.2l2-11.7L7 17.3l11.8-1.7L24 5z"/></svg>`
      : `<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="currentColor" d="M24 6c9.9 0 18 8.1 18 18s-8.1 18-18 18S6 33.9 6 24 14.1 6 24 6zm-8.5 11.3l4.7 6.7-4.7 6.7 3.8 2.6 4.7-6.6 4.7 6.6 3.8-2.6-4.7-6.7 4.7-6.7-3.8-2.6-4.7 6.6-4.7-6.6-3.8 2.6z"/></svg>`;

    if (this.logEl) {
      this.logEl.innerHTML = `<strong class="${won ? 'text-gold' : 'text-crimson'}">${title}</strong> · ${ev.rounds} ${
        ev.rounds === 1 ? 'Round' : 'Rounds'
      } · Total Damage: <strong>${ev.totalPlayerDamage.toLocaleString()}</strong>`;
    }
    if (this.resultActionsEl) {
      this.resultActionsEl.classList.add('hidden');
      this.resultActionsEl.innerHTML = '';
    }

    if (this.resultOverlayEl) {
      this.resultOverlayEl.classList.remove('hidden');
      this.resultOverlayEl.innerHTML = `
        <div class="battle-result-banner ${won ? 'result-victory' : 'result-defeat'}">
          <div class="result-wax-seal">${sealSvg}</div>
          <div class="result-subtitle">${subtitle}</div>
          <h2 class="result-headline">${title}</h2>
          <div class="result-filigree"></div>
          <div class="result-stats-row">
            <div class="result-stat-box">
              <span class="result-stat-lbl">ROUNDS</span>
              <strong class="result-stat-val">${ev.rounds}</strong>
            </div>
            <div class="result-stat-box">
              <span class="result-stat-lbl">TOTAL DAMAGE</span>
              <strong class="result-stat-val">${ev.totalPlayerDamage.toLocaleString()}</strong>
            </div>
          </div>
          <button class="result-continue-btn" id="btn-battle-continue">CONTINUE</button>
        </div>
      `;
      this.resultOverlayEl.querySelector('#btn-battle-continue').addEventListener('click', () => {
        this.destroy();
        if (this.onComplete) this.onComplete(this.battle);
      });
    }
  }

  isSkillContinuationEvent(ev) {
    if (!ev) return false;
    return (
      ev.type === 'damage' ||
      ev.type === 'heal' ||
      ev.type === 'afflict' ||
      ev.type === 'survive' ||
      ev.type === 'death' ||
      ev.type === 'intercept'
    );
  }

  async playTimeline() {
    // 1. Boss Entrance Sequence for Raid encounters
    if (this.battle.initial.isRaid) {
      await this.playBossEntrance();
    }

    const events = this.battle.events;
    for (let idx = 0; idx < events.length; idx++) {
      if (this.destroyed) return;
      const ev = events[idx];
      const nextEv = events[idx + 1];

      if (ev.text && this.logEl) this.logEl.textContent = ev.text;

      if (ev.type === 'round') {
        this.setSkillSpotlight(false);
        this.activeComboOwner = null;
        this.comboCount = 0;
        this.comboDamage = 0;
        this.hideComboBadge();
        this._justDashedUid = null;
        if (this.roundPill) this.roundPill.textContent = `ROUND ${ev.round}`;
        await this.delay(180);
      } else if (ev.type === 'skill') {
        const caster = this.unitState.get(ev.casterUid);
        const isDramaticSkill = ev.category === 'active' || ev.category === 'reactive';
        this.highlightTurn(ev.casterUid);
        this._justDashedUid = null;

        if (isDramaticSkill) {
          this.activeComboOwner = ev.casterUid;
          this.comboCount = 0;
          this.comboDamage = 0;
          this.setSkillSpotlight(true, ev.casterUid, ev.targetUids || []);
        } else {
          this.setSkillSpotlight(false);
          this.activeComboOwner = null;
        }

        if (!this.skipped && caster) {
          sfx.playVfx(ev.vfx);
          await this.showSkillCutIn(caster, ev.skillName, ev.category);
        }
      } else if (ev.type === 'attack') {
        this.setSkillSpotlight(false);
        this.activeComboOwner = null;
        this.comboCount = 0;
        this.comboDamage = 0;
        this.highlightTurn(ev.attackerUid);
        this._justDashedUid = ev.attackerUid;
        if (!this.skipped) {
          sfx.slash();
          await this.animateDashTo(ev.attackerUid, ev.targetUid);
        }
      } else if (ev.type === 'intercept') {
        if (!this.skipped) {
          sfx.ward();
          this.spawnFloatingText(ev.protectorUid, 'GUARD!', 'float-counter');
          await this.animateDashTo(ev.protectorUid, ev.originalTargetUid, '#60a5fa');
        }
      } else if (ev.type === 'damage') {
        const projStyle = this.getProjectileStyle(ev.vfx);
        const canLaunchProj =
          !this.skipped && projStyle && ev.attackerUid && ev.attackerUid !== ev.targetUid;
        const isMeleeSkillStrike =
          !this.skipped &&
          !projStyle &&
          !ev.vfx?.includes('lightning') &&
          !ev.vfx?.includes('ward') &&
          ev.attackerUid &&
          ev.attackerUid !== ev.targetUid &&
          this._justDashedUid !== ev.attackerUid;

        this._justDashedUid = null;
        this.markSpotlightTarget(ev.targetUid);

        if (canLaunchProj) {
          const fromPos = this.getUnitCenter(ev.attackerUid);
          const toPos = this.getUnitCenter(ev.targetUid);
          await this.launchProjectile(projStyle, fromPos, toPos);
        } else if (isMeleeSkillStrike) {
          const accent = ev.vfx?.includes('wind')
            ? '#67e8f9'
            : ev.isCounter
            ? '#fde047'
            : '#f87171';
          await this.animateDashTo(ev.attackerUid, ev.targetUid, accent);
        }

        if (this.destroyed) return;

        // Impact & Detonation
        this.updateHpBar(ev.targetUid, ev.hpAfter, ev.maxHp);

        if (this.activeComboOwner && ev.attackerUid === this.activeComboOwner && !ev.isCounter) {
          this.comboCount += 1;
          this.comboDamage += ev.amount;
        }

        if (!this.skipped) {
          const isHeavy =
            ev.amount > ev.maxHp * 0.32 ||
            ev.isCounter ||
            ev.instakill ||
            ev.vfx?.includes('heavy') ||
            ev.vfx?.includes('aoe');

          sfx.impact(isHeavy);
          this.animateHit(ev.targetUid, isHeavy);
          this.triggerVfxEffect(ev.vfx, ev.attackerUid, ev.targetUid, canLaunchProj);
          this.shakeArena(isHeavy);

          if (this.comboCount >= 2 && this.activeComboOwner === ev.attackerUid && !ev.isCounter) {
            this.showComboBadge(this.comboCount, this.comboDamage);
            sfx.comboTick(this.comboCount);
          }

          const tag = ev.instakill
            ? `REAPED! ${ev.amount.toLocaleString()}`
            : ev.isCounter
            ? `COUNTER ${ev.amount.toLocaleString()}`
            : `${ev.amount.toLocaleString()}`;
          const cls = ev.instakill ? 'float-kill' : ev.isCounter ? 'float-counter' : 'float-dmg';
          this.spawnFloatingText(ev.targetUid, tag, cls);

          // Snappy cadence for multi-hit barrages, punchier beat for solo impacts
          const isMultiNext = nextEv && nextEv.type === 'damage' && nextEv.attackerUid === ev.attackerUid;
          await this.delay(isMultiNext ? 145 : isHeavy ? 250 : 210);
        }
      } else if (ev.type === 'poison_tick') {
        this.setSkillSpotlight(false);
        this.updateHpBar(ev.targetUid, ev.hpAfter, ev.maxHp);
        if (!this.skipped) {
          this.triggerVfxEffect('poison', null, ev.targetUid);
          this.spawnFloatingText(ev.targetUid, `PSN ${ev.amount.toLocaleString()}`, 'float-poison');
          await this.delay(200);
        }
      } else if (ev.type === 'paralyzed') {
        this.setSkillSpotlight(false);
        if (!this.skipped) {
          this.spawnFloatingText(ev.unitUid, 'PARALYZED', 'float-debuff');
          await this.delay(210);
        }
      } else if (ev.type === 'survive') {
        if (!this.skipped) {
          this.triggerVfxEffect('survive', null, ev.unitUid);
          this.spawnFloatingText(ev.unitUid, '1 HP!', 'float-heal');
          await this.delay(240);
        }
      } else if (ev.type === 'heal') {
        this.updateHpBar(ev.targetUid, ev.hpAfter, ev.maxHp);
        if (!this.skipped) {
          this.triggerVfxEffect('heal', ev.casterUid, ev.targetUid);
          sfx.heal();
          this.spawnFloatingText(ev.targetUid, `+${ev.amount.toLocaleString()}`, 'float-heal');
          await this.delay(160);
        }
      } else if (ev.type === 'buff') {
        for (const uid of ev.targetUids) {
          this.setBadge(
            uid,
            `buff_${ev.stats.join('')}`,
            `+${ev.stats.map((s) => s.toUpperCase()).join('/')}`,
            'pip-buff'
          );
          if (!this.skipped) {
            this.triggerVfxEffect(ev.vfx, ev.casterUid, uid);
            this.spawnFloatingText(uid, `+${ev.stats.map((s) => s.toUpperCase()).join('/')}`, 'float-buff');
          }
        }
        await this.delay(210);
      } else if (ev.type === 'ward') {
        for (const uid of ev.targetUids) {
          this.setWardIcon(uid, ev.wardType);
          this.setBadge(uid, `ward_${ev.wardType}`, ev.wardType === 'magical' ? 'MWARD' : 'PWARD', 'pip-ward');
          if (!this.skipped) {
            this.triggerVfxEffect(ev.vfx, ev.casterUid, uid);
            this.spawnFloatingText(uid, `${ev.percent}% WARD`, 'float-buff');
          }
        }
        await this.delay(210);
      } else if (ev.type === 'debuff') {
        for (const uid of ev.targetUids) {
          this.setBadge(
            uid,
            `deb_${ev.stats.join('')}`,
            `▼${ev.stats.map((s) => s[0].toUpperCase()).join('/')}`,
            'pip-debuff'
          );
          if (!this.skipped) {
            this.triggerVfxEffect(ev.vfx, ev.casterUid, uid);
            this.spawnFloatingText(uid, `-${ev.stats.map((s) => s.toUpperCase()).join('/')}`, 'float-debuff');
          }
        }
        await this.delay(210);
      } else if (ev.type === 'afflict') {
        this.setBadge(ev.targetUid, ev.afflictType, ev.afflictType === 'paralyze' ? 'PARA' : 'PSN', 'pip-debuff');
        if (!this.skipped) {
          this.spawnFloatingText(ev.targetUid, ev.afflictType.toUpperCase(), 'float-poison');
          await this.delay(155);
        }
      } else if (ev.type === 'death') {
        this.markDead(ev.unitUid);
        await this.delay(200);
      } else if (ev.type === 'result') {
        this.setSkillSpotlight(false);
        this.highlightTurn(null);
        this.hideComboBadge(true);
        if (this.cutinEl) this.cutinEl.classList.remove('active');

        const won = ev.winner === 'player';
        if (won) sfx.victory();
        else sfx.defeat();

        this.showResultBanner(ev);
      }

      // Release camera zoom & spotlight smoothly once the skill's event cluster completes
      if (this.activeSkillFocus && ev.type !== 'skill' && !this.isSkillContinuationEvent(nextEv)) {
        this.setSkillSpotlight(false);
      }
    }
  }
}
