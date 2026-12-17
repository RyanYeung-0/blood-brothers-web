// High-Dopamine 60fps Canvas Blood Pact Summoning Ceremony & Interactive Parchment Card Reveal

import { TEMPLATE_BY_ID, RARITY_META, RARITY_ORDER } from '../data/roster.js';
import { computeFamiliarStats, getDisplayName, getEffectiveRarity } from '../engine/state.js';
import { sfx } from '../engine/sfx.js';

const RARITY_THEMES = {
  common: { primary: '#cbd5e1', secondary: '#94a3b8', glow: 'rgba(203, 213, 225, 0.55)', label: 'SUMMONING' },
  uncommon: { primary: '#4ade80', secondary: '#22c55e', glow: 'rgba(74, 222, 128, 0.6)', label: 'SUMMONING' },
  rare: { primary: '#60a5fa', secondary: '#2563eb', glow: 'rgba(96, 165, 250, 0.7)', label: 'SUMMONING' },
  epic: { primary: '#c084fc', secondary: '#9333ea', glow: 'rgba(168, 85, 247, 0.85)', label: 'SUMMONING' },
  legendary: { primary: '#ffe08a', secondary: '#f59e0b', glow: 'rgba(255, 224, 138, 0.9)', label: 'SUMMONING' },
  mythic: { primary: '#ff4d57', secondary: '#ffe08a', glow: 'rgba(255, 77, 87, 0.95)', label: 'SUMMONING' },
};

function getHighestRarity(drawn) {
  let best = 'common';
  for (const inst of drawn) {
    const tpl = TEMPLATE_BY_ID[inst.templateId];
    if (!tpl) continue;
    const r = getEffectiveRarity(tpl, inst.stars);
    if (RARITY_ORDER.indexOf(r) > RARITY_ORDER.indexOf(best)) best = r;
  }
  return best;
}

