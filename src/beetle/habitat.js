// 互動甲蟲缸立體棲地：
// - 雙純淨主題：🌲 雜木林夜色 (forest) 與 🪵 溫室飼育箱 (moss)
// - 🌙 深夜活躍 / ☀️ 晨光白天 切換（白天部分甲蟲會鑽進底層腐植土藏身！）
// - 深層發酵腐植土剖面（含呼吸起伏的鑽土小土丘）、粗壯相撲主木幹、滲樹液橡樹枝、木製果凍台
// - 🔦 可移動誘蟲手電筒光錐、💦 保濕細霧（提升濕度令黃金鬼鍬形蟲更透亮）、⚔️ 角力火花、🪥 逗蟲毛刷光暈

import { BEETLE_CONFIG, GLOW_PALETTE } from '../shared/config.js';
import { glowCircle, glowDot, glowLine, glowStroke } from './glow-draw.js';

export class BeetleHabitat {
  constructor() {
    this.w = BEETLE_CONFIG.refWidth;
    this.h = BEETLE_CONFIG.refHeight;
    this.theme = 'forest'; // 'forest' | 'moss'
    this.isDay = false;    // 甲蟲為夜行性，預設為深夜最活躍！
    this.dayMix = 0;

    this.tempC = 24.5;
    this.humidity = 68;

    // 🔦 誘蟲手電筒
    this.torch = {
      on: false,
      x: this.w * 0.5,
      targetX: this.w * 0.5,
      y: this.h * 0.52,
      targetY: this.h * 0.52,
    };

    // 🪥 逗蟲毛刷
    this.brush = { x: 0, y: 0, active: false, fade: 0 };

    this.logs = [];
    this.jellyDish = { x: 0, y: 0, rx: 38 };
    this.soilGrains = [];
    this.motes = [];
    this.mistDrops = [];
    this.sparks = [];
    this.floatingIcons = [];

    this._rebuildGeometry();
    this._seedParticles();
  }

  get groundY() {
    return this.h - BEETLE_CONFIG.substrateHeight;
  }

  resize(w, h) {
    const nw = Math.max(460, w);
    const nh = Math.max(360, h);
    if (Math.abs(nw - this.w) < 1 && Math.abs(nh - this.h) < 1) return;
    this.w = nw;
    this.h = nh;
    this._rebuildGeometry();
    this._seedParticles();
  }

  setTheme(theme) {
    this.theme = theme === 'moss' ? 'moss' : 'forest';
  }

  setDay(isDay) {
    this.isDay = Boolean(isDay);
  }

  setTorch(on, xNorm = null, yNorm = null) {
    if (on !== null && on !== undefined) this.torch.on = Boolean(on);
    if (xNorm !== null && xNorm !== undefined) {
      this.torch.targetX = Math.max(40, Math.min(this.w - 40, xNorm * this.w));
    }
    if (yNorm !== null && yNorm !== undefined) {
      this.torch.targetY = Math.max(70, Math.min(this.groundY + 10, yNorm * this.h));
    }
  }

  setBrush(x, y, active) {
    this.brush.x = x;
    this.brush.y = y;
    this.brush.active = active;
    if (active) this.brush.fade = 1.0;
  }

  _rebuildGeometry() {
    const w = this.w;
    const gY = this.groundY;

    // 3 根立體可攀爬主木幹（二階貝茲曲線）
    this.logs = [
      // 0: 中央粗壯「甲蟲相撲主橫木」（從左下腐植土斜升至中右）
      {
        id: 0,
        name: 'sumo_log',
        p0: { x: w * 0.08, y: gY + 6 },
        p1: { x: w * 0.44, y: gY - 125 },
        p2: { x: w * 0.86, y: gY - 68 },
        thick: 20,
      },
      // 1: 上方「滲樹液橡樹枝」（左高右低）
      {
        id: 1,
        name: 'sap_branch',
        p0: { x: 12, y: 146 },
        p1: { x: w * 0.28, y: 132 },
        p2: { x: w * 0.56, y: 174 },
        thick: 14,
      },
      // 2: 右側「青苔棲木」
      {
        id: 2,
        name: 'moss_branch',
        p0: { x: w * 0.62, y: 162 },
        p1: { x: w * 0.80, y: 144 },
        p2: { x: w - 12, y: 168 },
        thick: 13,
      },
    ];

    this.jellyDish = { x: w * 0.76, y: gY - 2, rx: 40 };
  }

