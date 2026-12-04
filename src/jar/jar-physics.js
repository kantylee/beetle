// 3D 堅果種子罐 2D 物理模擬：
// 依照不同零食調整顆粒大小（大核桃飽滿沉重、小米穗細碎輕盈），傾斜翻蓋限流倒出、立起補滿

import { JAR_CONFIG } from '../shared/config.js';

export function jarRadiusAt(y) {
  if (y < -1.12) return 0.72;
  if (y < 0.55) return 0.80;
  if (y < 0.88) {
    const t = (y - 0.55) / (0.88 - 0.55);
    return 0.80 - t * 0.34;
  }
  return 0.46;
}

export class JellyJarPhysics {
  constructor() {
    this.particles = [];
    this.falling = [];
    this.lidAngle = 0;
    this.pourAccumulator = 0;
    this.refillAccumulator = 0;
    this.fillCapacity = JAR_CONFIG.particleCount;
    this.grainScale = 1.0;
    this.resetFull();
  }

  setGrainScale(scale) {
    this.grainScale = scale;
  }

  resetFull() {
    this.particles = [];
    this.falling = [];
    const targetCount = Math.max(50, Math.round(JAR_CONFIG.particleCount / (this.grainScale * this.grainScale)));
    this.fillCapacity = targetCount;

    const cols = Math.max(6, Math.round(9 / this.grainScale));
    for (let i = 0; i < targetCount; i++) {
      const row = Math.floor(i / cols);
      const col = i % cols;
      const y = -1.04 + row * (0.105 * this.grainScale) + (Math.random() - 0.5) * 0.02;
      const rLimit = jarRadiusAt(y) - 0.10;
      const frac = cols > 1 ? (col / (cols - 1)) * 2 - 1 : 0;
      const x = frac * rLimit * 0.86 + (Math.random() - 0.5) * 0.04;
      this.particles.push({
        x,
        y: Math.min(0.42, y),
        z: (Math.random() - 0.5) * 0.52,
        vx: 0,
        vy: 0,
        r: (0.048 + Math.random() * 0.015) * this.grainScale,
      });
    }
  }

  get fillRatio() {
    return Math.min(1, this.particles.length / this.fillCapacity);
  }

  step(dt, tiltDeg) {
    const h = Math.min(0.032, dt);
    const rad = (tiltDeg * Math.PI) / 180;
    const gx = Math.sin(rad) * 11.2;
    const gy = -Math.cos(rad) * 11.2;
    const absTilt = Math.abs(tiltDeg);

    const targetLid = absTilt > 24 ? Math.min(1.5, ((absTilt - 24) / 60) * 1.5) : 0;
    this.lidAngle += (targetLid - this.lidAngle) * Math.min(1, h * 11);

    if (absTilt < 18 && this.particles.length < this.fillCapacity) {
      this.refillAccumulator += h * 36;
      while (this.refillAccumulator >= 1 && this.particles.length < this.fillCapacity) {
        this.refillAccumulator -= 1;
        this.particles.push({
          x: (Math.random() - 0.5) * 0.6,
          y: 0.35 + Math.random() * 0.25,
          z: (Math.random() - 0.5) * 0.45,
          vx: (Math.random() - 0.5) * 0.4,
          vy: -0.6,
          r: (0.048 + Math.random() * 0.015) * this.grainScale,
        });
      }
    } else {
      this.refillAccumulator = 0;
    }

    const ps = this.particles;
    const n = ps.length;
    for (let i = 0; i < n; i++) {
      const p = ps[i];
      p.vx = (p.vx + gx * h) * 0.975;
      p.vy = (p.vy + gy * h) * 0.975;
      p.x += p.vx * h;
      p.y += p.vy * h;
    }

    // 簡易顆粒推開碰撞
    for (let iter = 0; iter < 2; iter++) {
      for (let i = 0; i < n; i++) {
        const a = ps[i];
        for (let j = i + 1; j < n; j++) {
          const b = ps[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const minD = (a.r + b.r) * 1.38;
          const d2 = dx * dx + dy * dy;
          if (d2 > 1e-6 && d2 < minD * minD) {
            const d = Math.sqrt(d2);
            const push = (minD - d) * 0.42;
            const nx = dx / d;
            const ny = dy / d;
            a.x -= nx * push; a.y -= ny * push;
            b.x += nx * push; b.y += ny * push;
          }
        }
      }
    }

    let pouredCount = 0;
    const canPour = absTilt >= JAR_CONFIG.pourAngleDeg && this.lidAngle > 0.25;
    let pourQuota = 0;
    if (canPour) {
      const intensity = Math.min(1, (absTilt - JAR_CONFIG.pourAngleDeg) / 55);
      const rate = (5 + intensity * 14) / this.grainScale;
      this.pourAccumulator += h * rate;
      pourQuota = Math.floor(this.pourAccumulator);
      if (pourQuota > 0) this.pourAccumulator -= pourQuota;
    } else {
      this.pourAccumulator = 0;
    }

    for (let i = ps.length - 1; i >= 0; i--) {
      const p = ps[i];
      if (p.y < -1.10) { p.y = -1.10; if (p.vy < 0) p.vy *= -0.18; }
      const rLim = jarRadiusAt(p.y) - p.r;
      if (p.x < -rLim) { p.x = -rLim; if (p.vx < 0) p.vx *= -0.22; }
      else if (p.x > rLim) { p.x = rLim; if (p.vx > 0) p.vx *= -0.22; }

      if (p.y > 1.02) {
        if (canPour && pourQuota > 0) {
          pourQuota--;
          pouredCount++;
          ps.splice(i, 1);
          this.falling.push({
            x: p.x,
            y: 1.15,
            z: p.z,
            vx: (tiltDeg >= 0 ? 1 : -1) * (0.9 + Math.random() * 0.7),
            vy: 0.7 + Math.random() * 0.5,
            r: p.r,
            age: 0,
            maxAge: 0.55,
          });
        } else {
          p.y = 1.02;
          if (p.vy > 0) p.vy *= -0.18;
        }
      }
    }

    if (canPour && pourQuota > 0 && ps.length > 0 && absTilt > 45) {
      for (let k = 0; k < pourQuota && ps.length > 0; k++) {
        let bestIdx = 0;
        let bestY = -999;
        for (let i = 0; i < ps.length; i++) {
          if (ps[i].y > bestY) { bestY = ps[i].y; bestIdx = i; }
        }
        const p = ps.splice(bestIdx, 1)[0];
        pouredCount++;
        this.falling.push({
          x: (tiltDeg >= 0 ? 0.25 : -0.25) + (Math.random() - 0.5) * 0.15,
          y: 1.16,
          z: p.z,
          vx: (tiltDeg >= 0 ? 1 : -1) * (1.1 + Math.random() * 0.7),
          vy: 0.8 + Math.random() * 0.4,
          r: p.r,
          age: 0,
          maxAge: 0.55,
        });
      }
    }

    for (let i = this.falling.length - 1; i >= 0; i--) {
      const f = this.falling[i];
      f.age += h;
      f.vx += gx * h * 0.55;
      f.vy += gy * h * 0.55;
      f.x += f.vx * h;
      f.y += f.vy * h;
      if (f.age >= f.maxAge) this.falling.splice(i, 1);
    }

    return pouredCount;
  }
}
