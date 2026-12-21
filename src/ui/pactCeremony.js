// Authentic Blood Brothers Gothic Coffin Pact Summoning Ceremony
// Modeled directly on the Tier Pact coffin-opening animation (crimson/gold baroque coffin,
// jagged black-inked crypt frame, vertical god-ray burst, full-frame familiar + 3D rarity orb).

import { TEMPLATE_BY_ID, RARITY_META } from '../data/roster.js';
import { computeFamiliarStats, getDisplayName, getEffectiveRarity } from '../engine/state.js';
import { sfx } from '../engine/sfx.js';

const RARITY_THEMES = {
  common:    { beam: '#d8dde6', glow: 'rgba(216, 221, 230, 0.55)', orbHi: '#f1f5f9', orbMid: '#64748b', orbLo: '#1e293b', special: '' },
  uncommon:  { beam: '#6ee7b7', glow: 'rgba(74, 222, 128, 0.65)',  orbHi: '#bbf7d0', orbMid: '#16a34a', orbLo: '#052e16', special: '' },
  rare:      { beam: '#7dd3fc', glow: 'rgba(56, 189, 248, 0.72)',  orbHi: '#dbeafe', orbMid: '#2563eb', orbLo: '#172554', special: '' },
  epic:      { beam: '#f87171', glow: 'rgba(220, 38, 38, 0.8)',    orbHi: '#fecaca', orbMid: '#b91c1c', orbLo: '#450a0a', special: 'SPECIAL' },
  legendary: { beam: '#fde047', glow: 'rgba(250, 204, 21, 0.9)',   orbHi: '#fef9c3', orbMid: '#d97706', orbLo: '#451a03', special: 'SPECIAL' },
  mythic:    { beam: '#fff7d6', glow: 'rgba(255, 220, 120, 0.95)', orbHi: '#ffffff', orbMid: '#f59e0b', orbLo: '#7f1d1d', special: 'SPECIAL' },
};

// Heavy black-inked jagged rocky crypt vignette matching original BB frames
const CRYPT_ROCK_FRAME = `
  <svg class="bb-coffin-rocks" viewBox="0 0 390 700" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0,0 L165,0 L142,24 L118,20 L102,48 L86,58 L78,94 L56,112 L50,152 L34,180 L28,225 L14,260 L0,295 Z" fill="#090706" stroke="#2c221b" stroke-width="2"/>
    <path d="M0,0 L125,0 L104,18 L82,36 L68,72 L46,96 L38,136 L20,175 L12,220 L0,248 Z" fill="#17110d" opacity="0.72"/>
    <path d="M390,0 L285,0 L312,22 L338,44 L354,88 L372,135 L390,192 Z" fill="#090706" stroke="#2c221b" stroke-width="2"/>
    <path d="M390,700 L225,700 L248,668 L272,642 L292,602 L318,568 L340,518 L366,472 L390,418 Z" fill="#090706" stroke="#2c221b" stroke-width="2"/>
    <path d="M390,700 L265,700 L286,672 L310,640 L338,596 L362,550 L390,492 Z" fill="#17110d" opacity="0.72"/>
    <path d="M0,700 L95,700 L68,668 L44,625 L24,578 L0,520 Z" fill="#090706" stroke="#2c221b" stroke-width="2"/>
  </svg>`;

