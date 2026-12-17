// Evolution Fusion Ceremony — Spawn + Seed fly onto the arcane circle, collide in a blood-gold
// flash and reveal the evolved parchment card with stamped stars and counting-up stats.
import { TEMPLATE_BY_ID } from '../data/roster.js';
import { computeFamiliarStats, getDisplayName, getEffectiveRarity } from '../engine/state.js';
import { sfx } from '../engine/sfx.js';

function cardHtml(inst, extraCls = '') {
  const tpl = TEMPLATE_BY_ID[inst.templateId];
  const rar = getEffectiveRarity(tpl, inst.stars);
  return `
    <div class="ds-card ds-r-${rar} ${extraCls}">
      <div class="ds-card__ribbon">${rar.toUpperCase()}</div>
      <div class="ds-card__art"><img src="${tpl.img}" alt="" /></div>
      <div class="ds-card__name">${getDisplayName(inst)}</div>
      <div class="ds-card__stars">${'★'.repeat(inst.stars)}</div>
    </div>`;
}

export function playEvoCeremony({ before, seed, after, isPE }) {
  return new Promise((resolve) => {
    const beforeStats = computeFamiliarStats(before);
    const afterStats = computeFamiliarStats(after);
    const el = document.createElement('div');
    el.className = 'evo-cer';
    el.innerHTML = `
      <div class="evo-cer-circle" style="background-image:url(./art/ui/circle_blue.webp)"></div>
      <div class="evo-cer-rays"></div>
      <div class="evo-cer-card evo-cer-left">${cardHtml(before)}</div>
      <div class="evo-cer-card evo-cer-right">${cardHtml(seed)}</div>
      <div class="evo-cer-flash"></div>
      <div class="evo-cer-result">
        <div class="ds-label evo-cer-kicker">${isPE ? 'Perfect Evolution' : 'Evolution Complete'}</div>
        <div class="evo-cer-title">EVOLVED!</div>
        ${cardHtml(after, 'evo-cer-big')}
        <div class="evo-cer-stats">
          ${['hp', 'atk', 'def', 'wis', 'agi']
            .map(
              (k) => `<div class="evo-cer-stat"><span>${k.toUpperCase()}</span><b data-from="${beforeStats[k]}" data-to="${afterStats[k]}">${beforeStats[k].toLocaleString()}</b><i>+${(afterStats[k] - beforeStats[k]).toLocaleString()}</i></div>`
            )
            .join('')}
        </div>
        <button class="ds-btn ds-btn--hero" id="evo-cer-ok">CONTINUE</button>
      </div>`;
    document.body.appendChild(el);

    const timers = [];
    const at = (ms, fn) => timers.push(setTimeout(fn, ms));
    sfx.step?.();
    at(50, () => el.classList.add('stage-in'));
    at(1100, () => {
      el.classList.add('stage-merge');
      sfx.ritual?.();
    });
    at(1750, () => {
      el.classList.add('stage-flash');
      sfx.victory?.();
    });
    at(2050, () => {
      el.classList.add('stage-reveal');
      const t0 = performance.now();
      const nums = el.querySelectorAll('.evo-cer-stat b');
      const tick = (now) => {
        const p = Math.min(1, (now - t0) / 900);
        const e = 1 - Math.pow(1 - p, 3);
        nums.forEach((n) => {
          const a = Number(n.dataset.from);
          const b = Number(n.dataset.to);
          n.textContent = Math.round(a + (b - a) * e).toLocaleString();
        });
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });

    const close = () => {
      timers.forEach(clearTimeout);
      el.classList.add('stage-out');
      setTimeout(() => {
        el.remove();
        resolve();
      }, 250);
    };
    el.querySelector('#evo-cer-ok').addEventListener('click', close);
    // Tap anywhere during the intro to skip to the reveal
    el.addEventListener('click', (e) => {
      if (!el.classList.contains('stage-reveal') && e.target.id !== 'evo-cer-ok') {
        timers.forEach(clearTimeout);
        el.classList.add('stage-in', 'stage-merge', 'stage-flash', 'stage-reveal');
        el.querySelectorAll('.evo-cer-stat b').forEach((n) => (n.textContent = Number(n.dataset.to).toLocaleString()));
      }
    });
  });
}
