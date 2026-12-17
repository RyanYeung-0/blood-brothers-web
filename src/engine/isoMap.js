// Hand-Painted Isometric Zone Board Engine (Zero Programmer-Art Rectangles!)
// Renders authentic Blood Brothers wiki familiar miniatures, real wiki treasure chests (chest.webp),
// carved stone rune waypoints, branching cobblestone forks, glowing 3D directional arrows,
// drifting atmospheric embers/fireflies, and smooth Warlord hop-movement directly on top of
// lush hand-painted isometric realm terrain artwork.

import { TEMPLATE_BY_ID, FAMILIARS } from '../data/roster.js';
import { REALMS } from '../data/campaign.js';

function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Hand-aligned waypoint graph tracing the ACTUAL painted cobblestone roads, stone bridge,
// and village forks of iso_midlands.webp (mirrored cleanly when realm.isoFlip is true!)
const ROAD_GRAPH_TEMPLATE = [
  { id: 0, nx: 0.24, ny: 0.90, type: 'start', next: [1] },
  { id: 1, nx: 0.48, ny: 0.77, type: 'enemy', next: [2, 3] },
  // Fork 1: Stone Bridge center road vs Eastern Garden lane
  { id: 2, nx: 0.58, ny: 0.60, type: 'chest', chestTier: 'wood', next: [4] },
  { id: 3, nx: 0.78, ny: 0.56, type: 'enemy', next: [5] },
  { id: 4, nx: 0.43, ny: 0.46, type: 'enemy', next: [6, 7] },
  { id: 5, nx: 0.64, ny: 0.48, type: 'chest', chestTier: 'gold', next: [4] },
  // Fork 2: West Cottage lane vs Main Lantern road
  { id: 6, nx: 0.22, ny: 0.36, type: 'chest', chestTier: 'gold', next: [8] },
  { id: 7, nx: 0.42, ny: 0.31, type: 'shrine', next: [8] },
  // Upper Village Approach & Boss Dais
  { id: 8, nx: 0.56, ny: 0.24, type: 'enemy', next: [9] },
  { id: 9, nx: 0.48, ny: 0.11, type: 'boss', next: [] },
];

const BIOME_AMBIENT = [
  { col: '#f5d27a', count: 22 }, // West Midlands warm fireflies
  { col: '#7ef0b5', count: 24 }, // West Lowlands marsh wisps
  { col: '#ff7d38', count: 28 }, // West Underworld embers
  { col: '#c7ddff', count: 22 }, // East Midlands moonlit dust
  { col: '#e8686f', count: 24 }, // Netherworld crimson ash
  { col: '#ff5252', count: 30 }, // Abyssal Rift sparks
];

export function generateZoneMap(realmIdx, zoneIdx) {
  const realm = REALMS[realmIdx] || REALMS[0];
  const zone = realm.zones[zoneIdx] || realm.zones[0];
  const rand = mulberry32((realmIdx + 1) * 997 + (zoneIdx + 1) * 131);
  const table = zone.encounterTable && zone.encounterTable.length > 0 ? zone.encounterTable : FAMILIARS.slice(0, 6).map((f) => f.id);
  const pickMonster = () => table[Math.floor(rand() * table.length)];

  const nodes = ROAD_GRAPH_TEMPLATE.map((t) => {
    const nx = realm.isoFlip ? 1 - t.nx : t.nx;
    const node = { ...t, nx, gx: nx, gy: t.ny };
    if (node.type === 'enemy') node.monsterId = pickMonster();
    if (node.type === 'boss') node.monsterId = zone.boss;
    return node;
  });

  return {
    realmIdx,
    zoneIdx,
    realm,
    zone,
    mapImgSrc: zone.isoMap || zone.bg || realm.isoMap || './art/maps/iso_midlands.webp',
    nodes,
  };
}