// Hand-inked gothic hexagonal crimson & antique-gold baroque coffin (matching hq1.jpg)
const COFFIN_SVG = `
  <svg class="bb-coffin-svg" viewBox="0 0 260 440" aria-hidden="true">
    <defs>
      <linearGradient id="cofGold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#fff5c0"/>
        <stop offset="28%" stop-color="#dfb24c"/>
        <stop offset="56%" stop-color="#8c6218"/>
        <stop offset="82%" stop-color="#f3d478"/>
        <stop offset="100%" stop-color="#5e3c09"/>
      </linearGradient>
      <linearGradient id="cofWood" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#590906"/>
        <stop offset="22%" stop-color="#b82418"/>
        <stop offset="52%" stop-color="#d63322"/>
        <stop offset="78%" stop-color="#8f140c"/>
        <stop offset="100%" stop-color="#470604"/>
      </linearGradient>
      <linearGradient id="cofInner" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#d82d1e"/>
        <stop offset="55%" stop-color="#a81b12"/>
        <stop offset="100%" stop-color="#5c0a06"/>
      </linearGradient>
    </defs>
    <!-- Ground shadow -->
    <ellipse cx="130" cy="422" rx="92" ry="14" fill="rgba(0,0,0,0.72)"/>
    <!-- Outer heavy bevel gold rim -->
    <polygon points="74,16 186,16 244,116 196,422 64,422 16,116" fill="url(#cofGold)" stroke="#0d0603" stroke-width="6" stroke-linejoin="round"/>
    <!-- Inner recessed bevel -->
    <polygon points="82,30 178,30 228,118 184,406 76,406 32,118" fill="#2b0402" stroke="#1a0602" stroke-width="3"/>
    <!-- Crimson wood lid -->
    <polygon points="88,38 172,38 218,120 176,398 84,398 42,120" fill="url(#cofWood)" stroke="#0d0603" stroke-width="3"/>
    <polygon points="94,48 166,48 206,122 168,388 92,388 54,122" fill="url(#cofInner)" opacity="0.85"/>
    <!-- Ink woodgrain vertical strokes -->
    <g stroke="#2a0302" stroke-linecap="round" opacity="0.65">
      <line x1="78" y1="90" x2="96" y2="380" stroke-width="2.4"/>
      <line x1="102" y1="48" x2="108" y2="388" stroke-width="1.8"/>
      <line x1="128" y1="44" x2="128" y2="392" stroke-width="3"/>
      <line x1="154" y1="50" x2="148" y2="386" stroke-width="2"/>
      <line x1="176" y1="92" x2="162" y2="378" stroke-width="2.5"/>
      <line x1="115" y1="120" x2="117" y2="290" stroke-width="1.2"/>
      <line x1="142" y1="105" x2="140" y2="310" stroke-width="1.4"/>
    </g>
    <!-- Ornate top baroque crest -->
    <path d="M84,42 Q108,76 130,44 Q152,76 176,42 Q160,62 130,68 Q100,62 84,42 Z" fill="url(#cofGold)" stroke="#0d0603" stroke-width="2.5"/>
    <path d="M130,24 C140,34 146,48 130,62 C114,48 120,34 130,24 Z" fill="url(#cofGold)" stroke="#0d0603" stroke-width="2.2"/>
    <!-- Corner filigree brackets -->
    <path d="M48,120 Q72,118 68,148 Q58,136 48,120 Z" fill="url(#cofGold)" stroke="#0d0603" stroke-width="2.2"/>
    <path d="M212,120 Q188,118 192,148 Q202,136 212,120 Z" fill="url(#cofGold)" stroke="#0d0603" stroke-width="2.2"/>
    <path d="M62,285 Q88,295 86,348 Q98,358 84,386 Q72,330 62,285 Z" fill="url(#cofGold)" stroke="#0d0603" stroke-width="2.2"/>
    <path d="M198,285 Q172,295 174,348 Q162,358 176,386 Q188,330 198,285 Z" fill="url(#cofGold)" stroke="#0d0603" stroke-width="2.2"/>
    <!-- Specular glint -->
    <line x1="76" y1="22" x2="184" y2="22" stroke="rgba(255,255,240,0.85)" stroke-width="2.5" stroke-linecap="round"/>
  </svg>`;

function renderFaceSummaryCard(inst) {
  const tpl = TEMPLATE_BY_ID[inst.templateId];
  const rar = getEffectiveRarity(tpl, inst.stars);
  const rarMeta = RARITY_META[rar] || RARITY_META.common;
  return `
    <div class="bbr-face-card ${['legendary', 'mythic'].includes(rar) ? 'is-seed' : rar === 'epic' ? 'is-base' : ''}" style="--ft-c:${rarMeta.color}">
      <img src="${tpl.img}" alt="${tpl.name}" class="bbr-face-img" />
      <span class="bbr-face-orb">${rarMeta.short}</span>
      <span class="bbr-face-lv">LV${inst.level}</span>
    </div>`;
}

