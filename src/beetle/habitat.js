// 互動甲蟲缸立體棲地：
// - 雙純淨主題：🌲 雜木林夜色 (forest) 與 🪵 溫室飼育箱 (moss)
// - 鮮明 🌙 深夜活躍（彎月＋流螢＋深邃夜林） vs ☀️ 晨光白天（斜射暖金晨光束＋明亮林間）
// - 有機相連的立體橡樹結構（主樹幹紮根腐植土 → 粗壯相撲主橫幹 ＋ 上層滲液橡樹枝 ＋ 右側斜生朽木，絕無懸空漂浮木！）
// - 🔦 真實體積光錐誘蟲手電筒 ＋ 💦 保濕細霧 ＋ ⚔️ 角力火花 ＋ 🪥 逗蟲毛刷

import { BEETLE_CONFIG, GLOW_PALETTE } from '../shared/config.js';
import { glowCircle, glowDot, glowLine, glowStroke } from './glow-draw.js';

export class BeetleHabitat {
  constructor() {
    this.w = BEETLE_CONFIG.refWidth;
    this.h = BEETLE_CONFIG.refHeight;
    this.theme = 'forest'; // 'forest' | 'moss'
    this.isDay = false;    // 甲蟲為夜行性，預設深夜最活躍
    this.dayMix = 0;       // 0 = 深夜, 1 = 晨光白天

    this.tempC = 23.8;
    this.humidity = 68;

    // 🔦 誘蟲手電筒（真實光錐＋光斑）
    this.torch = {
      on: false,
      x: this.w * 0.5,
      targetX: this.w * 0.5,
      y: this.h * 0.56,
      targetY: this.h * 0.56,
    };

    // 🪥 逗蟲毛刷
    this.brush = { x: 0, y: 0, active: false, fade: 0 };

    this.trunk = null;
    this.logs = [];
    this.jellyDish = { x: 0, y: 0, rx: 38 };
    this.sapHollow = { x: 0, y: 0 };
    this.soilGrains = [];
    this.motes = [];
    this.mistDrops = [];
    this.glassDrops = [];
    this.sparks = [];
    this.soilPuffs = [];
    this.woodChips = [];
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
    this.torch.x = Math.min(this.w - 40, Math.max(40, this.torch.x));
    this.torch.targetX = this.torch.x;
    this.torch.y = Math.min(this.groundY, Math.max(80, this.torch.y));
    this.torch.targetY = this.torch.y;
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
      this.torch.targetX = Math.max(36, Math.min(this.w - 36, xNorm * this.w));
    }
    if (yNorm !== null && yNorm !== undefined) {
      this.torch.targetY = Math.max(80, Math.min(this.groundY + 4, yNorm * this.h));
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
    const trunkX = w * 0.22;

    // 紮根腐植土的粗壯老橡樹主幹（支撐所有橫枝，讓上下層完全相連！）
    this.trunk = {
      x: trunkX,
      topY: Math.max(BEETLE_CONFIG.roofY + 26, gY - 250),
      botY: gY + 14,
      halfW: 22,
    };

    // 3 根彼此相連且紮根地面的立體攀爬木幹（零懸空漂浮！）
    this.logs = [
      // 0: 粗壯「相撲主橫幹」— 從左方老樹根部斜升，橫跨中央，右側支撐在果凍台旁木樁上
      {
        id: 0,
        name: 'sumo_log',
        p0: { x: w * 0.07, y: gY + 4 },
        p1: { x: w * 0.44, y: gY - 122 },
        p2: { x: w * 0.78, y: gY - 62 },
        thick: 20,
        groundU: 0.06, // 左端直通腐植土地面！
      },
      // 1: 上層「滲液橡樹分枝」— 從老橡樹主幹高處向右上延伸，並與主樹幹穩固相接
      {
        id: 1,
        name: 'sap_branch',
        p0: { x: trunkX - 4, y: gY - 156 },
        p1: { x: w * 0.44, y: gY - 208 },
        p2: { x: w * 0.68, y: gY - 178 },
        thick: 14,
        connectsToLog: 0, // 左端沿主樹幹可上下切換至主橫幹！
        connectU: 0.08,
      },
      // 2: 右側「青苔斜坡朽木」— 右端紮根地面，斜靠上主橫幹右側，形成完整攀爬閉環！
      {
        id: 2,
        name: 'moss_ramp',
        p0: { x: w * 0.68, y: gY - 78 },
        p1: { x: w * 0.82, y: gY - 46 },
        p2: { x: w * 0.93, y: gY + 4 },
        thick: 14,
        groundU: 0.93, // 右端直通腐植土地面！
        connectsToLog: 0,
        connectU: 0.08,
      },
    ];

    this.jellyDish = { x: w * 0.56, y: gY - 2, rx: 40 };
    // 老橡樹主幹上的天然滲液樹洞（會緩慢滲出琥珀樹液）
    this.sapHollow = { x: trunkX + 6, y: gY - 96 };
  }