export function playPactCeremony(drawnInstances, onComplete) {
  if (!drawnInstances || drawnInstances.length === 0) {
    if (onComplete) onComplete();
    return;
  }

  const bestRar = getHighestRarity(drawnInstances);
  const theme = RARITY_THEMES[bestRar] || RARITY_THEMES.rare;
  const isHighPull = ['epic', 'legendary', 'mythic'].includes(bestRar);

  const backdrop = document.createElement('div');
  backdrop.className = 'ceremony-backdrop';
  backdrop.style.backgroundImage = "url('./art/bg/abyss_cathedral.webp')";
  backdrop.innerHTML = `
    <canvas class="ceremony-canvas"></canvas>
    <div class="ceremony-flash"></div>

    <div class="ceremony-altar-hud">
      <div class="ceremony-kicker">BLOOD PACT ALTAR</div>
      <div class="ceremony-headline">SUMMONING...</div>
      <button class="gbtn gbtn-iron gbtn-sm ceremony-skip-btn" id="btn-ceremony-skip">SKIP</button>
    </div>

    <div class="ceremony-reveal-stage hidden">
      <div class="ceremony-reveal-header">
        <div class="ceremony-kicker">TAP TO UNSEAL</div>
        <div class="ceremony-headline">
          ${drawnInstances.length} Pact${drawnInstances.length > 1 ? 's' : ''} Bound
        </div>
      </div>

      <div class="ceremony-cards-row ${drawnInstances.length === 1 ? 'is-single' : 'is-multi'}">
        ${drawnInstances
          .map((inst, idx) => {
            const tpl = TEMPLATE_BY_ID[inst.templateId];
            const rar = getEffectiveRarity(tpl, inst.stars);
            const rarMeta = RARITY_META[rar] || RARITY_META.common;
            const stats = computeFamiliarStats(inst);
            const bannerTxt = rar === 'mythic' ? 'MYTHIC!' : rar === 'legendary' ? 'LEGENDARY!' : rar === 'epic' ? 'EPIC!' : '';
            const starsStr = '★'.repeat(inst.stars) + '☆'.repeat(Math.max(0, (tpl.maxStars || 1) - inst.stars));
            return `
              <div class="pact-flip-card rar-${rar}" data-card-idx="${idx}" style="--rar-col:${rarMeta.color}">
                <div class="pact-flip-inner">
                  <div class="pact-card-back">
                    <div class="pact-back-crest">
                      <img src="./art/ui/circle_blue.webp" class="pact-back-sigil" alt="" />
                      <div class="pact-wax-medallion">PACT</div>
                    </div>
                    <span class="pact-tap-hint">TAP TO UNSEAL</span>
                  </div>

                  <div class="pact-card-front">
                    ${bannerTxt ? `<div class="pact-rarity-ribbon ribbon-${rar}">${bannerTxt}</div>` : ''}
                    <div class="pact-front-art-wrap">
                      <img src="${tpl.img}" alt="${tpl.name}" class="pact-front-art" />
                      <div class="pact-coin-mini rar-${rar}">${rarMeta.short}</div>
                      <div class="pact-stars-mini">${starsStr}</div>
                    </div>
                    <div class="pact-front-name">${getDisplayName(inst)}</div>
                    <div class="pact-front-sub">${tpl.race} · ${tpl.role}</div>
                    <div class="pact-front-stats">
                      <span>HP ${stats.hp.toLocaleString()}</span>
                      <span>ATK ${stats.atk.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>

      <div class="ceremony-footer-actions">
        <button class="gbtn gbtn-gold" id="btn-ceremony-reveal-all">${drawnInstances.length === 1 ? 'UNSEAL PACT' : 'REVEAL ALL'}</button>
        <button class="gbtn gbtn-gold hidden" id="btn-ceremony-done">CLAIM &amp; CONTINUE</button>
      </div>
    </div>
  `;

  document.body.appendChild(backdrop);

  const canvas = backdrop.querySelector('.ceremony-canvas');
  const ctx = canvas.getContext('2d');
  const flashEl = backdrop.querySelector('.ceremony-flash');
  const altarHud = backdrop.querySelector('.ceremony-altar-hud');
  const revealStage = backdrop.querySelector('.ceremony-reveal-stage');

  let width = 0;
  let height = 0;
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = backdrop.clientWidth || window.innerWidth;
    height = backdrop.clientHeight || window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  // Ascending Web Audio climax
  sfx.tone(150, 320, 0.55, 'triangle', 0.12, 0);
  sfx.tone(240, 540, 0.65, 'sine', 0.11, 0.35);
  sfx.tone(360, 880, 0.72, 'triangle', 0.13, 0.78);
  if (isHighPull) {
    sfx.tone(520, 1240, 0.65, 'sawtooth', 0.08, 1.05);
  }

  let phase = 'altar'; // 'altar' | 'reveal'
  let startTime = performance.now();
  let rafId = null;
  let destroyed = false;

  const particles = Array.from({ length: 84 }, () => ({
    angle: Math.random() * Math.PI * 2,
    radius: 50 + Math.random() * 240,
    speed: 0.4 + Math.random() * 1.4,
    size: 1.5 + Math.random() * 3.5,
    yOff: (Math.random() - 0.5) * 260,
    alpha: 0.3 + Math.random() * 0.7,
    hueShift: Math.random() > 0.4,
  }));

  const bursts = [];

  function spawnSparkBurst(x, y, color, count = 28) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 2.4 + Math.random() * 6.5;
      bursts.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 1.2,
        life: 1,
        decay: 0.022 + Math.random() * 0.02,
        size: 2 + Math.random() * 4,
        color,
      });
    }
  }

  function drawLightning(cx, cy, radius, color, branches = 4) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.lineWidth = 2;
    for (let b = 0; b < branches; b++) {
      let ang = Math.random() * Math.PI * 2;
      let px = cx;
      let py = cy;
      ctx.beginPath();
      ctx.moveTo(px, py);
      const segs = 6;
      for (let s = 1; s <= segs; s++) {
        const r = (radius * s) / segs;
        ang += (Math.random() - 0.5) * 0.52;
        px = cx + Math.cos(ang) * r;
        py = cy + Math.sin(ang) * r;
        ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSummoningCircle(cx, cy, baseR, t, progress) {
    const pulse = 1 + Math.sin(t * 9) * 0.03 + progress * 0.14;
    const r = baseR * pulse;

    ctx.save();
    ctx.translate(cx, cy);

    // Ambient radial glow
    const grad = ctx.createRadialGradient(0, 0, r * 0.05, 0, 0, r * 1.45);
    grad.addColorStop(0, theme.glow);
    grad.addColorStop(0.55, 'rgba(120, 18, 26, 0.22)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
    ctx.fill();

    // Outer spinning rune ring
    ctx.save();
    ctx.rotate(t * (1.1 + progress * 2.2));
    ctx.strokeStyle = theme.primary;
    ctx.shadowColor = theme.primary;
    ctx.shadowBlur = 16;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([12, 8]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Rune ticks
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.88, Math.sin(a) * r * 0.88);
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.stroke();
    }
    ctx.restore();

    // Inner counter-rotating arcane hexagram
    ctx.save();
    ctx.rotate(-t * (1.6 + progress * 2.6));
    ctx.strokeStyle = theme.secondary;
    ctx.shadowColor = theme.secondary;
    ctx.shadowBlur = 12;
    ctx.lineWidth = 2.2;
    for (let tri = 0; tri < 2; tri++) {
      ctx.beginPath();
      for (let i = 0; i <= 3; i++) {
        const a = (i / 3) * Math.PI * 2 + (tri * Math.PI) / 3;
        const x = Math.cos(a) * r * 0.72;
        const y = Math.sin(a) * r * 0.72;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();

    // Core orb building energy
    const orbR = 16 + progress * 34 + Math.sin(t * 16) * 4;
    const orbGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, orbR);
    orbGrad.addColorStop(0, '#ffffff');
    orbGrad.addColorStop(0.45, theme.primary);
    orbGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = orbGrad;
    ctx.beginPath();
    ctx.arc(0, 0, orbR, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function enterRevealPhase() {
    if (phase === 'reveal' || destroyed) return;
    phase = 'reveal';
    altarHud.classList.add('hidden');
    flashEl.classList.add('active');
    sfx.impact(isHighPull);
    if (isHighPull) sfx.lightning();
    spawnSparkBurst(width / 2, height / 2, theme.primary, 52);
    spawnSparkBurst(width / 2, height / 2, '#ffffff', 22);

    setTimeout(() => {
      if (destroyed) return;
      revealStage.classList.remove('hidden');
    }, 180);
  }

  function tick(now) {
    if (destroyed) return;
    const elapsed = (now - startTime) / 1000;
    const cx = width / 2;
    const cy = height / 2;

    ctx.clearRect(0, 0, width, height);

    if (phase === 'altar') {
      const duration = 1.65;
      const progress = Math.min(1, elapsed / duration);
      const circleR = Math.min(width, height) * 0.26;
      drawSummoningCircle(cx, cy, circleR, elapsed, progress);

      // Rising spiraling particles
      for (const p of particles) {
        p.angle += 0.02 + progress * 0.05;
        p.radius = Math.max(12, p.radius - (0.6 + progress * 2.8));
        if (p.radius <= 14) p.radius = 120 + Math.random() * 160;
        const px = cx + Math.cos(p.angle) * p.radius;
        const py = cy + Math.sin(p.angle) * p.radius * 0.72 - progress * 24;
        ctx.fillStyle = p.hueShift ? theme.primary : theme.secondary;
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Crackling lightning intensifies
      if (progress > 0.25 && Math.random() < 0.22 + progress * 0.45) {
        drawLightning(cx, cy, circleR * (0.9 + progress * 0.65), theme.primary, isHighPull ? 5 : 3);
      }

      if (progress >= 1) {
        enterRevealPhase();
      }
    } else {
      // Subtle ambient embers behind cards
      for (const p of particles) {
        p.yOff -= 0.75 * p.speed;
        if (p.yOff < -height * 0.55) p.yOff = height * 0.55;
        const px = cx + Math.cos(p.angle + elapsed * 0.2) * (width * 0.42);
        const py = cy + p.yOff;
        ctx.fillStyle = p.hueShift ? theme.primary : theme.secondary;
        ctx.globalAlpha = p.alpha * 0.45;
        ctx.beginPath();
        ctx.arc(px, py, p.size * 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Update & render sparkle bursts
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.x += b.vx;
      b.y += b.vy;
      b.vy += 0.09;
      b.life -= b.decay;
      if (b.life <= 0) {
        bursts.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = b.life;
      ctx.fillStyle = b.color;
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.size * b.life, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    rafId = requestAnimationFrame(tick);
  }

  rafId = requestAnimationFrame(tick);

  function flipCard(cardEl) {
    if (cardEl.classList.contains('flipped')) return;
    cardEl.classList.add('flipped');
    const idx = Number(cardEl.dataset.cardIdx);
    const inst = drawnInstances[idx];
    const tpl = TEMPLATE_BY_ID[inst.templateId];
    const rar = getEffectiveRarity(tpl, inst.stars);
    const rect = cardEl.getBoundingClientRect();
    const bRect = backdrop.getBoundingClientRect();
    const x = rect.left - bRect.left + rect.width / 2;
    const y = rect.top - bRect.top + rect.height / 2;
    const col = (RARITY_THEMES[rar] || RARITY_THEMES.rare).primary;
    spawnSparkBurst(x, y, col, ['legendary', 'mythic'].includes(rar) ? 54 : rar === 'epic' ? 36 : 22);
    // Rarity-colored light flash at unseal (no pre-unseal spoiler)
    if (flashEl) {
      flashEl.style.background = `radial-gradient(circle, ${col} 0%, transparent 72%)`;
      flashEl.classList.remove('active');
      void flashEl.offsetWidth;
      flashEl.classList.add('active');
    }
    // Coffin creak + rarity sting
    sfx.tone(110, 82, 0.14, 'sawtooth', 0.06, 0);
    if (['legendary', 'mythic'].includes(rar)) {
      sfx.victory();
    } else if (rar === 'epic') {
      sfx.ritual();
    } else {
      sfx.buff();
    }
    // Show CLAIM only once every card has been revealed
    const remaining = backdrop.querySelectorAll('.pact-flip-card:not(.flipped)').length;
    if (remaining === 0) {
      backdrop.querySelector('#btn-ceremony-reveal-all')?.classList.add('hidden');
      backdrop.querySelector('#btn-ceremony-done')?.classList.remove('hidden');
      const kicker = backdrop.querySelector('.ceremony-reveal-header .ceremony-kicker');
      if (kicker) kicker.textContent = 'PACT UNSEALED';
    }
  }

  function closeCeremony() {
    if (destroyed) return;
    destroyed = true;
    if (rafId) cancelAnimationFrame(rafId);
    window.removeEventListener('resize', resize);
    backdrop.remove();
    if (onComplete) onComplete();
  }

  backdrop.querySelector('#btn-ceremony-skip').addEventListener('click', (e) => {
    e.stopPropagation();
    enterRevealPhase();
  });

  // Clicking backdrop during altar phase skips cleanly to reveal
  backdrop.addEventListener('click', (e) => {
    if (phase === 'altar' && e.target === canvas) {
      enterRevealPhase();
    }
  });

  backdrop.querySelectorAll('.pact-flip-card').forEach((cardEl) => {
    cardEl.addEventListener('click', () => flipCard(cardEl));
  });

  backdrop.querySelector('#btn-ceremony-reveal-all').addEventListener('click', () => {
    const unflipped = Array.from(backdrop.querySelectorAll('.pact-flip-card:not(.flipped)'));
    unflipped.forEach((el, i) => {
      setTimeout(() => {
        if (!destroyed) flipCard(el);
      }, i * 110);
    });
  });

  backdrop.querySelector('#btn-ceremony-done').addEventListener('click', closeCeremony);
}