export function playPactCeremony(drawnInstances, onComplete) {
  if (!drawnInstances || drawnInstances.length === 0) {
    if (onComplete) onComplete();
    return;
  }

  let curIdx = 0;
  let stage = 'coffin'; // 'coffin' | 'opening' | 'revealed' | 'summary'
  let destroyed = false;
  let rafId = null;

  const backdrop = document.createElement('div');
  backdrop.className = 'bb-coffin-backdrop';
  backdrop.innerHTML = `
    <div class="bb-coffin-ambient" style="background-image:url('./art/bg/cave01.webp')"></div>
    <div class="bb-coffin-shell" style="background-image:url('./art/bg/cave01.webp')">
      <canvas class="bb-coffin-canvas"></canvas>
      <div class="bb-coffin-rays" id="cof-rays"></div>
      <div class="bb-coffin-flash" id="cof-flash"></div>
      ${CRYPT_ROCK_FRAME}

      <div class="bb-coffin-topbar">
        <span class="bb-coffin-counter" id="cof-counter">${drawnInstances.length > 1 ? `1 / ${drawnInstances.length}` : 'BLOOD PACT'}</span>
        ${drawnInstances.length > 1 ? `<button class="gbtn gbtn-iron gbtn-sm" id="cof-skip-all">Skip All</button>` : ''}
      </div>

      <!-- Phase 1: Ornate Coffin -->
      <div class="bb-coffin-center" id="cof-closed">
        <div class="bb-coffin-tap" id="cof-tap-area" role="button" tabindex="0" aria-label="Open coffin">
          ${COFFIN_SVG}
          <div class="bb-coffin-seam-glow"></div>
        </div>
        <div class="bb-coffin-hint">Tap Coffin to Open</div>
      </div>

      <!-- Phase 2: Full-Frame Reveal (hq2/hq3) -->
      <div class="bb-coffin-reveal hidden" id="cof-reveal">
        <div class="bb-rev-special hidden" id="cof-special"><span>SPECIAL</span></div>
        <div class="bb-rev-figure-wrap">
          <img class="bb-rev-figure" id="cof-fig" src="" alt="" />
        </div>
        <div class="bb-rev-orb" id="cof-orb"></div>
        <div class="bb-rev-plate">
          <div class="bb-rev-stars" id="cof-stars"></div>
          <div class="bb-rev-name" id="cof-name"></div>
          <div class="bb-rev-meta" id="cof-meta"></div>
        </div>
      </div>

      <!-- Multi-draw Summary -->
      <div class="bb-coffin-summary hidden" id="cof-summary">
        <div class="bb-sum-title">${drawnInstances.length} Familiars Bound</div>
        <div class="bbr-face-grid bb-sum-grid">
          ${drawnInstances.map(renderFaceSummaryCard).join('')}
        </div>
      </div>

      <div class="bb-coffin-footer">
        <div class="bb-coffin-actions" id="cof-actions">
          <button class="gbtn gbtn-gold bb-cof-cta" id="cof-cta">Open Pact</button>
        </div>
        <div class="bbr-wordmark-bar">BLOOD BROTHERS</div>
      </div>
    </div>
  `;

  document.body.appendChild(backdrop);

  const shell = backdrop.querySelector('.bb-coffin-shell');
  const canvas = backdrop.querySelector('.bb-coffin-canvas');
  const ctx = canvas.getContext('2d');
  const raysEl = backdrop.querySelector('#cof-rays');
  const flashEl = backdrop.querySelector('#cof-flash');
  const counterEl = backdrop.querySelector('#cof-counter');
  const closedEl = backdrop.querySelector('#cof-closed');
  const tapEl = backdrop.querySelector('#cof-tap-area');
  const revealEl = backdrop.querySelector('#cof-reveal');
  const specialEl = backdrop.querySelector('#cof-special');
  const figEl = backdrop.querySelector('#cof-fig');
  const orbEl = backdrop.querySelector('#cof-orb');
  const starsEl = backdrop.querySelector('#cof-stars');
  const nameEl = backdrop.querySelector('#cof-name');
  const metaEl = backdrop.querySelector('#cof-meta');
  const summaryEl = backdrop.querySelector('#cof-summary');
  const ctaEl = backdrop.querySelector('#cof-cta');
  const skipBtn = backdrop.querySelector('#cof-skip-all');

  let width = 390;
  let height = 700;
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = shell.clientWidth || 390;
    height = shell.clientHeight || 700;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  // Ambient dust + burst sparks
  const dust = Array.from({ length: 34 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 1 + Math.random() * 2.4,
    vy: 0.0004 + Math.random() * 0.001,
    a: 0.25 + Math.random() * 0.55,
  }));
  const sparks = [];

  function spawnBurst(color, count = 48) {
    const cx = width * 0.5;
    const cy = height * 0.46;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.2 + Math.random() * 8;
      sparks.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.5,
        life: 1,
        decay: 0.015 + Math.random() * 0.02,
        r: 2 + Math.random() * 4.5,
        col: color,
      });
    }
  }

  function tick() {
    if (destroyed) return;
    ctx.clearRect(0, 0, width, height);

    for (const d of dust) {
      d.y -= d.vy;
      if (d.y < -0.02) { d.y = 1.02; d.x = Math.random(); }
      ctx.globalAlpha = d.a;
      ctx.fillStyle = '#ffe8a8';
      ctx.beginPath();
      ctx.arc(d.x * width, d.y * height, d.r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.08;
      p.life -= p.decay;
      if (p.life <= 0) { sparks.splice(i, 1); continue; }
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.col;
      ctx.shadowColor = p.col;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    ctx.globalAlpha = 1;
    rafId = requestAnimationFrame(tick);
  }
  rafId = requestAnimationFrame(tick);

  function showCoffin(idx) {
    stage = 'coffin';
    curIdx = idx;
    if (counterEl) {
      counterEl.textContent = drawnInstances.length > 1 ? `${idx + 1} / ${drawnInstances.length}` : 'BLOOD PACT';
    }
    closedEl.classList.remove('hidden', 'is-shaking');
    revealEl.classList.add('hidden', 'is-entered');
    summaryEl.classList.add('hidden');
    raysEl.classList.remove('active');
    raysEl.style.removeProperty('--ray-c');
    ctaEl.textContent = 'Open Pact';
    ctaEl.disabled = false;
  }

  function openCurrentCoffin() {
    if (stage !== 'coffin' || destroyed) return;
    stage = 'opening';
    ctaEl.disabled = true;
    closedEl.classList.add('is-shaking');

    const inst = drawnInstances[curIdx];
    const tpl = TEMPLATE_BY_ID[inst.templateId];
    const rar = getEffectiveRarity(tpl, inst.stars);
    const rarMeta = RARITY_META[rar] || RARITY_META.common;
    const theme = RARITY_THEMES[rar] || RARITY_THEMES.common;
    const stats = computeFamiliarStats(inst);

    // Creak SFX
    sfx.tone(110, 72, 0.22, 'sawtooth', 0.06, 0);
    sfx.tone(240, 580, 0.34, 'triangle', 0.08, 0.14);

    setTimeout(() => {
      if (destroyed) return;
      stage = 'revealed';

      // Flash + vertical god rays (hq2.jpg)
      raysEl.style.setProperty('--ray-c', theme.beam);
      raysEl.style.setProperty('--ray-glow', theme.glow);
      raysEl.classList.add('active');
      flashEl.style.background = `radial-gradient(circle at 50% 45%, #fff 0%, ${theme.beam} 38%, transparent 74%)`;
      flashEl.classList.remove('active');
      void flashEl.offsetWidth;
      flashEl.classList.add('active');

      spawnBurst(theme.beam, ['legendary', 'mythic'].includes(rar) ? 72 : rar === 'epic' ? 48 : 28);

      if (['legendary', 'mythic'].includes(rar)) sfx.victory();
      else if (rar === 'epic') sfx.ritual();
      else sfx.buff();

      // Populate full-frame reveal
      closedEl.classList.add('hidden');
      figEl.src = tpl.img;
      figEl.alt = tpl.name;
      orbEl.textContent = rarMeta.short;
      orbEl.style.setProperty('--orb-hi', theme.orbHi);
      orbEl.style.setProperty('--orb-mid', theme.orbMid);
      orbEl.style.setProperty('--orb-lo', theme.orbLo);
      orbEl.className = `bb-rev-orb is-${rar}`;
      specialEl.classList.toggle('hidden', !theme.special);
      starsEl.innerHTML = '★'.repeat(inst.stars) + `<span class="dim">${'★'.repeat(Math.max(0, (tpl.maxStars || 1) - inst.stars))}</span>`;
      nameEl.textContent = getDisplayName(inst);
      metaEl.textContent = `${tpl.race} · HP ${stats.hp.toLocaleString()} · ATK ${stats.atk.toLocaleString()}`;

      revealEl.classList.remove('hidden');
      void revealEl.offsetWidth;
      revealEl.classList.add('is-entered');

      const hasMore = curIdx + 1 < drawnInstances.length;
      ctaEl.textContent = hasMore ? `Next Pact (${curIdx + 2}/${drawnInstances.length})` : 'Claim & Continue';
      ctaEl.disabled = false;
    }, 420);
  }

  function showSummary() {
    stage = 'summary';
    closedEl.classList.add('hidden');
    revealEl.classList.add('hidden');
    raysEl.classList.remove('active');
    summaryEl.classList.remove('hidden');
    if (skipBtn) skipBtn.classList.add('hidden');
    if (counterEl) counterEl.textContent = 'PACT SUMMARY';
    ctaEl.textContent = 'Claim & Continue';
    ctaEl.disabled = false;
  }

  function closeCeremony() {
    if (destroyed) return;
    destroyed = true;
    if (rafId) cancelAnimationFrame(rafId);
    window.removeEventListener('resize', resize);
    backdrop.remove();
    if (onComplete) onComplete();
  }

  tapEl.addEventListener('click', openCurrentCoffin);
  revealEl.addEventListener('click', () => {
    if (stage !== 'revealed') return;
    if (curIdx + 1 < drawnInstances.length) showCoffin(curIdx + 1);
    else closeCeremony();
  });
  ctaEl.addEventListener('click', () => {
    if (stage === 'coffin') openCurrentCoffin();
    else if (stage === 'revealed') {
      if (curIdx + 1 < drawnInstances.length) showCoffin(curIdx + 1);
      else closeCeremony();
    } else if (stage === 'summary') closeCeremony();
  });
  skipBtn?.addEventListener('click', showSummary);

  showCoffin(0);
}
