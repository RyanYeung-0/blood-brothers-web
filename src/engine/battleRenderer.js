// Authentic Blood Brothers Diorama Battle Stage & 60fps Canvas 2D VFX Engine
// Clean freestanding miniature figurines on classic painterly battle roads/caverns (no boxy card clutter!),
// beveled green HP bars & 'warlord' stamp, colossal towering Raid/Zone Bosses, vector dash-to-target attacks,
// ally-intercept dashes, bold serif damage popups, and non-overlapping top skill banners.

import { sfx } from './sfx.js';

export class BattleStagePlayer {
  constructor(mountEl, battleResult, onComplete) {
    this.mountEl = mountEl;
    this.battle = battleResult;
    this.onComplete = onComplete;
    this.speed = 1;
    this.skipped = false;
    this.destroyed = false;
    this.particles = [];
    this.slashes = [];
    this.bolts = [];
    this.rings = [];
    this.beams = [];
    this.unitEls = new Map();
    this.unitState = new Map();
    this.rafId = null;
    this.lastTime = 0;

    this.renderShell();
    this.setupCanvas();
    this.startLoop();
    this.playTimeline();
  }

  destroy() {
    this.destroyed = true;
    this.skipped = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
  }

  delay(ms) {
    if (this.skipped || this.destroyed) return Promise.resolve();
    const scaled = Math.max(25, Math.round(ms / this.speed));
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

      return `
        <div class="diorama-slot ${depthClass} ${u.isRaidBoss ? 'diorama-boss-slot' : ''}" data-uid="${u.uid}">
          <div class="diorama-unit" id="unit-${u.uid}">
            <div class="unit-status-badges" id="badges-${u.uid}"></div>
            <div class="diorama-sprite-wrap">
              <img class="diorama-sprite" src="${u.img}" alt="${u.name}" draggable="false" />
              <div class="unit-ward-overlay" id="ward-${u.uid}"></div>
            </div>
            ${u.isWarlord ? '<div class="warlord-stamp">warlord</div>' : ''}
            <div class="classic-hp-track ${u.isRaidBoss ? 'boss-hp-track' : ''}">
              <div class="classic-hp-fill" id="hpfill-${u.uid}" style="width:${pct}%"></div>
              ${u.isRaidBoss ? `<span class="boss-hp-txt" id="hptxt-${u.uid}">${u.hp.toLocaleString()} / ${u.maxHp.toLocaleString()}</span>` : ''}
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
          <div class="battle-arena diorama-arena" id="battle-arena" style="background-image: url('${init.bg}')">
            <div class="arena-vignette"></div>

            <header class="battle-overlay-bar">
              <div class="battle-title-group">
                <span class="battle-round-pill" id="battle-round-pill">OPENING</span>
                <span class="battle-form-pill">${init.playerFormation.name}${isRaid ? ' vs BOSS' : ` vs ${init.enemyFormation.name}`}</span>
              </div>
              <div class="battle-controls">
                <button class="btn-chip" id="btn-speed">1x</button>
                <button class="btn-chip" id="btn-mute">${sfx.muted ? 'Mute' : 'SFX'}</button>
                <button class="btn-chip btn-accent-gold" id="btn-skip">Skip</button>
              </div>
            </header>

            <div class="skill-ribbon-top" id="cutin-banner"></div>

            <canvas class="vfx-canvas" id="vfx-canvas"></canvas>
            <div class="float-layer" id="float-layer"></div>

            <div class="diorama-units-layer">
              ${enemyHtml}
              ${playerHtml}
            </div>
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
    this.canvas = this.mountEl.querySelector('#vfx-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.floatLayer = this.mountEl.querySelector('#float-layer');
    this.cutinEl = this.mountEl.querySelector('#cutin-banner');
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
    });
  }

  setupCanvas() {
    const resize = () => {
      if (!this.arenaEl || !this.canvas) return;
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

    for (let i = 0; i < 18; i++) {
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

  getUnitCenter(uid) {
    const el = this.unitEls.get(uid);
    if (!el || !this.arenaEl) return { x: (this.stageW || 480) / 2, y: (this.stageH || 540) / 2 };
    const aRect = this.arenaEl.getBoundingClientRect();
    const uRect = el.getBoundingClientRect();
    return {
      x: uRect.left - aRect.left + uRect.width / 2,
      y: uRect.top - aRect.top + uRect.height * 0.46,
    };
  }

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

  spawnBolt(x1, y1, x2, y2, color = '#9ee7ff') {
    const pts = [{ x: x1, y: y1 }];
    const segs = 7;
    for (let i = 1; i < segs; i++) {
      const t = i / segs;
      pts.push({
        x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * 32,
        y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * 22,
      });
    }
    pts.push({ x: x2, y: y2 });
    this.bolts.push({ pts, color, life: 0.34, maxLife: 0.34 });
  }

  spawnBeam(x1, y1, x2, y2, color = '#ff6b35') {
    this.beams.push({ x1, y1, x2, y2, color, life: 0.32, maxLife: 0.32 });
  }

  triggerVfxEffect(vfx, fromUid, targetUid) {
    const from = fromUid ? this.getUnitCenter(fromUid) : null;
    const to = this.getUnitCenter(targetUid);
    const key = vfx || 'slash';

    if (key.includes('fire')) {
      if (from) this.spawnBeam(from.x, from.y, to.x, to.y, '#ff7324');
      this.spawnRing(to.x, to.y, '#ff5e1a', 76, 0.46);
      this.spawnParticles(to.x, to.y, '#ff9d2e', 26, 210, 0.62, -60);
      this.spawnParticles(to.x, to.y, '#dc2626', 14, 140, 0.55, -20);
    } else if (key.includes('lightning')) {
      this.spawnBolt(to.x + (Math.random() - 0.5) * 45, 0, to.x, to.y, '#a5f3fc');
      if (from) this.spawnBolt(from.x, from.y, to.x, to.y, '#fde047');
      this.spawnRing(to.x, to.y, '#7dd3fc', 64, 0.36);
      this.spawnParticles(to.x, to.y, '#e0f2fe', 20, 240, 0.45, 40);
    } else if (key.includes('frost')) {
      if (from) this.spawnBeam(from.x, from.y, to.x, to.y, '#7dd3fc');
      this.spawnRing(to.x, to.y, '#bae6fd', 72, 0.45);
      this.spawnParticles(to.x, to.y, '#bae6fd', 24, 175, 0.58, 90);
    } else if (key.includes('poison') || key.includes('debuff')) {
      this.spawnRing(to.x, to.y, '#65a30d', 64, 0.52);
      this.spawnParticles(to.x, to.y, '#84cc16', 20, 110, 0.72, -55);
    } else if (key.includes('heal') || key.includes('survive')) {
      this.spawnRing(to.x, to.y, '#fde047', 66, 0.52);
      this.spawnParticles(to.x, to.y, '#86efac', 22, 120, 0.70, -110);
    } else if (key.includes('drain')) {
      if (from) this.spawnBeam(to.x, to.y, from.x, from.y, '#e11d48');
      this.spawnRing(to.x, to.y, '#e11d48', 60, 0.42);
      this.spawnParticles(to.x, to.y, '#f43f5e', 18, 150, 0.55, -40);
    } else if (key.includes('ward')) {
      this.spawnRing(to.x, to.y, key.includes('magical') ? '#60a5fa' : '#eab308', 68, 0.52);
      this.spawnParticles(to.x, to.y, '#fef08a', 14, 95, 0.52, -70);
    } else if (key.includes('buff')) {
      const col = key.includes('wind') ? '#67e8f9' : key.includes('crimson') ? '#f87171' : key.includes('emerald') ? '#4ade80' : '#fbbf24';
      this.spawnRing(to.x, to.y, col, 64, 0.48);
      this.spawnParticles(to.x, to.y, col, 18, 120, 0.62, -130);
    } else if (key.includes('counter')) {
      this.spawnSlash(to.x, to.y, '#fef08a', '#f59e0b', 1.3);
      this.spawnRing(to.x, to.y, '#f59e0b', 62, 0.34);
      this.spawnParticles(to.x, to.y, '#fde047', 22, 240, 0.46, 160);
    } else {
      const scale = key.includes('heavy') || key.includes('aoe') ? 1.4 : 1.05;
      this.spawnSlash(to.x, to.y, '#fff5dc', '#dc2626', scale);
      if (scale > 1.15) this.spawnRing(to.x, to.y, '#dc2626', 64, 0.34);
      this.spawnParticles(to.x, to.y, '#f87171', 16, 195, 0.44, 180);
    }
  }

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

  drawVfx(dt) {
    const ctx = this.ctx;
    if (!ctx) return;
    ctx.clearRect(0, 0, this.stageW || 600, this.stageH || 600);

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

  // True vector dash toward exact target position!
  async animateDashTo(attackerUid, targetUid) {
    const el = this.unitEls.get(attackerUid);
    if (!el || this.skipped) return;
    const from = this.getUnitCenter(attackerUid);
    const to = targetUid ? this.getUnitCenter(targetUid) : { x: from.x, y: from.y - 60 };
    const dx = (to.x - from.x) * 0.42;
    const dy = (to.y - from.y) * 0.42;
    const dur = Math.max(90, Math.round(210 / this.speed));

    el.animate(
      [
        { transform: 'translate(0px, 0px) scale(1)' },
        { transform: `translate(${dx}px, ${dy}px) scale(1.14)`, offset: 0.45 },
        { transform: 'translate(0px, 0px) scale(1)' },
      ],
      { duration: dur, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    );
    await this.delay(130);
  }

  animateHit(uid) {
    const el = this.unitEls.get(uid);
    if (!el || this.skipped) return;
    el.classList.remove('anim-hit');
    void el.offsetWidth;
    el.classList.add('anim-hit');
  }

  spawnFloatingText(uid, text, cls = 'float-dmg') {
    if (!this.floatLayer || this.skipped) return;
    const pos = this.getUnitCenter(uid);
    const el = document.createElement('div');
    el.className = `battle-float ${cls}`;
    el.textContent = text;
    el.style.left = `${pos.x + (Math.random() - 0.5) * 20}px`;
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
    await this.delay(480);
    if (this.cutinEl) this.cutinEl.classList.remove('active');
  }

  updateHpBar(uid, hp, maxHp) {
    const st = this.unitState.get(uid);
    if (st) st.hp = hp;
    const fill = this.mountEl.querySelector(`#hpfill-${CSS.escape(uid)}`);
    const txt = this.mountEl.querySelector(`#hptxt-${CSS.escape(uid)}`);
    if (fill) fill.style.width = `${Math.max(0, Math.min(100, Math.round((hp / maxHp) * 100)))}%`;
    if (txt) txt.textContent = `${hp.toLocaleString()} / ${maxHp.toLocaleString()}`;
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

  async playTimeline() {
    for (const ev of this.battle.events) {
      if (this.destroyed) return;
      if (ev.text && this.logEl) this.logEl.textContent = ev.text;

      if (ev.type === 'round') {
        if (this.roundPill) this.roundPill.textContent = `ROUND ${ev.round}`;
        await this.delay(180);
      } else if (ev.type === 'skill') {
        const caster = this.unitState.get(ev.casterUid);
        this.highlightTurn(ev.casterUid);
        if (!this.skipped && caster) {
          sfx.playVfx(ev.vfx);
          await this.showSkillCutIn(caster, ev.skillName, ev.category);
        }
      } else if (ev.type === 'attack') {
        this.highlightTurn(ev.attackerUid);
        if (!this.skipped) {
          sfx.slash();
          await this.animateDashTo(ev.attackerUid, ev.targetUid);
        }
      } else if (ev.type === 'intercept') {
        if (!this.skipped) {
          sfx.ward();
          this.spawnFloatingText(ev.protectorUid, 'GUARD!', 'float-counter');
          await this.animateDashTo(ev.protectorUid, ev.originalTargetUid);
        }
      } else if (ev.type === 'damage') {
        this.updateHpBar(ev.targetUid, ev.hpAfter, ev.maxHp);
        if (!this.skipped) {
          this.animateHit(ev.targetUid);
          this.triggerVfxEffect(ev.vfx, ev.attackerUid, ev.targetUid);
          this.shakeArena(ev.amount > ev.maxHp * 0.35 || ev.isCounter);
          const tag = ev.instakill
            ? `REAPED! ${ev.amount.toLocaleString()}`
            : ev.isCounter
            ? `COUNTER ${ev.amount.toLocaleString()}`
            : `${ev.amount.toLocaleString()}`;
          const cls = ev.instakill ? 'float-kill' : ev.isCounter ? 'float-counter' : 'float-dmg';
          this.spawnFloatingText(ev.targetUid, tag, cls);
          await this.delay(240);
        }
      } else if (ev.type === 'poison_tick') {
        this.updateHpBar(ev.targetUid, ev.hpAfter, ev.maxHp);
        if (!this.skipped) {
          this.triggerVfxEffect('poison', null, ev.targetUid);
          this.spawnFloatingText(ev.targetUid, `PSN ${ev.amount.toLocaleString()}`, 'float-poison');
          await this.delay(210);
        }
      } else if (ev.type === 'paralyzed') {
        if (!this.skipped) {
          this.spawnFloatingText(ev.unitUid, 'PARALYZED', 'float-debuff');
          await this.delay(220);
        }
      } else if (ev.type === 'survive') {
        if (!this.skipped) {
          this.triggerVfxEffect('survive', null, ev.unitUid);
          this.spawnFloatingText(ev.unitUid, '1 HP!', 'float-heal');
          await this.delay(260);
        }
      } else if (ev.type === 'heal') {
        this.updateHpBar(ev.targetUid, ev.hpAfter, ev.maxHp);
        if (!this.skipped) {
          this.triggerVfxEffect('heal', ev.casterUid, ev.targetUid);
          sfx.heal();
          this.spawnFloatingText(ev.targetUid, `+${ev.amount.toLocaleString()}`, 'float-heal');
          await this.delay(170);
        }
      } else if (ev.type === 'buff') {
        for (const uid of ev.targetUids) {
          this.setBadge(uid, `buff_${ev.stats.join('')}`, `▲${ev.stats.map((s) => s[0].toUpperCase()).join('/')}`, 'pip-buff');
          if (!this.skipped) {
            this.triggerVfxEffect(ev.vfx, ev.casterUid, uid);
            this.spawnFloatingText(uid, `+${ev.stats.map((s) => s.toUpperCase()).join('/')}`, 'float-buff');
          }
        }
        await this.delay(220);
      } else if (ev.type === 'ward') {
        for (const uid of ev.targetUids) {
          this.setWardIcon(uid, ev.wardType);
          this.setBadge(uid, `ward_${ev.wardType}`, ev.wardType === 'magical' ? 'MWARD' : 'PWARD', 'pip-ward');
          if (!this.skipped) {
            this.triggerVfxEffect(ev.vfx, ev.casterUid, uid);
            this.spawnFloatingText(uid, `${ev.percent}% WARD`, 'float-buff');
          }
        }
        await this.delay(220);
      } else if (ev.type === 'debuff') {
        for (const uid of ev.targetUids) {
          this.setBadge(uid, `deb_${ev.stats.join('')}`, `▼${ev.stats.map((s) => s[0].toUpperCase()).join('/')}`, 'pip-debuff');
          if (!this.skipped) {
            this.triggerVfxEffect(ev.vfx, ev.casterUid, uid);
            this.spawnFloatingText(uid, `-${ev.stats.map((s) => s.toUpperCase()).join('/')}`, 'float-debuff');
          }
        }
        await this.delay(220);
      } else if (ev.type === 'afflict') {
        this.setBadge(ev.targetUid, ev.afflictType, ev.afflictType === 'paralyze' ? 'PARA' : 'PSN', 'pip-debuff');
        if (!this.skipped) {
          this.spawnFloatingText(ev.targetUid, ev.afflictType.toUpperCase(), 'float-poison');
          await this.delay(160);
        }
      } else if (ev.type === 'death') {
        this.markDead(ev.unitUid);
        await this.delay(210);
      } else if (ev.type === 'result') {
        this.highlightTurn(null);
        const won = ev.winner === 'player';
        if (won) sfx.victory();
        else sfx.defeat();

        if (this.logEl) {
          this.logEl.innerHTML = `<strong class="${won ? 'text-gold' : 'text-crimson'}">${
            won ? 'VICTORY!' : this.battle.initial.isRaid ? 'RAID COMPLETE' : 'DEFEAT'
          }</strong> · ${ev.rounds}R · Dmg: <strong>${ev.totalPlayerDamage.toLocaleString()}</strong>`;
        }
        if (this.resultActionsEl) {
          this.resultActionsEl.classList.remove('hidden');
          this.resultActionsEl.innerHTML = `<button class="btn-primary" id="btn-battle-continue">Continue</button>`;
          this.resultActionsEl.querySelector('#btn-battle-continue').addEventListener('click', () => {
            window.removeEventListener('resize', this._onResize);
            this.destroy();
            if (this.onComplete) this.onComplete(this.battle);
          });
        }
      }
    }
  }
}
