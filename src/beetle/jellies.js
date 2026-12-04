// 甲蟲 5 款專屬果凍與天然橡樹樹液物理＋線稿：
// 🍯 黑糖果凍、🍌 香蕉乳酸凍、🍎 蘋果樹液凍、🫐 高蛋白花蜜凍（激發相撲鬥志）、🪵 橡樹琥珀樹液（黏附樹皮流淌）

import { BEETLE_CONFIG, JELLY_TYPES } from '../shared/config.js';
import { glowCircle, glowDot, glowStroke } from './glow-draw.js';

export class JellySystem {
  constructor() {
    this.items = [];
  }

  spawn(x, count = 1, jellyId = 'brown_sugar', habitat = null) {
    const spec = JELLY_TYPES[jellyId] || JELLY_TYPES.brown_sugar;
    const w = habitat ? habitat.w : BEETLE_CONFIG.refWidth;
    const n = Math.max(1, Math.min(8, count));

    for (let i = 0; i < n; i++) {
      if (this.items.length >= 42) this.items.shift();
      this.items.push({
        x: Math.max(26, Math.min(w - 26, x + (Math.random() - 0.5) * 42)),
        y: BEETLE_CONFIG.roofY + 14 + Math.random() * 14,
        vx: (Math.random() - 0.5) * 28,
        vy: 18 + Math.random() * 26,
        spec,
        bitesLeft: spec.isSap ? 2 : 3,
        maxBites: spec.isSap ? 2 : 3,
        settled: false,
        onLogIdx: -1,
        logU: 0.5,
        age: 0,
      });
    }
  }

  update(dt, habitat) {
    const gY = habitat.groundY;
    const w = habitat.w;

    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.age += dt;
      if (it.age > 45 || it.bitesLeft <= 0) {
        this.items.splice(i, 1);
        continue;
      }

      if (!it.settled) {
        it.vy += 280 * dt;
        it.x += it.vx * dt;
        it.y += it.vy * dt;

        if (it.x < 18) { it.x = 18; it.vx = Math.abs(it.vx) * 0.4; }
        if (it.x > w - 18) { it.x = w - 18; it.vx = -Math.abs(it.vx) * 0.4; }

        // 橡樹樹液或果凍碰到木幹表面時黏附上去！
        const nearLog = habitat.findNearestLogPoint(it.x, it.y, it.spec.isSap ? 18 : 13);
        if (nearLog && it.vy > 0) {
          it.x = nearLog.x;
          it.y = nearLog.y;
          it.vx = 0;
          it.vy = 0;
          it.settled = true;
          it.onLogIdx = nearLog.logIdx;
          it.logU = nearLog.u;
          continue;
        }

        // 落在腐植土表層或木製果凍台上
        const dish = habitat.jellyDish;
        const onDish = Math.abs(it.x - dish.x) < dish.rx - 4;
        const stopY = onDish ? dish.y - 11 : gY - 2;
        if (it.y >= stopY) {
          it.y = stopY;
          it.vx = 0;
          it.vy = 0;
          it.settled = true;
        }
      } else if (it.spec.isSap && it.onLogIdx >= 0) {
        // 橡樹樹液順著木幹微微緩慢流淌
        const pt = habitat.getLogPoint(it.onLogIdx, it.logU);
        const slideDir = Math.sin(pt.angle) >= 0 ? 1 : -1;
        it.logU = Math.max(0.08, Math.min(0.92, it.logU + slideDir * dt * 0.008));
        const npt = habitat.getLogPoint(it.onLogIdx, it.logU);
        it.x = npt.x;
        it.y = npt.y;
      }
    }
  }

  draw(ctx, timeSec) {
    for (const it of this.items) {
      const { spec } = it;
      const ratio = Math.max(0.45, it.bitesLeft / it.maxBites);
      const pulse = 1 + Math.sin(timeSec * 3.5 + it.x) * 0.05;

      ctx.save();
      ctx.translate(it.x, it.y);
      ctx.scale(ratio * pulse, ratio * pulse);

      if (spec.isSap) {
        // 黏稠發光琥珀樹液滴
        glowStroke(ctx, spec.core, spec.glow, 1.8, 10, () => {
          ctx.moveTo(0, -6);
          ctx.quadraticCurveTo(5, 1, 0, 5);
          ctx.quadraticCurveTo(-5, 1, 0, -6);
        });
        glowDot(ctx, 0, 1, 2.2, '#fff0c2', spec.glow, 7);
      } else {
        // 昆蟲果凍杯（半透明凝膠圓頂＋杯沿）
        ctx.fillStyle = spec.glow;
        ctx.globalAlpha = 0.24;
        ctx.beginPath();
        ctx.arc(0, -1, 7.5, Math.PI, 0);
        ctx.lineTo(8.5, 4);
        ctx.lineTo(-8.5, 4);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;

        glowStroke(ctx, spec.core, spec.glow, 1.8, 10, () => {
          ctx.arc(0, -1, 7.2, Math.PI, 0);
          ctx.lineTo(8.5, 4);
          ctx.lineTo(-8.5, 4);
          ctx.closePath();
        });
        if (spec.boostFight) {
          glowCircle(ctx, 0, -1, 10, '#d9b8ff', spec.glow, 0.9, 6);
        }
      }

      ctx.restore();
    }
  }
}