  _seedParticles() {
    this.soilGrains = [];
    const gY = this.groundY;
    const nSoil = Math.max(64, Math.round(this.w / 9));
    for (let i = 0; i < nSoil; i++) {
      this.soilGrains.push({
        x: Math.random() * this.w,
        y: gY + 6 + Math.random() * (BEETLE_CONFIG.substrateHeight - 10),
        r: 1.0 + Math.random() * 2.2,
        a: 0.22 + Math.random() * 0.4,
      });
    }

    this.soilRoots = [];
    const nRoots = Math.max(8, Math.round(this.w / 68));
    for (let i = 0; i < nRoots; i++) {
      const rx = 28 + (i + 0.3 + Math.random() * 0.4) * ((this.w - 56) / nRoots);
      const ry = gY + 12 + Math.random() * (BEETLE_CONFIG.substrateHeight - 36);
      this.soilRoots.push({
        x: rx,
        y: ry,
        dx: (Math.random() - 0.5) * 26,
        dy: 8 + Math.random() * 14,
        cx: (Math.random() - 0.5) * 14,
      });
    }

    this.motes = [];
    const nMotes = Math.max(20, Math.round(this.w / 30));
    for (let i = 0; i < nMotes; i++) {
      this.motes.push({
        x: Math.random() * this.w,
        y: BEETLE_CONFIG.roofY + 20 + Math.random() * (gY - 40),
        vx: (Math.random() - 0.5) * 9,
        vy: (Math.random() - 0.5) * 6,
        r: 1.1 + Math.random() * 1.7,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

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

  isInTorchLight(x, y) {
    if (!this.torch.on) return false;
    return Math.hypot(x - this.torch.x, y - this.torch.y) < 115;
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
    // 前景玻璃凝結滑落水珠！
    const dropCount = Math.round(12 * strength);
    for (let i = 0; i < dropCount; i++) {
      if (this.glassDrops.length >= 28) this.glassDrops.shift();
      this.glassDrops.push({
        x: Math.max(24, Math.min(this.w - 24, cx + (Math.random() - 0.5) * 280)),
        y: BEETLE_CONFIG.roofY + 26 + Math.random() * (this.groundY * 0.55),
        r: 2.0 + Math.random() * 2.4,
        vy: 12 + Math.random() * 22,
        life: 4.5 + Math.random() * 3.5,
        maxLife: 8.0,
        trailY: 0,
      });
    }
    this.humidity = Math.min(96, this.humidity + 14 * strength);
  }

  spawnWoodChips(x, y) {
    for (let i = 0; i < 6; i++) {
      this.woodChips.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y - 4,
        vx: (Math.random() - 0.5) * 42,
        vy: -16 - Math.random() * 28,
        r: 1.4 + Math.random() * 1.4,
        life: 0.65 + Math.random() * 0.3,
      });
    }
  }

  spawnSoilPuff(x, y) {
    for (let i = 0; i < 8; i++) {
      this.soilPuffs.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y - 2,
        vx: (Math.random() - 0.5) * 52,
        vy: -28 - Math.random() * 44,
        r: 1.6 + Math.random() * 1.8,
        life: 0.55 + Math.random() * 0.25,
      });
    }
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

  spawnMetamorphosisSparks(x, y, core = '#ffe49e', glow = '#d49a2a', count = 14) {
    for (let i = 0; i < count; i++) {
      const a = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
      const spd = 24 + Math.random() * 68;
      const life = 0.65 + Math.random() * 0.4;
      this.sparks.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y + (Math.random() - 0.5) * 8,
        vx: Math.cos(a) * spd + (Math.random() - 0.5) * 26,
        vy: Math.sin(a) * spd - 12,
        r: 1.4 + Math.random() * 1.9,
        life,
        maxLife: life,
        buoyant: true,
        core,
        glow,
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
    this.dayMix += (targetDay - this.dayMix) * Math.min(1, dt * 3.2);

    this.humidity += (65 - this.humidity) * dt * 0.04;
    const targetTemp = this.isDay ? 27.6 : 23.2;
    this.tempC += (targetTemp - this.tempC) * dt * 0.4;

    // 手電筒流暢跟隨
    this.torch.x += (this.torch.targetX - this.torch.x) * Math.min(1, dt * 12);
    this.torch.y += (this.torch.targetY - this.torch.y) * Math.min(1, dt * 12);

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

    for (let i = this.soilPuffs.length - 1; i >= 0; i--) {
      const p = this.soilPuffs[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 170 * dt;
      p.life -= dt;
      if (p.life <= 0) this.soilPuffs.splice(i, 1);
    }

    for (let i = this.woodChips.length - 1; i >= 0; i--) {
      const c = this.woodChips[i];
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vy += 150 * dt;
      c.life -= dt;
      if (c.life <= 0 || c.y > this.groundY + 4) this.woodChips.splice(i, 1);
    }

    for (let i = this.glassDrops.length - 1; i >= 0; i--) {
      const d = this.glassDrops[i];
      d.life -= dt;
      const slide = d.vy * (0.4 + 0.6 * Math.abs(Math.sin(timeSec * 1.8 + i)));
      d.y += slide * dt;
      d.trailY = Math.min(24, d.trailY + slide * dt * 0.5);
      if (d.life <= 0 || d.y > this.h - 12) this.glassDrops.splice(i, 1);
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += (sp.buoyant ? -16 : 190) * dt;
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
        // 鮮明溫暖的晨光林間背景！
        grad.addColorStop(0, isMoss ? '#1b3626' : '#1d3428');
        grad.addColorStop(0.65, isMoss ? '#23422c' : '#29422c');
        grad.addColorStop(1, '#1a2618');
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

    // ☀️ 白天斜射暖金晨光束 vs 🌙 深夜彎月與星光
    if (!isHolo) {
      ctx.save();
      if (this.dayMix > 0.05) {
        for (let i = 0; i < 3; i++) {
          const bx = w * (0.20 + i * 0.28) + Math.sin(timeSec * 0.3 + i) * 10;
          const sg = ctx.createLinearGradient(bx, BEETLE_CONFIG.roofY, bx + 110, gY);
          sg.addColorStop(0, `rgba(255, 224, 130, ${0.22 * this.dayMix})`);
          sg.addColorStop(1, 'rgba(255, 210, 100, 0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.moveTo(bx - 30, BEETLE_CONFIG.roofY);
          ctx.lineTo(bx + 42, BEETLE_CONFIG.roofY);
          ctx.lineTo(bx + 150, gY);
          ctx.lineTo(bx + 25, gY);
          ctx.closePath();
          ctx.fill();
        }
      }
      if (this.dayMix < 0.92) {
        const na = 1 - this.dayMix;
        const mx = w * 0.84;
        const my = 66;
        const mg = ctx.createRadialGradient(mx, my, 4, mx, my, 76);
        mg.addColorStop(0, `rgba(180, 220, 255, ${0.22 * na})`);
        mg.addColorStop(1, 'rgba(120, 170, 255, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(mx, my, 76, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.78 * na;
        glowStroke(ctx, '#c8e4ff', '#62a4ff', 1.8, 10, () => {
          ctx.arc(mx, my, 14, 0.4, Math.PI * 1.75);
        });
      }
      ctx.restore();
    }

    // 森林微光孢子 / 夜間流螢點
    for (const m of this.motes) {
      const a = (this.isDay ? 0.25 : 0.50) + 0.3 * Math.sin(timeSec * 2.2 + m.phase);
      ctx.save();
      ctx.globalAlpha = a;
      glowDot(ctx, m.x, m.y, m.r, this.isDay ? '#fff0a8' : '#b8ff78', this.isDay ? '#ffae00' : '#40e060', 7);
      ctx.restore();
    }

    // 頂部透氣網框
    glowLine(ctx, 10, BEETLE_CONFIG.roofY, w - 10, BEETLE_CONFIG.roofY,
      isMoss ? '#6effa6' : '#d9ad73', isMoss ? '#148040' : '#7a4d1a', 1.8, 8);

    // 紮根腐植土的粗壯老橡樹主幹（視覺支撐整個樹枝網絡！）
    const tk = this.trunk;
    ctx.save();
    ctx.fillStyle = 'rgba(76, 46, 20, 0.46)';
    ctx.beginPath();
    ctx.moveTo(tk.x - tk.halfW * 0.75, tk.topY);
    ctx.lineTo(tk.x + tk.halfW * 0.75, tk.topY);
    ctx.lineTo(tk.x + tk.halfW * 1.35, tk.botY);
    ctx.lineTo(tk.x - tk.halfW * 1.35, tk.botY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    glowStroke(ctx, GLOW_PALETTE.barkCore, GLOW_PALETTE.barkGlow, 2.2, 8, () => {
      ctx.moveTo(tk.x - tk.halfW * 0.75, tk.topY);
      ctx.quadraticCurveTo(tk.x - tk.halfW, (tk.topY + tk.botY) * 0.55, tk.x - tk.halfW * 1.35, tk.botY);
      ctx.moveTo(tk.x + tk.halfW * 0.75, tk.topY);
      ctx.quadraticCurveTo(tk.x + tk.halfW, (tk.topY + tk.botY) * 0.55, tk.x + tk.halfW * 1.35, tk.botY);
      // 樹皮垂直紋理
      ctx.moveTo(tk.x - 4, tk.topY + 18);
      ctx.lineTo(tk.x - 6, tk.botY - 12);
      ctx.moveTo(tk.x + 6, tk.topY + 40);
      ctx.lineTo(tk.x + 9, tk.botY - 18);
    });

    // 老橡樹主幹天然樹洞＋緩慢湧出的琥珀樹液
    if (this.sapHollow) {
      const sh = this.sapHollow;
      ctx.save();
      ctx.fillStyle = 'rgba(20, 10, 4, 0.85)';
      ctx.beginPath();
      ctx.ellipse(sh.x, sh.y, 8, 12, 0.1, 0, Math.PI * 2);
      ctx.fill();
      glowStroke(ctx, '#ffbe55', '#b86200', 1.5, 8, () => {
        ctx.ellipse(sh.x, sh.y, 8, 12, 0.1, 0, Math.PI * 2);
      });
      const drip = (timeSec * 0.45) % 1;
      glowDot(ctx, sh.x + 1, sh.y + 8 + drip * 14, 2.2 * (1 - drip * 0.4), '#ffd875', '#ff9500', 9);
      ctx.restore();
    }

    // 右側支撐主橫幹的短朽木樁（確保主橫幹右端穩穩落地支撐）
    const p2 = this.logs[0].p2;
    glowStroke(ctx, '#b88652', GLOW_PALETTE.barkGlow, 7, 7, () => {
      ctx.moveTo(p2.x - 4, p2.y + 4);
      ctx.lineTo(p2.x + 4, gY + 6);
    });

    // 3 根立體攀爬木幹 + 青苔點綴
    for (const lg of this.logs) {
      glowStroke(ctx, GLOW_PALETTE.barkCore, GLOW_PALETTE.barkGlow, lg.thick * 0.55, 10, () => {
        ctx.moveTo(lg.p0.x, lg.p0.y);
        ctx.quadraticCurveTo(lg.p1.x, lg.p1.y, lg.p2.x, lg.p2.y);
      });
      ctx.save();
      ctx.globalAlpha = 0.48;
      glowStroke(ctx, '#ffebd2', GLOW_PALETTE.barkCore, 1.4, 4, () => {
        ctx.moveTo(lg.p0.x, lg.p0.y - 3);
        ctx.quadraticCurveTo(lg.p1.x, lg.p1.y - 3, lg.p2.x, lg.p2.y - 3);
      });
      ctx.restore();

      for (const u of [0.25, 0.62]) {
        const pt = this.getLogPoint(lg.id, u);
        ctx.save();
        ctx.globalAlpha = 0.68;
        glowStroke(ctx, GLOW_PALETTE.mossCore, GLOW_PALETTE.mossGlow, 2.2, 7, () => {
          ctx.arc(pt.x, pt.y + 2, 7, Math.PI, Math.PI * 2);
        });
        ctx.restore();
      }
    }

    // 深層發酵腐植土剖面
    ctx.save();
    const soilGrad = ctx.createLinearGradient(0, gY, 0, h);
    soilGrad.addColorStop(0, 'rgba(72, 46, 22, 0.56)');
    soilGrad.addColorStop(1, 'rgba(26, 15, 7, 0.90)');
    ctx.fillStyle = soilGrad;
    ctx.fillRect(0, gY, w, h - gY);
    ctx.restore();

    glowStroke(ctx, GLOW_PALETTE.soilCore, GLOW_PALETTE.soilGlow, 2.0, 9, () => {
      ctx.moveTo(0, gY);
      for (let x = 0; x <= w; x += 32) {
        ctx.lineTo(x, gY + Math.sin(x * 0.04) * 2.0);
      }
    });

    for (const sg of this.soilGrains) {
      ctx.save();
      ctx.globalAlpha = sg.a;
      ctx.fillStyle = '#c49664';
      ctx.beginPath();
      ctx.arc(sg.x, sg.y, sg.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const rt of this.soilRoots || []) {
      ctx.save();
      ctx.globalAlpha = 0.24;
      ctx.strokeStyle = '#6e4722';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(rt.x, rt.y);
      ctx.quadraticCurveTo(rt.x + rt.cx, rt.y + rt.dy * 0.55, rt.x + rt.dx, rt.y + rt.dy);
      ctx.stroke();
      ctx.restore();
    }

    // 木製雙孔果凍台（中央偏右地面，方便上下層甲蟲前來舔食）
    const d = this.jellyDish;
    glowStroke(ctx, '#e8ba80', '#8f551a', 2.2, 8, () => {
      ctx.roundRect(d.x - d.rx, d.y - 10, d.rx * 2, 14, 5);
    });
    glowCircle(ctx, d.x - 16, d.y - 9, 10, '#ffd89e', '#8f551a', 1.3, 5);
    glowCircle(ctx, d.x + 16, d.y - 9, 10, '#ffd89e', '#8f551a', 1.3, 5);
  }

  drawFront(ctx, timeSec) {
    // 🔦 誘蟲手電筒真實體積光錐＋聚光圈（畫在前景，照明感超清晰！）
    if (this.torch.on) {
      const tx = this.torch.x;
      const ty = this.torch.y;
      const topY = BEETLE_CONFIG.roofY + 4;
      const spread = 56 + ((ty - topY) / this.h) * 65;

      ctx.save();
      const beam = ctx.createLinearGradient(tx, topY, tx, ty + 30);
      beam.addColorStop(0, 'rgba(255, 240, 165, 0.34)');
      beam.addColorStop(0.75, 'rgba(255, 212, 95, 0.16)');
      beam.addColorStop(1, 'rgba(255, 195, 65, 0.02)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(tx - 10, topY);
      ctx.lineTo(tx + 10, topY);
      ctx.lineTo(tx + spread, ty + 20);
      ctx.lineTo(tx - spread, ty + 20);
      ctx.closePath();
      ctx.fill();

      // 聚光落點光斑＋微光外環
      const spot = ctx.createRadialGradient(tx, ty, 6, tx, ty, spread * 0.92);
      spot.addColorStop(0, 'rgba(255, 245, 185, 0.34)');
      spot.addColorStop(0.55, 'rgba(255, 212, 95, 0.14)');
      spot.addColorStop(1, 'rgba(255, 190, 60, 0)');
      ctx.fillStyle = spot;
      ctx.beginPath();
      ctx.arc(tx, ty, spread * 0.92, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 0.65;
      glowCircle(ctx, tx, ty, 24 + Math.sin(timeSec * 6) * 2.5, '#fff0a6', '#ffb82e', 1.4, 12);
      ctx.globalAlpha = 1;
      glowDot(ctx, tx, topY + 2, 5.0, '#fffbe0', '#ffbe33', 16);
      ctx.restore();
    }

    // 破土／鑽土泥屑粒子
    for (const p of this.soilPuffs) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.85, p.life * 1.4);
      glowDot(ctx, p.x, p.y, p.r, '#d9a973', '#6e4219', 5);
      ctx.restore();
    }

    // 天牛啃木木屑粒子
    for (const c of this.woodChips) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.85, c.life * 1.3);
      glowDot(ctx, c.x, c.y, c.r, '#f2cca0', '#9c6228', 4);
      ctx.restore();
    }

    // 前景玻璃滑落保濕水珠（帶反光高光與微弱水痕）
    for (const d of this.glassDrops) {
      const a = Math.min(0.72, (d.life / d.maxLife) * 1.1);
      ctx.save();
      ctx.globalAlpha = a * 0.4;
      ctx.strokeStyle = '#9cf5ff';
      ctx.lineWidth = Math.max(1, d.r * 0.55);
      ctx.beginPath();
      ctx.moveTo(d.x, d.y - d.trailY);
      ctx.lineTo(d.x, d.y);
      ctx.stroke();

      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(180, 248, 255, 0.35)';
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, d.r, d.r * 1.32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(220, 252, 255, 0.85)';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(d.x - d.r * 0.32, d.y - d.r * 0.38, d.r * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 保濕細霧
    for (const m of this.mistDrops) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.8, m.life * 0.65);
      glowDot(ctx, m.x, m.y, m.r, '#a8fcff', '#00d9ff', 6);
      ctx.restore();
    }

    // 甲蟲相撲火花／變態流光粒子
    for (const sp of this.sparks) {
      const alpha = Math.max(0, sp.life / sp.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      glowDot(ctx, sp.x, sp.y, sp.r, sp.core || GLOW_PALETTE.sparkCore, sp.glow || GLOW_PALETTE.sparkGlow, 10);
      ctx.restore();
    }

    // 浮動圖示（⚔️ / ★ / 🍯 / z）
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