  _seedParticles() {
    this.soilGrains = [];
    const gY = this.groundY;
    const nSoil = Math.max(60, Math.round(this.w / 9));
    for (let i = 0; i < nSoil; i++) {
      this.soilGrains.push({
        x: Math.random() * this.w,
        y: gY + 6 + Math.random() * (BEETLE_CONFIG.substrateHeight - 10),
        r: 1.0 + Math.random() * 2.2,
        a: 0.22 + Math.random() * 0.4,
      });
    }

    this.motes = [];
    const nMotes = Math.max(18, Math.round(this.w / 32));
    for (let i = 0; i < nMotes; i++) {
      this.motes.push({
        x: Math.random() * this.w,
        y: BEETLE_CONFIG.roofY + 20 + Math.random() * (gY - 40),
        vx: (Math.random() - 0.5) * 8,
        vy: (Math.random() - 0.5) * 6,
        r: 1.0 + Math.random() * 1.6,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  // 取得第 idx 根木幹在 u ∈ [0.05, 0.95] 處的座標與切線角度
  getLogPoint(idx, u) {
    const lg = this.logs[idx] || this.logs[0];
    const t = Math.max(0.05, Math.min(0.95, u));
    const mt = 1 - t;
    const x = mt * mt * lg.p0.x + 2 * mt * t * lg.p1.x + t * t * lg.p2.x;
    const y = mt * mt * lg.p0.y + 2 * mt * t * lg.p1.y + t * t * lg.p2.y - lg.thick * 0.48;
    const dx = 2 * mt * (lg.p1.x - lg.p0.x) + 2 * t * (lg.p2.x - lg.p1.x);
    const dy = 2 * mt * (lg.p1.y - lg.p0.y) + 2 * t * (lg.p2.y - lg.p1.y);
    return { x, y, angle: Math.atan2(dy, dx), thick: lg.thick };
  }

  // 找出距離點 (x, y) 最近的木幹表面點（供樹液黏附或甲蟲降落）
  findNearestLogPoint(x, y, maxDist = 42) {
    let best = null;
    for (let idx = 0; idx < this.logs.length; idx++) {
      for (let s = 1; s <= 18; s++) {
        const u = s / 19;
        const pt = this.getLogPoint(idx, u);
        const d = Math.hypot(pt.x - x, pt.y - y);
        if (d < maxDist && (!best || d < best.dist)) {
          best = { logIdx: idx, u, x: pt.x, y: pt.y, angle: pt.angle, dist: d };
        }
      }
    }
    return best;
  }

  sprayMist(xNorm = 0.5, strength = 1.0) {
    const cx = Math.max(40, Math.min(this.w - 40, xNorm * this.w));
    const count = Math.round(30 * strength);
    for (let i = 0; i < count; i++) {
      this.mistDrops.push({
        x: cx + (Math.random() - 0.5) * 150,
        y: BEETLE_CONFIG.roofY + 8 + Math.random() * 20,
        vx: (Math.random() - 0.5) * 28,
        vy: 45 + Math.random() * 65,
        r: 1.0 + Math.random() * 1.4,
        life: 1.5 + Math.random() * 1.0,
      });
    }
    this.humidity = Math.min(96, this.humidity + 14 * strength);
  }

  spawnClashSparks(x, y, count = 10) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 95;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 24,
        r: 1.5 + Math.random() * 1.8,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
      });
    }
  }