export class IsometricZoneCanvas {
  constructor(canvas, { mapData, currentNodeId, clearedNodeIds, warlordImgSrc, onSelectNextNode }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.mapData = mapData;
    this.currentNodeId = currentNodeId;
    this.clearedNodeIds = new Set(clearedNodeIds || [0]);
    this.onSelectNextNode = onSelectNextNode;

    this.images = new Map();
    this.loadImage('map', mapData.mapImgSrc);
    this.loadImage('warlord', warlordImgSrc);
    this.loadImage('chest', './art/ui/chest.webp');
    for (const n of mapData.nodes) {
      if (n.monsterId && TEMPLATE_BY_ID[n.monsterId]) {
        this.loadImage(n.monsterId, TEMPLATE_BY_ID[n.monsterId].img);
      }
    }

    // Virtual painted world dimensions (matches 3:4 aspect ratio of painted isometric maps!)
    this.worldW = 760;
    this.worldH = 1013;

    const cur = this.getNode(currentNodeId);
    this.walker = { wx: cur.nx * this.worldW, wy: cur.ny * this.worldH, hopZ: 0 };
    this.camY = this.walker.wy;
    this.targetCamY = this.walker.wy;
    this.camX = this.walker.wx;
    this.targetCamX = this.walker.wx;

    this.isAnimatingMove = false;
    this.arrowHitboxes = [];
    this.fxParticles = [];
    this.floatLabels = [];
    this.ambient = [];
    this.hoveredNodeId = null;
    this.destroyed = false;

    const ambCfg = BIOME_AMBIENT[mapData.realmIdx] || BIOME_AMBIENT[0];
    for (let i = 0; i < ambCfg.count; i++) {
      this.ambient.push({
        wx: Math.random() * this.worldW,
        wy: Math.random() * this.worldH,
        vx: (Math.random() - 0.5) * 14,
        vy: -8 - Math.random() * 14,
        size: 1.5 + Math.random() * 2.2,
        phase: Math.random() * Math.PI * 2,
        col: ambCfg.col,
      });
    }

    this.resize();
    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);

    this._onClick = (e) => this.handlePointerClick(e);
    this._onMove = (e) => this.handlePointerMove(e);
    this.canvas.addEventListener('click', this._onClick);
    this.canvas.addEventListener('mousemove', this._onMove);

    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  destroy() {
    this.destroyed = true;
    window.removeEventListener('resize', this._onResize);
    this.canvas.removeEventListener('click', this._onClick);
    this.canvas.removeEventListener('mousemove', this._onMove);
  }

  loadImage(key, src) {
    if (this.images.has(key)) return;
    const img = new Image();
    img.src = src;
    this.images.set(key, img);
  }

  getNode(id) {
    return this.mapData.nodes.find((n) => n.id === id) || this.mapData.nodes[0];
  }

  nodeWorldPos(n) {
    return { wx: n.nx * this.worldW, wy: n.ny * this.worldH };
  }

  resize() {
    if (!this.canvas || !this.canvas.parentElement) return;
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = Math.max(300, rect.width);
    this.h = Math.max(300, rect.height);
    this.canvas.width = Math.floor(this.w * dpr);
    this.canvas.height = Math.floor(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Scale painted map cleanly so it fills viewport width with generous vertical scroll space
    this.scale = Math.max(this.w / this.worldW, 0.88);
  }

  clampCamera(cx, cy) {
    const viewW = this.w / this.scale;
    const viewH = this.h / this.scale;
    const minX = Math.min(this.worldW * 0.5, viewW * 0.5);
    const maxX = Math.max(this.worldW * 0.5, this.worldW - viewW * 0.5);
    const minY = Math.min(this.worldH * 0.5, viewH * 0.5);
    const maxY = Math.max(this.worldH * 0.5, this.worldH - viewH * 0.5);
    return {
      x: Math.max(minX, Math.min(maxX, cx)),
      y: Math.max(minY, Math.min(maxY, cy)),
    };
  }

  worldToScreen(wx, wy) {
    const c = this.clampCamera(this.camX, this.camY);
    return {
      x: (wx - c.x) * this.scale + this.w * 0.5,
      y: (wy - c.y) * this.scale + this.h * 0.52,
    };
  }

  animateStepTo(targetNodeId, onLand) {
    if (this.isAnimatingMove) return;
    const from = this.nodeWorldPos(this.getNode(this.currentNodeId));
    const toNode = this.getNode(targetNodeId);
    const to = this.nodeWorldPos(toNode);
    this.isAnimatingMove = true;
    const start = performance.now();
    const dur = 400;

    const tick = (now) => {
      if (this.destroyed) return;
      const t = Math.min(1, (now - start) / dur);
      const ease = 1 - Math.pow(1 - t, 3);
      this.walker.wx = from.wx + (to.wx - from.wx) * ease;
      this.walker.wy = from.wy + (to.wy - from.wy) * ease;
      this.walker.hopZ = Math.sin(t * Math.PI) * 32;
      this.targetCamX = this.walker.wx;
      this.targetCamY = this.walker.wy;

      if (t < 1) {
        requestAnimationFrame(tick);
      } else {
        this.currentNodeId = targetNodeId;
        this.walker = { wx: to.wx, wy: to.wy, hopZ: 0 };
        this.isAnimatingMove = false;
        this.spawnBurst(toNode.nx, toNode.ny, '#f2cf7e', 12);
        if (onLand) onLand(toNode);
      }
    };
    requestAnimationFrame(tick);
  }

  markCleared(nodeId) {
    this.clearedNodeIds.add(nodeId);
  }

  spawnBurst(nx, ny, color = '#f2cf7e', count = 20) {
    const wx = nx * this.worldW;
    const wy = ny * this.worldH;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 120;
      this.fxParticles.push({
        wx,
        wy: wy - 14,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        size: 2.2 + Math.random() * 3.2,
        color,
        life: 0.7,
        maxLife: 0.7,
      });
    }
  }