  spawnFloatingIcon(x, y, glyph, color) {
    if (this.floatingIcons.length > 32) this.floatingIcons.shift();
    this.floatingIcons.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 14,
      vy: -22 - Math.random() * 14,
      glyph,
      color,
      life: 1.4,
      maxLife: 1.4,
      phase: Math.random() * Math.PI * 2,
    });
  }

  update(dt, timeSec) {
    const targetDay = this.isDay ? 1 : 0;
    this.dayMix += (targetDay - this.dayMix) * Math.min(1, dt * 2.8);

    // 濕度緩慢回落到自然基準（65%）
    this.humidity += (65 - this.humidity) * dt * 0.04;
    const targetTemp = this.isDay ? 26.8 : 23.8;
    this.tempC += (targetTemp - this.tempC) * dt * 0.25;

    // 手電筒平滑跟隨
    this.torch.x += (this.torch.targetX - this.torch.x) * Math.min(1, dt * 8);
    this.torch.y += (this.torch.targetY - this.torch.y) * Math.min(1, dt * 8);

    if (!this.brush.active) {
      this.brush.fade = Math.max(0, this.brush.fade - dt * 3.5);
    }

    for (let i = this.mistDrops.length - 1; i >= 0; i--) {
      const m = this.mistDrops[i];
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.vy += 24 * dt;
      m.life -= dt;
      if (m.life <= 0 || m.y > this.groundY + 6) this.mistDrops.splice(i, 1);
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 190 * dt;
      sp.life -= dt;
      if (sp.life <= 0) this.sparks.splice(i, 1);
    }

    for (let i = this.floatingIcons.length - 1; i >= 0; i--) {
      const ic = this.floatingIcons[i];
      ic.life -= dt;
      ic.x += (ic.vx + Math.sin(timeSec * 4 + ic.phase) * 10) * dt;
      ic.y += ic.vy * dt;
      if (ic.life <= 0) this.floatingIcons.splice(i, 1);
    }

    for (const m of this.motes) {
      m.x += (m.vx + Math.sin(timeSec * 1.1 + m.phase) * 6) * dt;
      m.y += (m.vy + Math.cos(timeSec * 0.9 + m.phase) * 4) * dt;
      if (m.x < 10) m.x = this.w - 10;
      if (m.x > this.w - 10) m.x = 10;
      if (m.y < BEETLE_CONFIG.roofY + 12) m.y = this.groundY - 14;
      if (m.y > this.groundY - 10) m.y = BEETLE_CONFIG.roofY + 16;
    }
  }

  drawBack(ctx, timeSec, isHolo = false) {
    const w = this.w;
    const h = this.h;
    const gY = this.groundY;
    const isMoss = this.theme === 'moss';

    if (isHolo) {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      if (this.dayMix > 0.5) {
        grad.addColorStop(0, GLOW_PALETTE.bgDayTop);
        grad.addColorStop(1, GLOW_PALETTE.bgDayBot);
      } else if (isMoss) {
        grad.addColorStop(0, GLOW_PALETTE.bgMossTop);
        grad.addColorStop(1, GLOW_PALETTE.bgMossBot);
      } else {
        grad.addColorStop(0, GLOW_PALETTE.bgForestTop);
        grad.addColorStop(1, GLOW_PALETTE.bgForestBot);
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    // 誘蟲手電筒柔和光錐
    if (this.torch.on) {
      ctx.save();
      const tx = this.torch.x;
      const ty = this.torch.y;
      const cone = ctx.createRadialGradient(tx, ty, 8, tx, ty, 145);
      cone.addColorStop(0, 'rgba(255, 224, 115, 0.30)');
      cone.addColorStop(0.55, 'rgba(255, 190, 72, 0.11)');
      cone.addColorStop(1, 'rgba(255, 180, 50, 0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.arc(tx, ty, 145, 0, Math.PI * 2);
      ctx.fill();

      // 頂部燈源光點
      glowDot(ctx, tx, BEETLE_CONFIG.roofY + 4, 4.5, '#fff6cc', '#ffbe33', 14);
      ctx.restore();
    }

    // 背景橡樹幹剪影（雜木林景深）
    ctx.save();
    ctx.strokeStyle = isMoss ? 'rgba(94, 255, 150, 0.05)' : 'rgba(207, 160, 110, 0.055)';
    ctx.lineWidth = 1.2;
    const trunks = [w * 0.14, w * 0.52, w * 0.88];
    for (const tx of trunks) {
      ctx.beginPath();
      ctx.moveTo(tx - 16, BEETLE_CONFIG.roofY);
      ctx.lineTo(tx - 22, gY);
      ctx.moveTo(tx + 16, BEETLE_CONFIG.roofY);
      ctx.lineTo(tx + 22, gY);
      ctx.stroke();
    }
    ctx.restore();

    // 森林微光孢子 / 流螢點
    for (const m of this.motes) {
      const a = (this.isDay ? 0.18 : 0.42) + 0.3 * Math.sin(timeSec * 2.1 + m.phase);
      ctx.save();
      ctx.globalAlpha = a;
      glowDot(ctx, m.x, m.y, m.r, isMoss ? '#8cffba' : '#ffe885', isMoss ? '#20cc66' : '#ffaa00', 7);
      ctx.restore();
    }

    // 頂部透氣網框
    glowLine(ctx, 10, BEETLE_CONFIG.roofY, w - 10, BEETLE_CONFIG.roofY,
      isMoss ? '#6effa6' : '#d9ad73', isMoss ? '#148040' : '#7a4d1a', 1.8, 8);

    // 3 根立體攀爬木幹 + 青苔點綴
    for (const lg of this.logs) {
      // 主木體
      glowStroke(ctx, GLOW_PALETTE.barkCore, GLOW_PALETTE.barkGlow, lg.thick * 0.55, 10, () => {
        ctx.moveTo(lg.p0.x, lg.p0.y);
        ctx.quadraticCurveTo(lg.p1.x, lg.p1.y, lg.p2.x, lg.p2.y);
      });
      // 樹皮亮稜
      ctx.save();
      ctx.globalAlpha = 0.45;
      glowStroke(ctx, '#ffebd2', GLOW_PALETTE.barkCore, 1.4, 4, () => {
        ctx.moveTo(lg.p0.x, lg.p0.y - 3);
        ctx.quadraticCurveTo(lg.p1.x, lg.p1.y - 3, lg.p2.x, lg.p2.y - 3);
      });
      ctx.restore();

      // 青苔小簇
      const mossPts = [0.22, 0.58, 0.80];
      for (const u of mossPts) {
        const pt = this.getLogPoint(lg.id, u);
        ctx.save();
        ctx.globalAlpha = 0.65;
        glowStroke(ctx, GLOW_PALETTE.mossCore, GLOW_PALETTE.mossGlow, 2.2, 7, () => {
          ctx.arc(pt.x, pt.y + 2, 7, Math.PI, Math.PI * 2);
        });
        ctx.restore();
      }
    }

    // 深層發酵腐植土剖面（底部 68px）
    ctx.save();
    const soilGrad = ctx.createLinearGradient(0, gY, 0, h);
    soilGrad.addColorStop(0, 'rgba(72, 46, 22, 0.52)');
    soilGrad.addColorStop(1, 'rgba(26, 15, 7, 0.88)');
    ctx.fillStyle = soilGrad;
    ctx.fillRect(0, gY, w, h - gY);
    ctx.restore();

    // 腐植土表層波浪線
    glowStroke(ctx, GLOW_PALETTE.soilCore, GLOW_PALETTE.soilGlow, 2.0, 9, () => {
      ctx.moveTo(0, gY);
      for (let x = 0; x <= w; x += 32) {
        ctx.lineTo(x, gY + Math.sin(x * 0.04) * 2.2);
      }
    });

    // 腐植土深層顆粒紋理
    for (const sg of this.soilGrains) {
      ctx.save();
      ctx.globalAlpha = sg.a;
      ctx.fillStyle = '#c49664';
      ctx.beginPath();
      ctx.arc(sg.x, sg.y, sg.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 木製雙孔果凍台（右下）
    const d = this.jellyDish;
    glowStroke(ctx, '#e8ba80', '#8f551a', 2.2, 8, () => {
      ctx.roundRect(d.x - d.rx, d.y - 10, d.rx * 2, 14, 5);
    });
    glowCircle(ctx, d.x - 16, d.y - 9, 10, '#ffd89e', '#8f551a', 1.3, 5);
    glowCircle(ctx, d.x + 16, d.y - 9, 10, '#ffd89e', '#8f551a', 1.3, 5);
  }

  drawFront(ctx, timeSec) {
    // 保濕細霧
    for (const m of this.mistDrops) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.8, m.life * 0.65);
      glowDot(ctx, m.x, m.y, m.r, '#a8fcff', '#00d9ff', 6);
      ctx.restore();
    }

    // 甲蟲相撲頂撞微光火花！
    for (const sp of this.sparks) {
      const alpha = Math.max(0, sp.life / sp.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      glowDot(ctx, sp.x, sp.y, sp.r, GLOW_PALETTE.sparkCore, GLOW_PALETTE.sparkGlow, 10);
      ctx.restore();
    }

    // 浮動圖示（⚔️ / ★ / 🍯）
    for (const ic of this.floatingIcons) {
      const alpha = Math.max(0, ic.life / ic.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '700 15px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = ic.color;
      ctx.shadowBlur = 10;
      ctx.fillStyle = ic.color;
      ctx.fillText(ic.glyph, ic.x, ic.y);
      ctx.restore();
    }

    // 逗蟲小毛刷光暈游標
    if (this.brush.fade > 0.02) {
      const { x, y, fade } = this.brush;
      ctx.save();
      ctx.globalAlpha = fade * 0.9;
      glowCircle(ctx, x, y, 12 + Math.sin(timeSec * 12) * 2, '#9effc8', '#1de072', 1.5, 10);
      ctx.translate(x, y);
      ctx.rotate(-0.55 + Math.sin(timeSec * 10) * 0.14);
      glowStroke(ctx, '#e6ffef', '#4eff96', 1.6, 8, () => {
        ctx.moveTo(-7, 7);
        ctx.lineTo(5, -5);
        ctx.moveTo(3, -8);
        ctx.lineTo(9, -2);
        ctx.moveTo(5, -6);
        ctx.lineTo(10, -7);
      });
      ctx.restore();
    }
  }
}