  spawnFloat(nx, ny, text, color = '#f2cf7e') {
    this.floatLabels.push({
      wx: nx * this.worldW,
      wy: ny * this.worldH - 48,
      text,
      color,
      life: 1.35,
      maxLife: 1.35,
    });
  }

  handlePointerMove(e) {
    const rect = this.canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    let found = null;
    for (const hb of this.arrowHitboxes) {
      const dx = mx - hb.x;
      const dy = my - hb.y;
      if (dx * dx + dy * dy <= hb.r * hb.r) {
        found = hb.nodeId;
        break;
      }
    }
    this.hoveredNodeId = found;
    this.canvas.style.cursor = found !== null ? 'pointer' : 'default';
  }

  handlePointerClick(e) {
    if (this.isAnimatingMove) return;
    const rect = this.canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    for (const hb of this.arrowHitboxes) {
      const dx = mx - hb.x;
      const dy = my - hb.y;
      if (dx * dx + dy * dy <= hb.r * hb.r) {
        if (this.onSelectNextNode) this.onSelectNextNode(hb.nodeId);
        return;
      }
    }
  }

  loop(now) {
    if (this.destroyed) return;
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    this.camX += (this.targetCamX - this.camX) * Math.min(1, dt * 5.5);
    this.camY += (this.targetCamY - this.camY) * Math.min(1, dt * 5.5);

    this.draw(now / 1000, dt);
    requestAnimationFrame((t) => this.loop(t));
  }

  draw(t, dt) {
    const ctx = this.ctx;
    if (!ctx) return;

    ctx.fillStyle = '#0e0b0c';
    ctx.fillRect(0, 0, this.w, this.h);

    // 1. Draw the full hand-painted isometric realm artwork!
    const mapImg = this.images.get('map');
    const topLeft = this.worldToScreen(0, 0);
    if (mapImg && mapImg.complete && mapImg.naturalWidth > 0) {
      ctx.drawImage(mapImg, topLeft.x, topLeft.y, this.worldW * this.scale, this.worldH * this.scale);
    }

    // 2. Subtle glowing road path links connecting active branching nodes
    const curNode = this.getNode(this.currentNodeId);
    const reachableIds = new Set(curNode.next);

    ctx.save();
    for (const n of this.mapData.nodes) {
      const p1 = this.worldToScreen(n.nx * this.worldW, n.ny * this.worldH);
      for (const nxtId of n.next) {
        const n2 = this.getNode(nxtId);
        const p2 = this.worldToScreen(n2.nx * this.worldW, n2.ny * this.worldH);
        const isActiveEdge = n.id === this.currentNodeId;
        ctx.strokeStyle = isActiveEdge ? 'rgba(246, 213, 134, 0.85)' : 'rgba(230, 198, 135, 0.32)';
        ctx.lineWidth = isActiveEdge ? 4.5 : 2.5;
        ctx.setLineDash(isActiveEdge ? [10, 7] : [6, 8]);
        ctx.lineDashOffset = isActiveEdge ? -t * 28 : 0;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
    }
    ctx.restore();

    // 3. Draw waypoint runes on the cobblestone road
    for (const n of this.mapData.nodes) {
      this.drawWaypointDisk(n, t, reachableIds.has(n.id));
    }

    // 4. Depth-sort all standing entities (monsters, chests, shrines, Warlord) by Y so overlaps look 3D!
    const entities = [];
    for (const n of this.mapData.nodes) {
      if (this.clearedNodeIds.has(n.id) || n.id === this.currentNodeId) continue;
      if (n.type === 'start') continue;
      entities.push({ wy: n.ny * this.worldH, kind: 'node', node: n });
    }
    entities.push({ wy: this.walker.wy + 2, kind: 'walker' });
    entities.sort((a, b) => a.wy - b.wy);

    for (const ent of entities) {
      if (ent.kind === 'node') this.drawNodeEntity(ent.node, t);
      else this.drawWarlordWalker(t);
    }

    // 5. Draw bold clickable 3D directional arrows at reachable next tiles
    this.arrowHitboxes = [];
    if (!this.isAnimatingMove) {
      const fromSc = this.worldToScreen(curNode.nx * this.worldW, curNode.ny * this.worldH);
      for (const nxtId of curNode.next) {
        const nxt = this.getNode(nxtId);
        const toSc = this.worldToScreen(nxt.nx * this.worldW, nxt.ny * this.worldH);
        const midX = fromSc.x + (toSc.x - fromSc.x) * 0.52;
        const midY = fromSc.y + (toSc.y - fromSc.y) * 0.52;
        const ang = Math.atan2(toSc.y - fromSc.y, toSc.x - fromSc.x);
        const pulse = Math.sin(t * 5.2) * 5;
        const ax = midX + Math.cos(ang) * pulse;
        const ay = midY + Math.sin(ang) * pulse;
        const isHover = this.hoveredNodeId === nxtId;

        this.drawDirectionArrow(ax, ay, ang, isHover);
        this.arrowHitboxes.push({ x: ax, y: ay, r: 30, nodeId: nxtId });
        this.arrowHitboxes.push({ x: toSc.x, y: toSc.y - 16, r: 42, nodeId: nxtId });
      }
    }

    // 6. Atmospheric drifting fireflies/embers
    for (const a of this.ambient) {
      a.wx += a.vx * dt;
      a.wy += a.vy * dt;
      if (a.wy < 0) {
        a.wy = this.worldH;
        a.wx = Math.random() * this.worldW;
      }
      const sc = this.worldToScreen(a.wx, a.wy);
      if (sc.x < -10 || sc.x > this.w + 10 || sc.y < -10 || sc.y > this.h + 10) continue;
      ctx.save();
      ctx.globalAlpha = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(t * 2.5 + a.phase));
      ctx.fillStyle = a.col;
      ctx.shadowColor = a.col;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(sc.x, sc.y, a.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 7. Burst particles & floating loot numbers
    for (let i = this.fxParticles.length - 1; i >= 0; i--) {
      const p = this.fxParticles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.fxParticles.splice(i, 1);
        continue;
      }
      p.wx += p.vx * dt;
      p.wy += p.vy * dt;
      p.vy += 180 * dt;
      const sc = this.worldToScreen(p.wx, p.wy);
      ctx.save();
      ctx.globalAlpha = p.life / p.maxLife;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(sc.x, sc.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (let i = this.floatLabels.length - 1; i >= 0; i--) {
      const fl = this.floatLabels[i];
      fl.life -= dt;
      if (fl.life <= 0) {
        this.floatLabels.splice(i, 1);
        continue;
      }
      fl.wy -= 30 * dt;
      const sc = this.worldToScreen(fl.wx, fl.wy);
      ctx.save();
      ctx.globalAlpha = Math.min(1, (fl.life / fl.maxLife) * 1.4);
      ctx.font = '800 16px Cinzel, Georgia, serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 4;
      ctx.strokeText(fl.text, sc.x, sc.y);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, sc.x, sc.y);
      ctx.restore();
    }

    // 8. Soft cinematic top/bottom edge vignette
    const vig = ctx.createRadialGradient(this.w * 0.5, this.h * 0.5, this.w * 0.3, this.w * 0.5, this.h * 0.5, this.w * 0.85);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(6,4,5,0.52)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.w, this.h);
  }

  drawWaypointDisk(node, t, isReachable) {
    const ctx = this.ctx;
    const sc = this.worldToScreen(node.nx * this.worldW, node.ny * this.worldH);
    const isBoss = node.type === 'boss';
    const isCleared = this.clearedNodeIds.has(node.id);
    const rx = isBoss ? 34 : 24;
    const ry = isBoss ? 16 : 11;

    ctx.save();
    ctx.fillStyle = isBoss
      ? 'rgba(135, 22, 28, 0.55)'
      : isReachable
      ? 'rgba(217, 174, 88, 0.35)'
      : isCleared
      ? 'rgba(30, 24, 22, 0.45)'
      : 'rgba(18, 14, 14, 0.52)';
    ctx.beginPath();
    ctx.ellipse(sc.x, sc.y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = isBoss
      ? `rgba(255, 92, 92, ${0.65 + 0.35 * Math.sin(t * 4)})`
      : isReachable
      ? `rgba(255, 224, 130, ${0.7 + 0.3 * Math.sin(t * 5)})`
      : 'rgba(217, 174, 88, 0.45)';
    ctx.lineWidth = isReachable || isBoss ? 2.4 : 1.4;
    ctx.stroke();
    ctx.restore();
  }

  drawNodeEntity(node, t) {
    const ctx = this.ctx;
    const sc = this.worldToScreen(node.nx * this.worldW, node.ny * this.worldH);
    const bob = Math.sin(t * 2.8 + node.id) * 2.5;

    if (node.type === 'enemy' || node.type === 'boss') {
      const isBoss = node.type === 'boss';
      const img = this.images.get(node.monsterId);
      if (img && img.complete && img.naturalWidth > 0) {
        const h = (isBoss ? 114 : 84) * Math.min(1.15, this.scale);
        const w = (img.naturalWidth / img.naturalHeight) * h;
        ctx.save();
        ctx.shadowColor = isBoss ? 'rgba(220, 38, 38, 0.85)' : 'rgba(0, 0, 0, 0.85)';
        ctx.shadowBlur = isBoss ? 18 : 10;
        ctx.drawImage(img, sc.x - w * 0.5, sc.y - h + 10 + bob, w, h);
        ctx.restore();
      }
      if (isBoss) {
        ctx.save();
        ctx.font = '800 11.5px Cinzel, Georgia, serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 3.5;
        ctx.strokeText('AREA BOSS', sc.x, sc.y - 108);
        ctx.fillStyle = '#ff7878';
        ctx.fillText('AREA BOSS', sc.x, sc.y - 108);
        ctx.restore();
      }
    } else if (node.type === 'chest') {
      // REAL AUTHENTIC BLOOD BROTHERS CHEST MINIATURE!
      const isGold = node.chestTier === 'gold';
      const img = this.images.get('chest');
      if (img && img.complete && img.naturalWidth > 0) {
        const h = (isGold ? 64 : 56) * Math.min(1.1, this.scale);
        const w = (img.naturalWidth / img.naturalHeight) * h;
        ctx.save();
        if (isGold) {
          ctx.filter = 'sepia(0.85) saturate(2.5) brightness(1.18)';
          ctx.shadowColor = '#ffd54f';
          ctx.shadowBlur = 16;
        } else {
          ctx.shadowColor = 'rgba(0,0,0,0.8)';
          ctx.shadowBlur = 8;
        }
        ctx.drawImage(img, sc.x - w * 0.5, sc.y - h + 12 + bob * 0.5, w, h);
        ctx.restore();
      }
    } else if (node.type === 'shrine') {
      const glow = 0.6 + 0.4 * Math.sin(t * 3.6);
      ctx.save();
      ctx.fillStyle = 'rgba(74, 222, 128, 0.25)';
      ctx.beginPath();
      ctx.ellipse(sc.x, sc.y, 28, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = glow;
      ctx.fillStyle = '#86efac';
      ctx.shadowColor = '#22c55e';
      ctx.shadowBlur = 20;
      ctx.beginPath();
      ctx.arc(sc.x, sc.y - 26 + bob, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(sc.x, sc.y - 26 + bob, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawWarlordWalker(t) {
    const ctx = this.ctx;
    const sc = this.worldToScreen(this.walker.wx, this.walker.wy);
    const bob = this.isAnimatingMove ? 0 : Math.sin(t * 3.2) * 2;
    const img = this.images.get('warlord');

    const shadowScale = Math.max(0.55, 1 - this.walker.hopZ / 65);
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.ellipse(sc.x, sc.y + 3, 28 * shadowScale, 12 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(246, 213, 134, 0.92)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(sc.x, sc.y + 2, 29, 13, 0, 0, Math.PI * 2);
    ctx.stroke();

    if (img && img.complete && img.naturalWidth > 0) {
      const h = 96 * Math.min(1.15, this.scale);
      const w = (img.naturalWidth / img.naturalHeight) * h;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
      ctx.shadowBlur = 10;
      ctx.drawImage(img, sc.x - w * 0.5, sc.y - h + 12 - this.walker.hopZ + bob, w, h);
    }
    ctx.restore();
  }

  drawDirectionArrow(x, y, angle, isHover) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const s = isHover ? 1.2 : 1.04;
    ctx.scale(s, s);

    ctx.shadowColor = 'rgba(224, 50, 56, 0.9)';
    ctx.shadowBlur = isHover ? 20 : 12;
    ctx.fillStyle = isHover ? '#fff8d6' : '#ffffff';
    ctx.strokeStyle = '#a81920';
    ctx.lineWidth = 3.2;

    ctx.beginPath();
    ctx.moveTo(19, 0);
    ctx.lineTo(-2, -15);
    ctx.lineTo(-2, -6);
    ctx.lineTo(-19, -6);
    ctx.lineTo(-19, 6);
    ctx.lineTo(-2, 6);
    ctx.lineTo(-2, 15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
